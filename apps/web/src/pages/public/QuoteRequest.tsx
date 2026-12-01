import { CheckCircleFilled, FileSearchOutlined, InboxOutlined, LockOutlined, MailOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { Alert, App, Button, Checkbox, Col, DatePicker, Form, Input, InputNumber, Row, Select, Upload, type UploadFile } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import port from "../../assets/photos/slide-port.webp";
import multimodal from "../../assets/photos/slide-multimodal.webp";
import { CarrierLogos } from "../../components/CarrierLogos";
import { KilogyLogo } from "../../components/KilogyLogo";
import { Fill } from "../../components/Placeholder";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import { COUNTRIES } from "../../config/reference";
import {
  ACK, ASSISTANCE, CONTAINERS, CURRENCIES, MARKETING, MODES, newReference, PACKAGE_TYPES, PRIORITIES, ROLES, saveInquiry,
  SERVICES, SHIPMENT_TYPES, VOLUME_UNITS, WEIGHT_UNITS, YES_NO_UNSURE, type QuoteRequest,
} from "../../lib/quoteRequest";
import { FOOTER_BYLINE, FOOTER_LANES, NETWORK } from "../landing/content";
import { CONTACT } from "./about-content";
import "../landing/landing.css";
import "./public.css";

const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));
const countryOpts = COUNTRIES.map(([v, label]) => ({ value: v, label }));
const COUNTRY = new Map(COUNTRIES);
const MAX_FILE_MB = 10;

/** "CA:Montreal" from the homepage quick-quote box → country code and city. */
function splitPlace(v: string | null) {
  const [country, city] = (v ?? "").split(":");
  return COUNTRY.has(country) ? { country, city: city ?? "" } : { country: undefined, city: "" };
}

const NEXT_STEPS = [
  { title: "We review your request", body: "Our team checks the details and contacts you if anything is missing." },
  { title: "We compare the options", body: "Kilogy compares suitable carriers and routes for your lane, cargo and priority." },
  { title: "You receive your quotation", body: "Pricing, service conditions and timing are sent to you. Nothing is booked until you confirm." },
];

