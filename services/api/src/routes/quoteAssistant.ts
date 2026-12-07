import { Router } from "express";
import { z } from "zod";

/**
 * Ask Kilogy AI: the quote helper on the public "Get a quote" page (/quote).
 * Customers who find the form overwhelming chat instead; each turn extracts quote-form
 * fields from their answer so the web app can fill the form for them.
 *
 * With OPENAI_API_KEY set, a ChatGPT model runs the conversation. Without it, a built-in
 * scripted flow asks for the required fields one at a time, so the feature works in demos.
 * The endpoint is public (no sign-in) because quote requests come from the public website.
 */

/** Same reference values the web form uses (apps/web: lib/quoteRequest.ts, config/reference.ts). */
const COUNTRIES: [string, string][] = [
  ["CA", "Canada"], ["US", "United States"], ["NG", "Nigeria"], ["GH", "Ghana"], ["KE", "Kenya"], ["SN", "Senegal"],
  ["ZA", "South Africa"], ["CD", "DR Congo"], ["EG", "Egypt"], ["ET", "Ethiopia"], ["GB", "United Kingdom"], ["FR", "France"], ["DE", "Germany"],
  ["NL", "Netherlands"], ["AE", "United Arab Emirates"], ["IN", "India"], ["CN", "China"], ["BR", "Brazil"],
];
const COUNTRY_CODES = COUNTRIES.map(([code]) => code) as [string, ...string[]];
const MODES = ["Air freight", "Ocean freight — FCL", "Ocean freight — LCL", "Road freight", "Courier or express", "Multimodal", "Not sure — recommend an option"] as const;
const PRIORITIES = ["Lowest available cost", "Fastest available delivery", "Balanced cost and speed", "Most reliable option", "Lower environmental impact", "Expert recommendation"] as const;
const WEIGHT_UNITS = ["kg", "lb", "metric tonnes"] as const;

/** Every field the assistant may fill, each validated on its own so one bad value can't spoil the rest. */
const FIELD_SCHEMAS = {
  name: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().regex(/^[+\d][\d\s().-]{6,19}$/),
  country: z.enum(COUNTRY_CODES),
  originCountry: z.enum(COUNTRY_CODES),
  originCity: z.string().trim().min(1).max(80),
  destCountry: z.enum(COUNTRY_CODES),
  destCity: z.string().trim().min(1).max(80),
  commodity: z.string().trim().min(2).max(200),
  weight: z.coerce.number().positive().max(1_000_000),
  weightUnit: z.enum(WEIGHT_UNITS),
  packages: z.coerce.number().int().positive().max(100_000),
  mode: z.enum(MODES),
  priority: z.enum(PRIORITIES),
  shipDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dangerous: z.enum(["Yes", "No", "Not sure"]),
} as const;

export type AssistantFields = { -readonly [K in keyof typeof FIELD_SCHEMAS]?: z.infer<(typeof FIELD_SCHEMAS)[K]> };

/** Keeps only the fields that validate; unknown keys and bad values are dropped silently. */
export function cleanFields(raw: unknown): AssistantFields {
  if (typeof raw !== "object" || raw === null) return {};
  const out: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(FIELD_SCHEMAS)) {
    const value = (raw as Record<string, unknown>)[key];
    if (value === undefined || value === null || value === "") continue;
    const parsed = schema.safeParse(value);
    if (parsed.success) out[key] = parsed.data;
  }
  return out as AssistantFields;
}

const turnBody = z.object({
  /** Empty on the first call: the assistant then introduces itself and asks the first question. */
  message: z.string().trim().max(1000).default(""),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).max(12).default([]),
  /** Everything collected so far; the browser sends it back each turn so the server stays stateless. */
  fields: z.record(z.string(), z.unknown()).default({}),
});
type TurnBody = z.infer<typeof turnBody>;

interface Turn {
  reply: string;
  fields: AssistantFields;
  complete: boolean;
}

/** The first required field that is still missing, in the order the scripted flow asks. */
function missingStep(f: AssistantFields): string | null {
  if (!f.originCountry || !f.originCity) return "origin";
  if (!f.destCountry || !f.destCity) return "destination";
  if (!f.commodity) return "commodity";
  if (!f.weight) return "weight";
  if (!f.packages) return "packages";
  if (!f.name) return "name";
  if (!f.email) return "email";
  if (!f.phone) return "phone";
  return null;
}

