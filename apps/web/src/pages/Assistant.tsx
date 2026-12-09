import { RobotOutlined, SendOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, Avatar, Button, Card, Input, Segmented, Tag } from "antd";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import type { AssistantFields } from "../components/QuoteAssistant";
import { requestQuote } from "../data/ai";
import { useAuth } from "../data/auth";
import { isDelayed } from "../data/insights";
import { useStore } from "../data/store";
import type { Preferences, Quote, QuoteRequest } from "../data/types";
import { place } from "../lib/format";
import { cad } from "../lib/money";
import { apiRequest } from "../lib/http";
import "./assistant.css";

type Mode = "ask" | "quote";
interface AskMessage { role: "user" | "assistant"; content: string; source?: "claude" | "built-in"; note?: string }
interface QuoteMessage { role: "user" | "assistant"; content: string; source?: "openai" | "built-in"; note?: string }

const ASK_SUGGESTIONS = [
  "Which shipments are delayed right now?",
  "How many shipments are in transit?",
  "Which carrier handles most of our shipments?",
  "Where do I add a new staff member?",
];

const QUOTE_SUGGESTIONS = [
  "Quote Montreal to Lagos, 250 kg of auto parts",
  "I need options from Toronto to Accra",
  "Build a quote for apparel, 80 kg, Vancouver to Nairobi",
];

const PRESETS: Record<string, Preferences> = {
  Balanced: { cost: 35, speed: 30, carbon: 20, reliability: 15 },
  "Lowest cost": { cost: 80, speed: 5, carbon: 5, reliability: 10 },
  Fastest: { cost: 5, speed: 80, carbon: 0, reliability: 15 },
  "Lowest CO₂": { cost: 15, speed: 5, carbon: 70, reliability: 10 },
};

function prefsFromPriority(priority?: string): Preferences {
  if (priority === "Lowest available cost") return PRESETS["Lowest cost"];
  if (priority === "Fastest available delivery") return PRESETS.Fastest;
  if (priority === "Lower environmental impact") return PRESETS["Lowest CO₂"];
  return PRESETS.Balanced;
}

function weightKg(f: AssistantFields): number {
  const w = f.weight ?? 10;
  if (f.weightUnit === "lb") return Math.round((w / 2.20462) * 100) / 100;
  if (f.weightUnit === "metric tonnes") return w * 1000;
  return w;
}

function toQuoteRequest(f: AssistantFields): QuoteRequest {
  return {
    origin: { country: f.originCountry!, city: f.originCity },
    destination: { country: f.destCountry!, city: f.destCity },
    package: {
      weight_kg: weightKg(f),
      dimensions: { l: 30, w: 20, h: 15 },
      description: f.commodity,
    },
    service_type: ["express", "standard", "economy"],
    ai_optimize: true,
    preferences: prefsFromPriority(f.priority),
  };
}

interface QuoteTurn {
  reply: string;
  fields: AssistantFields;
  complete: boolean;
  source: "openai" | "built-in";
  note?: string;
}