/** Public quote request page at /quote: everything a customer needs to ask Kilogy for a quotation. */
export function QuoteRequestPage() {
  useScrollOnNavigate();
  const { message } = App.useApp();
  const [params] = useSearchParams();
  const [form] = Form.useForm();
  const [sent, setSent] = useState<QuoteRequest | null>(null);

  const from = splitPlace(params.get("from"));
  const to = splitPlace(params.get("to"));
  const weight = parseFloat(params.get("weight") ?? "");
  const date = params.get("date");
  const initialValues = {
    weightUnit: "kg", volumeUnit: "m³", packages: 1, currency: "CAD",
    originCountry: from.country, originCity: from.city, destCountry: to.country, destCity: to.city,
    commodity: params.get("cargo") ?? undefined,
    weight: Number.isFinite(weight) && weight > 0 ? weight : undefined,
    shipDate: date && dayjs(date).isValid() ? dayjs(date) : undefined,
  };

  function submit(v: Record<string, unknown>) {
    const day = (d: unknown) => (d ? (d as Dayjs).format("YYYY-MM-DD") : undefined);
    const files = ((v.files as UploadFile[] | undefined) ?? []).map((f) => ({ name: f.name, size: f.size ?? 0 }));
    const { ack: _ack, files: _files, ...rest } = v;
    const request = { ...rest, ref: newReference("Q"), at: new Date().toISOString(), topic: "quote", shipDate: day(v.shipDate), deliverBy: day(v.deliverBy), files } as QuoteRequest;
    saveInquiry(request as unknown as Record<string, unknown>);
    setSent(request);
    window.scrollTo(0, 0);
  }

  const checkFile = (file: File) => {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      message.error(`${file.name} is larger than ${MAX_FILE_MB} MB.`);
      return Upload.LIST_IGNORE;
    }
    return false; // keep the file with the request; nothing uploads until the form is sent
  };

  return (
    <div className="pub">
      <PublicHeader />
      <section className="pub-hero has-photo qr-hero" style={{ backgroundImage: `url(${port})` }}>
        <div className="lp-wrap">
          <span className="lp-eyebrow">Get a quote</span>
          <h1>Get a logistics quote</h1>
          <p>Tell us about your shipment and logistics requirements. KILOGY will use the information you provide to assess your needs and, where available, help identify suitable transportation and logistics options.</p>
          <ul className="qr-trust">
            <li><SafetyCertificateOutlined /><span><b>No obligation</b>A request, not a booking</span></li>
            <li><LockOutlined /><span><b>Private</b>Used only to answer your request</span></li>
            <li><MailOutlined /><span><b>Reference number</b>Given as soon as you send</span></li>
          </ul>
        </div>
      </section>

      <div className="lp-wrap qr-grid">
        <main>
          {sent ? (
            <div className="ct-done qr-done" role="status">
              <h2><CheckCircleFilled style={{ color: "#16a34a" }} /> Thank you for contacting KILOGY.</h2>
              <p>Your quotation request has been submitted. Our team will review the information and contact you if additional details are required.</p>
              <p>Your request is not a confirmed booking. Pricing, availability, service conditions and delivery estimates will be communicated separately when available.</p>
              <p style={{ marginBottom: 6 }}>Reference number:</p>
              <span className="ct-ref">{sent.ref}</span>
              <dl className="qr-summary">
                <div><dt>Route</dt><dd>{sent.originCity}, {COUNTRY.get(sent.originCountry) ?? sent.originCountry} → {sent.destCity}, {COUNTRY.get(sent.destCountry) ?? sent.destCountry}</dd></div>
                <div><dt>Cargo</dt><dd>{sent.commodity} · {sent.weight} {sent.weightUnit} · {sent.packages} {sent.packages === 1 ? "package" : "packages"}</dd></div>
                {sent.mode && <div><dt>Mode</dt><dd>{sent.mode}</dd></div>}
                {sent.priority && <div><dt>Priority</dt><dd>{sent.priority}</dd></div>}
                <div><dt>We'll reply to</dt><dd>{sent.email}</dd></div>
              </dl>
              <p className="qr-fine">A booking becomes effective only when the applicable provider or authorized party confirms acceptance under the relevant terms. Before payment or booking confirmation, you will receive the service details, applicable charges, cancellation conditions and the identity of the contracting party.</p>
              <div className="qr-done-actions">
                <Button onClick={() => { setSent(null); form.resetFields(); }}>Request another quote</Button>
                <Link to="/"><Button type="link">Back to home</Button></Link>
              </div>
            </div>
          ) : (
            <Form form={form} layout="vertical" requiredMark="optional" className="ct-form qr-form" onFinish={submit} scrollToFirstError initialValues={initialValues}>
              <Alert type="info" showIcon style={{ marginBottom: 8 }}
                title="Submitting this form is a request for information or a quotation. It does not confirm a booking or guarantee a price, capacity or delivery date." />

              <fieldset className="qr-step">
                <legend><span className="qr-num">1</span>Contact information</legend>
                <Row gutter={16}>
                  <Col xs={24} md={12}><Form.Item label="Full name" name="name" rules={[{ required: true, message: "Enter your name" }]}><Input autoComplete="name" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Company name" name="company"><Input autoComplete="organization" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Business email" name="email" rules={[{ required: true, message: "Enter your email" }, { type: "email", message: "Enter a valid email" }]}><Input autoComplete="email" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Telephone number" name="phone" rules={[{ required: true, message: "Enter a phone number" }, { pattern: /^[+\d\s().-]{7,20}$/, message: "Enter a valid phone number" }]}><Input autoComplete="tel" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Country" name="country" rules={[{ required: true, message: "Choose your country" }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Your role" name="role"><Select options={opts(ROLES)} allowClear /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">2</span>Shipment requirements</legend>
                <Row gutter={16}>
                  <Col xs={24} md={8}><Form.Item label="Shipment type" name="shipmentType"><Select options={opts(SHIPMENT_TYPES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={8}><Form.Item label="Transportation mode" name="mode"><Select options={opts(MODES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={8}><Form.Item label="Service required" name="service"><Select options={opts(SERVICES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Origin country" name="originCountry" rules={[{ required: true, message: "Choose the origin country" }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Origin city or postal code" name="originCity" rules={[{ required: true, message: "Enter the origin city or postal code" }]}><Input /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Destination country" name="destCountry" rules={[{ required: true, message: "Choose the destination country" }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Destination city or postal code" name="destCity" rules={[{ required: true, message: "Enter the destination city or postal code" }]}><Input /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Preferred shipping date" name="shipDate"><DatePicker style={{ width: "100%" }} disabledDate={(d) => d.isBefore(dayjs().startOf("day"))} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Required delivery date" name="deliverBy"><DatePicker style={{ width: "100%" }} disabledDate={(d) => d.isBefore(dayjs().startOf("day"))} /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">3</span>Cargo details</legend>
                <Row gutter={16}>
                  <Col span={24}><Form.Item label="Commodity description" name="commodity" rules={[{ required: true, message: "Describe the goods" }]}><Input placeholder="e.g. Laptop computers and accessories" /></Form.Item></Col>
                  <Col xs={16} md={8}><Form.Item label="Total weight" name="weight" rules={[{ required: true, message: "Enter the total weight" }]}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={8} md={4}><Form.Item className="qr-unit" label="Unit" name="weightUnit"><Select options={opts(WEIGHT_UNITS)} /></Form.Item></Col>
                  <Col xs={16} md={8}><Form.Item label="Total volume" name="volume"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={8} md={4}><Form.Item className="qr-unit" label="Unit" name="volumeUnit"><Select options={opts(VOLUME_UNITS)} /></Form.Item></Col>
                  <Col xs={12} md={6}><Form.Item label="Number of packages" name="packages" rules={[{ required: true, message: "Enter the number of packages" }]}><InputNumber min={1} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={12} md={6}><Form.Item label="Package type" name="packageType"><Select options={opts(PACKAGE_TYPES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Container requirement, if applicable" name="container"><Select options={opts(CONTAINERS)} allowClear /></Form.Item></Col>
                  <Col span={24}><Form.Item label="Dimensions per package" name="dimensions" extra="Length × width × height, with units, e.g. 120 × 80 × 100 cm"><Input /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Is the cargo dangerous or regulated?" name="dangerous"><Select options={opts(YES_NO_UNSURE)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Temperature-controlled transport?" name="temperature"><Select options={opts(["Yes", "No"])} allowClear /></Form.Item></Col>
                  <Col span={24}><Form.Item label="Additional handling requirements" name="handling"><Input placeholder="e.g. Fragile, keep upright, liftgate needed at delivery" /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">4</span>Service preferences</legend>
                <Row gutter={16}>
                  <Col xs={24} md={12}><Form.Item label="Priority" name="priority"><Select options={opts(PRIORITIES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Preferred carrier" name="preferredCarrier"><Input placeholder="Leave blank to let us recommend one" /></Form.Item></Col>
                  <Col xs={16} md={8}><Form.Item label="Budget" name="budget"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={8} md={4}><Form.Item className="qr-unit" label="Currency" name="currency"><Select options={opts(CURRENCIES)} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label="Customs or insurance assistance required?" name="assistance"><Select options={opts(ASSISTANCE)} allowClear /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">5</span>Additional information</legend>
                <Form.Item label="Message" name="message" extra="Describe any special requirements, delivery constraints or additional services you need.">
                  <Input.TextArea rows={4} maxLength={2000} showCount />
                </Form.Item>
                <Form.Item label="Files" name="files" valuePropName="fileList" getValueFromEvent={(e) => e?.fileList}
                  extra={`Optional: packing list, commercial invoice or photos. PDF, Word, Excel, CSV, JPG or PNG, up to ${MAX_FILE_MB} MB each. Don't upload sensitive documents unless they're needed for the quote.`}>
                  <Upload.Dragger multiple maxCount={5} beforeUpload={checkFile} accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.jpg,.jpeg,.png">
                    <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                    <p className="ant-upload-text">Drop files here or click to choose</p>
                  </Upload.Dragger>
                </Form.Item>
              </fieldset>

              <Form.Item name="ack" valuePropName="checked" style={{ marginBottom: 6 }}
                rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error("Please confirm you have read the Privacy Policy"))) }]}>
                <Checkbox>{ACK} <Link to="/legal#privacy" target="_blank">Read the Privacy Policy</Link></Checkbox>
              </Form.Item>
              <Form.Item name="marketing" valuePropName="checked">
                <Checkbox>{MARKETING}</Checkbox>
              </Form.Item>
              <Button type="primary" size="large" htmlType="submit" icon={<FileSearchOutlined />}>Request My Quote</Button>
            </Form>
          )}
        </main>

        <aside className="qr-aside">
          <div className="qr-card">
            <img src={multimodal} alt="Container ship, truck and cargo plane at a port at night" />
            <div className="qr-card-body">
              <h3>What happens next</h3>
              <ol className="qr-next">
                {NEXT_STEPS.map((s) => <li key={s.title}><b>{s.title}</b><span>{s.body}</span></li>)}
              </ol>
            </div>
          </div>
          <div className="qr-brand">
            <KilogyLogo onDark height={30} />
            <p>One platform. Every carrier. Every shipment.</p>
            <p className="qr-lanes"><span>Lanes we focus on</span>{FOOTER_LANES}</p>
            <p className="qr-byline">{FOOTER_BYLINE}</p>
          </div>
          <div className="ct-box">
            <h3>Questions first?</h3>
            <p>Email <Fill text={CONTACT.businessEmail} /> or <Link to="/contact">send us a message</Link>.</p>
          </div>
        </aside>
      </div>

      <section className="lp-wrap lp-logos qr-logos" aria-label={NETWORK.title}>
        <div className="lp-logos-head"><b>{NETWORK.title}</b><span>{NETWORK.note} <Link to="/legal#integrations">Integration notice</Link></span></div>
        <CarrierLogos />
      </section>

      <PublicFooter />
    </div>
  );
}
