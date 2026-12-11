import { Router } from "express";
import { z } from "zod";
import { authenticate, currentUser, requirePermission } from "../accounts/auth";
import type { AccountsDb } from "../accounts/db";
import { can, ROLE_LABEL } from "../accounts/permissions";
import { createHub } from "../hub";
import { ApiError } from "../lib/errors";

/** A shipment as the web app summarizes it for Ask Kilogy (the prototype keeps shipments in the browser). */
const shipment = z.object({
  trackingId: z.string(), status: z.string(), origin: z.string(), destination: z.string(), carrier: z.string(),
  mode: z.string().optional(), eta: z.string().optional(), priceUsd: z.number().optional(), delayed: z.boolean().optional(), createdAt: z.string().optional(),
});
const askBody = z.object({
  question: z.string().trim().min(2).max(1000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(10).default([]),
  context: z.object({
    shipments: z.array(shipment).max(200).default([]),
    quotes: z.number().int().nonnegative().optional(),
    payments: z.object({ count: z.number(), collectedUsd: z.number(), outstandingUsd: z.number() }).partial().optional(),
    page: z.string().max(100).optional(),
  }).default({ shipments: [] }),
});
type AskBody = z.infer<typeof askBody>;

export interface AskDeps {
  db: AccountsDb;
  secret: string;
  /** Anthropic (Claude) key and model; used when no OpenAI key is set. */
  apiKey?: string;
  model: string;
  /** OpenAI (ChatGPT) key and model; preferred when set. */
  openaiApiKey?: string;
  openaiModel?: string;
  fetch?: typeof fetch;
}

/** Everything Ask Kilogy may use, limited to what the asking staff member is allowed to see. */
function platformFacts(db: AccountsDb, userId: string, body: AskBody) {
  const me = db.get(userId)!;
  const perms = db.permissionsOf(me);
  const company = db.company();
  const facts: Record<string, unknown> = {
    you: { name: me.name, username: me.username, userType: ROLE_LABEL[me.role] },
    company: { legalName: company.legalName, platform: company.platformName, email: company.email, website: company.website },
    pages: "Dashboard, Shipments, Quotes (incl. Website requests), Tracking, Carriers, Documents, Payments, Analytics, Reports, Integration Hub (super admin), Manage staff (super admin), Access control (super admin), Settings, Profile",
  };
  if (can(perms, "shipments") || can(perms, "tracking")) facts.shipments = body.context.shipments;
  if (can(perms, "quotes")) facts.quotesSaved = body.context.quotes;
  if (can(perms, "payments")) facts.payments = body.context.payments;
  if (can(perms, "carriers") || can(perms, "integrations")) {
    facts.carrierNetwork = createHub({ env: {} }).providers().map((p) => ({ name: p.name, category: p.category, modes: p.modes, capabilities: p.capabilities, phase: p.phase, access: p.access }));
  }
  if (me.role === "super_admin") {
    facts.staff = db.users().map((u) => ({ name: u.name, username: u.username, userType: ROLE_LABEL[u.role], department: u.department, status: u.status, lastSignInAt: u.lastSignInAt }));
  }
  return facts;
}

/** Answers without an AI model: counts, a tracking lookup and where to find things. */
export function builtInAnswer(question: string, facts: Record<string, unknown>): string {
  const q = question.toLowerCase();
  const ships = (facts.shipments as z.infer<typeof shipment>[] | undefined) ?? [];
  const id = question.match(/KLG-[A-Z0-9-]+/i)?.[0]?.toUpperCase();
  if (id) {
    const s = ships.find((x) => x.trackingId.toUpperCase() === id);
    return s
      ? `${s.trackingId} is ${s.status.replace(/_/g, " ")}: ${s.origin} → ${s.destination} with ${s.carrier}${s.eta ? `, expected ${s.eta}` : ""}${s.delayed ? ". It is flagged as delayed." : "."}`
      : `I couldn't find ${id} among the shipments you can see.`;
  }
  if (/delay|late|exception|risk/.test(q)) {
    const late = ships.filter((s) => s.delayed || s.status === "exception");
    return late.length ? `${late.length} shipment${late.length === 1 ? " needs" : "s need"} attention: ${late.slice(0, 5).map((s) => `${s.trackingId} (${s.origin} → ${s.destination})`).join(", ")}.` : "No shipments are delayed or in exception right now.";
  }
  if (/how many|count|total|number of/.test(q) && /shipment/.test(q)) {
    const by = (st: string) => ships.filter((s) => s.status === st).length;
    return `You can see ${ships.length} shipments: ${by("in_transit")} in transit, ${by("delivered")} delivered, ${by("booked")} booked.`;
  }
  if (/carrier/.test(q) && ships.length) {
    const counts = new Map<string, number>();
    ships.forEach((s) => counts.set(s.carrier, (counts.get(s.carrier) ?? 0) + 1));
    const top = [...counts].sort((a, b) => b[1] - a[1])[0];
    return `${top[0]} carries the most of your shipments (${top[1]} of ${ships.length}). See Carriers for on-time rates.`;
  }
  if (/staff|user|account|password|access|permission/.test(q)) return "Super admins manage people under Manage staff (new staff, temporary passwords, departments, invitations) and what each role can do under Access control.";
  if (/quote|request/.test(q)) return "Saved quotes are under Quotes. Requests customers send from the website's Get a quote page are under Quotes → Website requests.";
  if (/address|company|settings/.test(q)) return "The company's legal name and business address are under Settings → Company.";
  return "I can answer questions about shipments (status, delays, tracking IDs like KLG-…), carriers, quotes, staff and where to find things in Kilogy. AI answers are off because no Anthropic API key is set on the server.";
}

/** Instructions shared by both AI providers. */
function systemPrompt(facts: Record<string, unknown>): string {
  return [
    "You are Ask Kilogy, the assistant inside KILOGY, a logistics operating system run by Kimuntu Power Inc.",
    "Answer staff questions using only the platform data below. If the data doesn't contain the answer, say so plainly and point to the page where they can find it.",
    "Be brief and specific: give numbers, tracking IDs and names. Use plain text, no markdown headings. Never invent shipments, prices or people.",
    "The data only includes what this staff member is allowed to see; don't mention data they can't see.",
    `Platform data (JSON):\n${JSON.stringify(facts)}`,
  ].join("\n\n");
}

async function claudeAnswer(deps: AskDeps, body: AskBody, facts: Record<string, unknown>): Promise<string> {
  const doFetch = deps.fetch ?? fetch;
  const system = systemPrompt(facts);
  const res = await doFetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": deps.apiKey!, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: deps.model, max_tokens: 700, system, messages: [...body.history, { role: "user", content: body.question }] }),
  });
  if (!res.ok) throw new ApiError(502, "assistant_unavailable", `The AI service returned HTTP ${res.status}.`);
  const out = (await res.json()) as { content?: { type: string; text?: string }[] };
  return out.content?.filter((c) => c.type === "text").map((c) => c.text).join("\n").trim() || "I couldn't produce an answer.";
}

