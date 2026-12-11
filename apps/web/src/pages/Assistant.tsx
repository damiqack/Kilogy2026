import { RobotOutlined, SendOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, Avatar, Button, Card, Input, Tag } from "antd";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { useAuth } from "../data/auth";
import { isDelayed } from "../data/insights";
import { useStore } from "../data/store";
import { place } from "../lib/format";
import "./assistant.css";

interface Message { role: "user" | "assistant"; content: string; source?: "openai" | "claude" | "built-in"; note?: string }

const SUGGESTIONS = [
  "Which shipments are delayed right now?",
  "How many shipments are in transit?",
  "Which carrier handles most of our shipments?",
  "Where do I add a new staff member?",
];

/** Ask Kilogy at /assistant: questions about shipments, carriers and the platform, answered by the API. */
export function AssistantPage() {
  const { call, user } = useAuth();
  const { shipments, quotes, payments } = useStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  // Block body: newer browsers return a promise from scrollIntoView, which React would treat as a cleanup.
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [messages, busy]);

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
    const history = messages.slice(-8).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: "user", content: q }]);
    setBusy(true);
    try {
      const r = await call<{ answer: string; source: "openai" | "claude" | "built-in"; note?: string }>("/v1/ask", { body: { question: q, history, context: context() } });
      setMessages((m) => [...m, { role: "assistant", content: r.answer, source: r.source, note: r.note }]);
    } catch (e) {
      setError((e as Error).message);
      setMessages((m) => m.slice(0, -1));
      setDraft(q);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Ask Kilogy AI" subtitle="Ask about shipments, carriers, quotes and where to find things. Answers only use data you're allowed to see." />
      <Card className="kask">
        <div className="kask-log" aria-live="polite">
          {!messages.length && (
            <div className="kask-empty">
              <RobotOutlined />
              <p>Hi {user?.name.split(" ")[0]}, what would you like to know?</p>
              <div className="kask-suggest">
                {SUGGESTIONS.map((s) => <Button key={s} onClick={() => ask(s)}>{s}</Button>)}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`kask-msg is-${m.role}`}>
              <Avatar size={30} icon={m.role === "user" ? <UserOutlined /> : <RobotOutlined />} className="kask-av" />
              <div>
                <div className="kask-bubble">{m.content}</div>
                {m.role === "assistant" && (
                  <div className="kask-meta">
                    <Tag>{m.source === "built-in" ? "Built-in answer" : "AI answer"}</Tag>
                    {m.note && <span>{m.note}</span>}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="kask-msg is-assistant"><Avatar size={30} icon={<RobotOutlined />} className="kask-av" /><div className="kask-bubble kask-typing">Thinking…</div></div>}
          <div ref={end} />
        </div>
        {error && <Alert type="error" showIcon title={error} style={{ margin: "0 16px 12px" }} />}
        <form className="kask-form" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
          <Input.TextArea aria-label="Your question" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. Where is KLG-20261101-101?"
            autoSize={{ minRows: 1, maxRows: 5 }} maxLength={1000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(draft); } }} />
          <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={busy} disabled={!draft.trim()}>Ask</Button>
        </form>
      </Card>
    </>
  );
}
