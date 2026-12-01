import { Descriptions, Empty, Table } from "antd";
import { COUNTRIES } from "../config/reference";
import { dateTime } from "../lib/format";
import type { QuoteRequest } from "../lib/quoteRequest";

const COUNTRY = new Map(COUNTRIES);
const where = (city: string, country: string) => `${city}, ${COUNTRY.get(country) ?? country}`;
const show = (v: unknown) => (v === undefined || v === null || v === "" ? "—" : String(v));

/** Quote requests customers sent from the public /quote page, for admins on the Quotes page. */
export function QuoteRequestsTable({ rows }: { rows: QuoteRequest[] }) {
  return (
    <Table<QuoteRequest>
      rowKey="ref"
      size="small"
      dataSource={rows}
      pagination={{ pageSize: 20, hideOnSinglePage: true }}
      scroll={{ x: 900 }}
      locale={{ emptyText: <Empty description="No quote requests from the website yet" /> }}
      expandable={{
        expandedRowRender: (r) => (
          <Descriptions size="small" column={{ xs: 1, md: 2, xl: 3 }} bordered>
            <Descriptions.Item label="Email">{r.email}</Descriptions.Item>
            <Descriptions.Item label="Phone">{r.phone}</Descriptions.Item>
            <Descriptions.Item label="Role">{show(r.role)}</Descriptions.Item>
            <Descriptions.Item label="Shipment type">{show(r.shipmentType)}</Descriptions.Item>
            <Descriptions.Item label="Service">{show(r.service)}</Descriptions.Item>
            <Descriptions.Item label="Dates">{r.shipDate ? `Ship ${r.shipDate}` : "—"}{r.deliverBy ? ` · deliver by ${r.deliverBy}` : ""}</Descriptions.Item>
            <Descriptions.Item label="Volume">{r.volume ? `${r.volume} ${r.volumeUnit ?? ""}` : "—"}</Descriptions.Item>
            <Descriptions.Item label="Packages">{r.packages} {r.packageType ?? ""}</Descriptions.Item>
            <Descriptions.Item label="Container">{show(r.container)}</Descriptions.Item>
            <Descriptions.Item label="Dimensions">{show(r.dimensions)}</Descriptions.Item>
            <Descriptions.Item label="Dangerous or regulated">{show(r.dangerous)}</Descriptions.Item>
            <Descriptions.Item label="Temperature control">{show(r.temperature)}</Descriptions.Item>
            <Descriptions.Item label="Handling">{show(r.handling)}</Descriptions.Item>
            <Descriptions.Item label="Budget">{r.budget ? `${r.budget.toLocaleString()} ${r.currency ?? ""}` : "—"}</Descriptions.Item>
            <Descriptions.Item label="Preferred carrier">{show(r.preferredCarrier)}</Descriptions.Item>
            <Descriptions.Item label="Customs or insurance help">{show(r.assistance)}</Descriptions.Item>
            <Descriptions.Item label="Files">{r.files?.length ? r.files.map((f) => f.name).join(", ") : "—"}</Descriptions.Item>
            <Descriptions.Item label="Marketing emails">{r.marketing ? "Yes" : "No"}</Descriptions.Item>
            <Descriptions.Item label="Message" span={3}>{show(r.message)}</Descriptions.Item>
          </Descriptions>
        ),
      }}
      columns={[
        { title: "Received", dataIndex: "at", defaultSortOrder: "descend", sorter: (a, b) => a.at.localeCompare(b.at), render: (v: string) => dateTime(v) },
        { title: "Reference", dataIndex: "ref", render: (v: string) => <span className="mono">{v}</span> },
        { title: "Customer", key: "who", render: (_, r) => <div><strong>{r.name}</strong>{r.company && <div className="ktiny">{r.company}</div>}</div> },
        { title: "Lane", key: "lane", render: (_, r) => `${where(r.originCity, r.originCountry)} → ${where(r.destCity, r.destCountry)}` },
        { title: "Cargo", key: "cargo", render: (_, r) => `${r.commodity} · ${r.weight} ${r.weightUnit}` },
        { title: "Mode", dataIndex: "mode", render: show },
        { title: "Priority", dataIndex: "priority", render: show },
      ]}
    />
  );
}