const QUESTIONS: Record<string, string> = {
  origin: "Where will the shipment be picked up? Please give the city and country — for example “Montreal, Canada”.",
  destination: "Where is it going? City and country again — for example “Lagos, Nigeria”.",
  commodity: "What are you shipping? A short description is fine, like “auto parts” or “apparel”.",
  weight: "What is the total weight? You can say it like “250 kg”, “600 lb” or “2 tonnes”.",
  packages: "How many packages, pallets or containers is it?",
  name: "Almost done — what is your full name?",
  email: "Which email address should the quotation go to?",
  phone: "And a phone number we can reach you at?",
};

/** Matches a country by name or 2-letter code anywhere in the text. */
function findCountry(text: string): { code: string; rest: string } | null {
  for (const [code, name] of COUNTRIES) {
    const re = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(text)) return { code, rest: text.replace(re, " ") };
  }
  const code = text.match(/\b([A-Z]{2})\b/);
  if (code && COUNTRY_CODES.includes(code[1])) return { code: code[1], rest: text.replace(code[1], " ") };
  return null;
}

function parsePlace(text: string): { country: string; city: string } | null {
  const found = findCountry(text);
  if (!found) return null;
  const city = found.rest.replace(/[,;:]/g, " ").replace(/\s+/g, " ").trim();
  return city ? { country: found.code, city } : null;
}

function parseWeight(text: string): { weight: number; weightUnit: (typeof WEIGHT_UNITS)[number] } | null {
  const m = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(kg|kilos?|kilograms?|lbs?|pounds?|tonnes?|tons?)?/i);
  if (!m || !(parseFloat(m[1]) > 0)) return null;
  const unit = (m[2] ?? "kg").toLowerCase();
  if (unit.startsWith("lb") || unit.startsWith("pound")) return { weight: parseFloat(m[1]), weightUnit: "lb" };
  if (unit.startsWith("ton")) return { weight: parseFloat(m[1]), weightUnit: "metric tonnes" };
  return { weight: parseFloat(m[1]), weightUnit: "kg" };
}

/** Parses the customer's answer for the field currently being asked. */
function parseAnswer(step: string, text: string): AssistantFields | null {
  switch (step) {
    case "origin": {
      const p = parsePlace(text);
      return p ? { originCountry: p.country as AssistantFields["originCountry"], originCity: p.city } : null;
    }
    case "destination": {
      const p = parsePlace(text);
      return p ? { destCountry: p.country as AssistantFields["destCountry"], destCity: p.city } : null;
    }
    case "commodity":
      return text.trim().length >= 2 ? { commodity: text.trim().slice(0, 200) } : null;
    case "weight":
      return parseWeight(text);
    case "packages": {
      const n = parseInt(text.match(/\d+/)?.[0] ?? "", 10);
      return n > 0 ? { packages: n } : null;
    }
    case "name":
      return text.trim().length >= 2 ? { name: text.trim().slice(0, 120) } : null;
    case "email": {
      const m = text.match(/\S+@\S+\.\S+/);
      return m && FIELD_SCHEMAS.email.safeParse(m[0]).success ? { email: m[0] } : null;
    }
    case "phone": {
      const m = text.match(/[+\d][\d\s().-]{6,19}/);
      return m ? { phone: m[0].trim() } : null;
    }
    default:
      return null;
  }
}

function summary(f: AssistantFields): string {
  return [
    `That's everything I need: ${f.commodity}, ${f.weight} ${f.weightUnit ?? "kg"} in ${f.packages} package${f.packages === 1 ? "" : "s"},`,
    `${f.originCity} (${f.originCountry}) → ${f.destCity} (${f.destCountry}).`,
    "I've filled in the form for you — please review it, adjust anything you like, accept the privacy policy and press “Request My Quote”.",
  ].join(" ");
}