/** Ask Kilogy at /assistant: platform Q&A, plus a Build-a-quote chatbot for staff. */
export function AssistantPage() {
  const { call, user } = useAuth();
  const { shipments, quotes, payments, saveQuote } = useStore();
  const [mode, setMode] = useState<Mode>("ask");

  const [askMessages, setAskMessages] = useState<AskMessage[]>([]);
  const [quoteMessages, setQuoteMessages] = useState<QuoteMessage[]>([]);
  const [quoteFields, setQuoteFields] = useState<AssistantFields>({});
  const [builtQuote, setBuiltQuote] = useState<Quote | null>(null);

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const quoteStarted = useRef(false);

  const messages = mode === "ask" ? askMessages : quoteMessages;
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [messages, busy, builtQuote, mode]);

  // Shipments live in this browser in the prototype, so they travel with the question.
  const context = () => ({
    shipments: shipments.slice(0, 200).map((s) => ({
      trackingId: s.trackingId, status: s.status, origin: place(s.origin), destination: place(s.destination),
      carrier: s.selected.carrier_name, mode: s.selected.route?.primary_mode, eta: s.selected.risk?.eta?.latest?.slice(0, 10),
      priceUsd: s.selected.price_usd, delayed: isDelayed(s), createdAt: s.createdAt.slice(0, 10),
    })),
    quotes: quotes.length,
    payments: {
      count: payments.length,
      collectedUsd: payments.filter((p) => p.status === "succeeded").reduce((a, p) => a + p.amount_usd, 0),
      outstandingUsd: payments.filter((p) => p.status !== "succeeded").reduce((a, p) => a + p.amount_usd, 0),
    },
  });

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setError(null);
    setDraft("");
    const history = askMessages.slice(-8).map(({ role, content }) => ({ role, content }));
    setAskMessages((m) => [...m, { role: "user", content: q }]);
    setBusy(true);
    try {
      const r = await call<{ answer: string; source: "claude" | "built-in"; note?: string }>("/v1/ask", { body: { question: q, history, context: context() } });
      setAskMessages((m) => [...m, { role: "assistant", content: r.answer, source: r.source, note: r.note }]);
    } catch (e) {
      setError((e as Error).message);
      setAskMessages((m) => m.slice(0, -1));
      setDraft(q);
    } finally {
      setBusy(false);
    }
  }

  async function quoteTurn(message: string, showUser = true) {
    if (busy) return;
    setError(null);
    if (showUser && message) {
      setDraft("");
      setQuoteMessages((m) => [...m, { role: "user", content: message }]);
    }
    setBusy(true);
    try {
      const history = quoteMessages.slice(-10).map(({ role, content }) => ({ role, content }));
      // Staff Build-a-quote uses the same helper as the public site, with audience=staff (no contact fields).
      const r = await apiRequest<QuoteTurn>("/v1/quote-assistant", {
        body: { message, history, fields: quoteFields, audience: "staff" },
      });
      setQuoteFields(r.fields);
      setQuoteMessages((m) => [...m, { role: "assistant", content: r.note ? `${r.reply}\n\n(${r.note})` : r.reply, source: r.source, note: r.note }]);

      if (r.complete) {
        try {
          const req = toQuoteRequest(r.fields);
          const q = await requestQuote(req);
          saveQuote(q);
          setBuiltQuote(q);
          const top = q.options.slice(0, 3).map((o) =>
            `${o.rank}. ${o.carrier_name} · ${o.service_name ?? o.service} · ${cad(o.price_usd)} · ${o.transit_days}d · AI ${o.ai_score}`,
          ).join("\n");
          setQuoteMessages((m) => [...m, {
            role: "assistant",
            content: `Quote ready (${q.options.length} options${q.source === "mock" ? ", mock ranking" : ""}):\n${top || "No carrier rates returned."}`,
            source: r.source,
          }]);
        } catch (genErr) {
          setError((genErr as Error).message);
          setQuoteMessages((m) => [...m, {
            role: "assistant",
            content: "I have the shipment details, but generating carrier options failed. Try “Open a new quote” under Quotes, or ask me again in a moment.",
            source: "built-in",
          }]);
        }
      }
    } catch (e) {
      setError((e as Error).message);
      if (showUser && message) {
        setQuoteMessages((m) => m.slice(0, -1));
        setDraft(message);
      }
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setDraft("");
    if (next === "quote" && !quoteStarted.current && !quoteMessages.length) {
      quoteStarted.current = true;
      void quoteTurn("", false); // empty message: assistant greets and asks the first question
    }
  }

  function send() {
    if (mode === "ask") void ask(draft);
    else void quoteTurn(draft.trim());
  }

  function resetQuote() {
    setQuoteMessages([]);
    setQuoteFields({});
    setBuiltQuote(null);
    quoteStarted.current = true;
    void quoteTurn("", false);
  }

  return (
    <>
      <PageHeader
        title="Ask Kilogy"
        subtitle={mode === "ask"
          ? "Ask about shipments, carriers, quotes and where to find things. Answers only use data you're allowed to see."
          : "Answer a few shipment questions and I’ll generate ranked carrier options for a live quote."}
      />
      <Segmented
        className="kask-modes"
        value={mode}
        onChange={(v) => switchMode(v as Mode)}
        options={[
          { value: "ask", label: "Ask about Kilogy" },
          { value: "quote", label: "Build a quote" },
        ]}
      />
      <Card className="kask">
        <div className="kask-log" aria-live="polite">
          {mode === "ask" && !askMessages.length && (
            <div className="kask-empty">
              <RobotOutlined />
              <p>Hi {user?.name.split(" ")[0]}, what would you like to know?</p>
              <div className="kask-suggest">
                {ASK_SUGGESTIONS.map((s) => <Button key={s} onClick={() => ask(s)}>{s}</Button>)}
              </div>
            </div>
          )}
          {mode === "quote" && !quoteMessages.length && !busy && (
            <div className="kask-empty">
              <RobotOutlined />
              <p>Build a quote by chatting</p>
              <div className="kask-suggest">
                {QUOTE_SUGGESTIONS.map((s) => (
                  <Button key={s} onClick={() => { quoteStarted.current = true; void quoteTurn(s); }}>{s}</Button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={`${mode}-${i}`} className={`kask-msg is-${m.role}`}>
              <Avatar size={30} icon={m.role === "user" ? <UserOutlined /> : <RobotOutlined />} className="kask-av" />
              <div>
                <div className="kask-bubble">{m.content}</div>
                {m.role === "assistant" && m.source && (
                  <div className="kask-meta">
                    <Tag>{m.source === "built-in" ? "Guided" : "AI"}</Tag>
                    {"note" in m && m.note && <span>{m.note}</span>}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="kask-msg is-assistant"><Avatar size={30} icon={<RobotOutlined />} className="kask-av" /><div className="kask-bubble kask-typing">Thinking…</div></div>}
          {mode === "quote" && builtQuote && !busy && (
            <div className="kask-quote-done">
              <Link to={`/quotes/${builtQuote.id}`}><Button type="primary">Open quote</Button></Link>
              <Button onClick={resetQuote}>Start another quote</Button>
            </div>
          )}
          <div ref={end} />
        </div>
        {error && <Alert type="error" showIcon title={error} style={{ margin: "0 16px 12px" }} />}
        <form className="kask-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <Input.TextArea
            aria-label={mode === "ask" ? "Your question" : "Your answer"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={mode === "ask" ? "e.g. Where is KLG-20261101-101?" : "e.g. Montreal, Canada"}
            autoSize={{ minRows: 1, maxRows: 5 }}
            maxLength={1000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={busy} disabled={!draft.trim()}>
            {mode === "ask" ? "Ask" : "Send"}
          </Button>
        </form>
      </Card>
    </>
  );
}