async function openaiAnswer(deps: AskDeps, body: AskBody, facts: Record<string, unknown>): Promise<string> {
  const doFetch = deps.fetch ?? fetch;
  const res = await doFetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${deps.openaiApiKey}` },
    body: JSON.stringify({
      model: deps.openaiModel ?? "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 700,
      messages: [{ role: "system", content: systemPrompt(facts) }, ...body.history, { role: "user", content: body.question }],
    }),
  });
  if (!res.ok) throw new ApiError(502, "assistant_unavailable", `The AI service returned HTTP ${res.status}.`);
  const out = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return out.choices?.[0]?.message?.content?.trim() || "I couldn't produce an answer.";
}

/**
 * POST /v1/ask: Ask Kilogy answers questions about the platform.
 * Uses ChatGPT when OPENAI_API_KEY is set, otherwise Claude when ANTHROPIC_API_KEY is set,
 * otherwise built-in answers. If the AI service fails, it falls back to a built-in answer.
 */
export function askRouter(deps: AskDeps) {
  const r = Router();
  r.post("/ask", authenticate(deps.db, deps.secret), requirePermission(deps.db, "assistant"), async (req, res) => {
    const body = askBody.parse(req.body);
    const facts = platformFacts(deps.db, currentUser(res).id, body);
    if (!deps.openaiApiKey && !deps.apiKey) {
      res.json({ answer: builtInAnswer(body.question, facts), source: "built-in" });
      return;
    }
    try {
      if (deps.openaiApiKey) res.json({ answer: await openaiAnswer(deps, body, facts), source: "openai" });
      else res.json({ answer: await claudeAnswer(deps, body, facts), source: "claude" });
    } catch {
      res.json({ answer: builtInAnswer(body.question, facts), source: "built-in", note: "The AI service didn't answer, so this is a built-in answer." });
    }
  });
  return r;
}