/** The no-key flow: one scripted question per missing required field. */
export function scriptedTurn(message: string, fields: AssistantFields): Turn {
  const step = missingStep(fields);
  if (!message) {
    return step
      ? { reply: `Hi! I can fill in this quote form for you — just answer a few quick questions. ${QUESTIONS[step]}`, fields, complete: false }
      : { reply: summary(fields), fields, complete: true };
  }
  if (!step) return { reply: summary(fields), fields, complete: true };
  const parsed = parseAnswer(step, message);
  if (!parsed) return { reply: `Sorry, I didn't catch that. ${QUESTIONS[step]}`, fields, complete: false };
  const next = { ...fields, ...parsed };
  const after = missingStep(next);
  return after
    ? { reply: `Got it. ${QUESTIONS[after]}`, fields: next, complete: false }
    : { reply: summary(next), fields: next, complete: true };
}

export interface QuoteAssistantDeps {
  /** OpenAI API key; when empty the scripted flow answers instead. */
  apiKey?: string;
  model: string;
  fetch?: typeof fetch;
}

function systemPrompt(known: AssistantFields): string {
  return [
    "You are Ask Kilogy AI, the quote helper on the public “Get a quote” page of KILOGY, a logistics platform by Kimuntu Power Inc.",
    "A customer is struggling with the quote form. Ask simple questions, one per reply, in plain language, and extract their answers into form fields. Reply in the customer's language (English or French). Keep replies to one or two short sentences plus the question. Never invent values and never ask for something already in the known fields.",
    "Required before finishing: originCountry, originCity, destCountry, destCity, commodity, weight, packages, name, email, phone. Optional, only if the customer volunteers or it fits naturally: company, country (their own), weightUnit, mode, priority, shipDate, dangerous.",
    `Field rules: country fields use ISO alpha-2 codes from: ${COUNTRIES.map(([c, n]) => `${c}=${n}`).join(", ")}. weightUnit is one of ${JSON.stringify(WEIGHT_UNITS)} (default kg). mode is one of ${JSON.stringify(MODES)}. priority is one of ${JSON.stringify(PRIORITIES)}. shipDate is YYYY-MM-DD (today is ${new Date().toISOString().slice(0, 10)}). dangerous is "Yes", "No" or "Not sure". weight is a number; packages is an integer.`,
    `Known fields so far (JSON): ${JSON.stringify(known)}`,
    'When every required field is known, set "complete": true, summarize, and tell the customer you filled in the form and they should review it and press “Request My Quote”.',
    'Respond ONLY with a JSON object: {"reply": string, "fields": object containing only newly learned fields, "complete": boolean}.',
  ].join("\n\n");
}

async function openaiTurn(deps: QuoteAssistantDeps, body: TurnBody, known: AssistantFields): Promise<Turn> {
  const doFetch = deps.fetch ?? fetch;
  const res = await doFetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${deps.apiKey}` },
    body: JSON.stringify({
      model: deps.model,
      temperature: 0.3,
      max_tokens: 500,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt(known) },
        ...body.history,
        { role: "user", content: body.message || "Hello" },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI returned HTTP ${res.status}`);
  const out = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = JSON.parse(out.choices?.[0]?.message?.content ?? "") as { reply?: string; fields?: unknown; complete?: boolean };
  const merged = { ...known, ...cleanFields(parsed.fields) };
  return {
    reply: (parsed.reply ?? "").trim() || "Could you tell me a bit more about your shipment?",
    fields: merged,
    complete: Boolean(parsed.complete) && !missingStep(merged),
  };
}

/** Fills the gaps the customer never states explicitly. */
function finalize<T extends Turn>(turn: T): T {
  if (turn.fields.weight && !turn.fields.weightUnit) turn.fields.weightUnit = "kg";
  if (turn.complete && !turn.fields.country) turn.fields.country = turn.fields.originCountry;
  return turn;
}

/** POST /v1/quote-assistant: one chat turn of Ask Kilogy AI on the public quote page. */
export function quoteAssistantRouter(deps: QuoteAssistantDeps) {
  const r = Router();
  r.post("/quote-assistant", async (req, res) => {
    const body = turnBody.parse(req.body);
    const known = cleanFields(body.fields);
    if (!deps.apiKey) {
      res.json(finalize({ ...scriptedTurn(body.message, known), source: "built-in" }));
      return;
    }
    try {
      res.json(finalize({ ...(await openaiTurn(deps, body, known)), source: "openai" }));
    } catch {
      res.json(finalize({ ...scriptedTurn(body.message, known), source: "built-in", note: "The AI service didn't answer, so I'm using the built-in questions." }));
    }
  });
  return r;
}
