import { Button, Card, Empty, Segmented, Spin, Table } from "antd";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { QuoteRequestsTable } from "../components/QuoteRequestsTable";
import { PageHeader } from "../components/PageHeader";
import { listQuotes } from "../data/api";
import { useStore } from "../data/store";
import type { Quote } from "../data/types";
import { dateTime, place } from "../lib/format";
import { cad } from "../lib/money";
import { readQuoteRequests, type QuoteRequest } from "../lib/quoteRequest";
import { useAuth } from "../data/auth";

export function QuotesPage() {
  const { quotes: localQuotes } = useStore();
  const { call } = useAuth();
  const navigate = useNavigate();
  const [quotes, setQuotes] = useState<Quote[]>(localQuotes);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "requests" ? "requests" : "quotes";
  const [requests, setRequests] = useState<QuoteRequest[]>(readQuoteRequests);

  // Website quote requests now live on the API; merge in any left over from when this browser
  // stored them locally (deduped by reference), so nothing sent earlier disappears.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await call<{ data: (QuoteRequest & { topic: string })[] }>("/v1/inquiries");
        const remote = r.data.filter((i) => i.topic === "quote");
        const refs = new Set(remote.map((i) => i.ref));
        if (!cancelled) setRequests([...remote, ...readQuoteRequests().filter((i) => !refs.has(i.ref))].sort((a, b) => b.at.localeCompare(a.at)));
      } catch {
        /* API down: the locally saved requests are already shown */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [call]);

  // Quotes from the API gateway when it is running, plus any made in this browser; without the
  // API the page quietly shows the local quotes, so the prototype works on its own.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const remote = await listQuotes();
        const ids = new Set(remote.map((q) => q.id));
        const merged = [...remote, ...localQuotes.filter((q) => !ids.has(q.id))]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        if (!cancelled) setQuotes(merged);
      } catch {
        if (!cancelled) setQuotes(localQuotes);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [localQuotes]);

  return (
    <>
      <PageHeader
        title="Quotes"
        subtitle="Quotes are valid for 24 hours."
        extra={
          <Button type="primary" onClick={() => navigate("/quotes/new")}>
            New quote
          </Button>
        }
      />
      <Segmented
        aria-label="Quotes view"
        style={{ marginBottom: 12 }}
        value={view}
        onChange={(v) => setParams(v === "requests" ? { view: "requests" } : {}, { replace: true })}
        options={[
          { value: "quotes", label: `Quotes (${quotes.length})` },
          { value: "requests", label: `Website requests (${requests.length})` },
        ]}
      />
      {view === "requests" ? (
        <Card size="small" title="Quote requests from the website" extra={<span className="ktiny">Sent by customers from the Get a quote page</span>}>
          <QuoteRequestsTable rows={requests} />
        </Card>
      ) : (
      <Card size="small">
        <Spin spinning={loading}>
          <Table<Quote>
            rowKey="id"
            size="small"
            dataSource={quotes}
            locale={{ emptyText: <Empty description="No quotes yet" /> }}
            pagination={{ pageSize: 20, hideOnSinglePage: true }}
            scroll={{ x: 800 }}
            columns={[
              {
                title: "Requested",
                dataIndex: "createdAt",
                render: (v: string, q) => <Link to={`/quotes/${q.id}`}>{dateTime(v)}</Link>,
              },
              {
                title: "Lane",
                key: "lane",
                render: (_, q) => `${place(q.request.origin)} → ${place(q.request.destination)}`,
              },
              {
                title: "Weight (kg)",
                key: "w",
                align: "right",
                render: (_, q) => q.request.package.weight_kg,
              },
              {
                title: "Options",
                key: "n",
                align: "right",
                render: (_, q) => q.options.length,
              },
              {
                title: "Top option",
                key: "best",
                render: (_, q) =>
                  q.options[0]
                    ? `${q.options[0].carrier_name} · ${q.options[0].service_name ?? q.options[0].service}`
                    : "–",
              },
              {
                title: "Lowest price (CAD)",
                key: "min",
                align: "right",
                render: (_, q) =>
                  q.options.length ? cad(Math.min(...q.options.map((o) => o.price_usd))) : "–",
              },
            ]}
          />
        </Spin>
      </Card>
      )}
    </>
  );
}