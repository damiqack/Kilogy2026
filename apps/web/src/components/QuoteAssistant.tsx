import { CloseOutlined, RobotFilled, SendOutlined } from "@ant-design/icons";
import { Alert, Button, Input, Tag } from "antd";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../lib/http";
import { useLang } from "./Lang";
import "./quote-assistant.css";

/** Form fields Ask Kilogy AI can fill; mirrors the server's schema (services/api/src/routes/quoteAssistant.ts). */
export interface AssistantFields {
  name?: string;
  company?: string;
  email?: string;
  phone?: string;
  country?: string;
  originCountry?: string;
  originCity?: string;
  destCountry?: string;
  destCity?: string;
  commodity?: string;
  weight?: number;
  weightUnit?: string;
  packages?: number;
  mode?: string;
  priority?: string;
  shipDate?: string;
  dangerous?: string;
}

interface TurnResponse {
  reply: string;
  fields: AssistantFields;
  complete: boolean;
  source: "openai" | "built-in";
  note?: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

/**
 * Ask Kilogy AI: a floating chat helper on the public quote page. It asks simple questions,
 * sends each answer to POST /v1/quote-assistant, and hands every field it learns to the
 * parent so the quote form fills in live while the customer chats.
 */
export function QuoteAssistant({ onFields }: { onFields: (fields: AssistantFields) => void }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [fields, setFields] = useState<AssistantFields>({});
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"openai" | "built-in" | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, busy]);

  async function turn(message: string) {
    setError(null);
    setBusy(true);
    try {
      const history = messages.slice(-10).map(({ role, content }) => ({ role, content }));
      const r = await apiRequest<TurnResponse>("/v1/quote-assistant", { body: { message, history, fields } });
      setMessages((m) => [...m, { role: "assistant", content: r.note ? `${r.reply}\n\n(${r.note})` : r.reply }]);
      setFields(r.fields);
      setSource(r.source);
      onFields(r.fields);
      if (r.complete) setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function openPanel() {
    setOpen(true);
    if (!messages.length && !busy) void turn(""); // first call: the assistant greets and asks its first question
  }

  function send() {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    void turn(text);
  }

  if (!open) {
    return (
      <button type="button" className="qa-fab" onClick={openPanel}>
        <RobotFilled /> {t("Ask Kilogy AI", "Demandez à Kilogy IA")}
      </button>
    );
  }

  return (
    <div className="qa-panel" role="dialog" aria-label={t("Ask Kilogy AI quote helper", "Assistant de soumission Kilogy IA")}>
      <header className="qa-head">
        <RobotFilled />
        <div>
          <b>{t("Ask Kilogy AI", "Demandez à Kilogy IA")}</b>
          <span>{t("I'll fill the quote form in for you", "Je remplis le formulaire pour vous")}</span>
        </div>
        {source && <Tag className="qa-source">{source === "openai" ? "AI" : t("Guided", "Guidé")}</Tag>}
        <Button type="text" size="small" icon={<CloseOutlined />} onClick={() => setOpen(false)} aria-label={t("Close", "Fermer")} />
      </header>

      <div className="qa-log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`qa-msg is-${m.role}`}>{m.content}</div>
        ))}
        {busy && <div className="qa-msg is-assistant qa-typing">{t("Typing…", "En train d'écrire…")}</div>}
        {done && !busy && (
          <div className="qa-done">
            {t("The form on this page is filled in — review it and press “Request My Quote”.", "Le formulaire de cette page est rempli — vérifiez-le et appuyez sur « Demander ma soumission ».")}
          </div>
        )}
        <div ref={end} />
      </div>

      {error && <Alert type="error" showIcon title={error} className="qa-error" />}

      <form
        className="qa-form"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Input.TextArea
          aria-label={t("Your answer", "Votre réponse")}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t("Type your answer…", "Écrivez votre réponse…")}
          autoSize={{ minRows: 1, maxRows: 4 }}
          maxLength={1000}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={busy} disabled={!draft.trim()} aria-label={t("Send", "Envoyer")} />
      </form>
    </div>
  );
}
