import { CheckCircleFilled, FileSearchOutlined, InfoCircleOutlined, MailOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Col, Form, Input, Row, Select, Space } from "antd";
import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Fill } from "../../components/Placeholder";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import { COUNTRIES } from "../../config/reference";
import { MARKETING, newReference, ROLES, saveInquiry } from "../../lib/quoteRequest";
import "../landing/landing.css";
import { CONTACT } from "./about-content";
import "./public.css";

// Quote requests have their own page (/quote); this form is for everything else.
const TOPICS = [
  { value: "business", label: "Business inquiry" },
  { value: "partnership", label: "Logistics partnership" },
  { value: "integration", label: "Technology integration" },
  { value: "privacy", label: "Privacy request" },
  { value: "security", label: "Security report" },
];
const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));
const countryOpts = COUNTRIES.map(([v, label]) => ({ value: v, label }));
const ACK = "I have read the KILOGY Privacy Policy and understand that my information will be used to respond to my message.";

/** Contact us page at /contact. Quote requests go to their own page, /quote. */
export function ContactPage() {
  useScrollOnNavigate();
  const [params] = useSearchParams();
  const [form] = Form.useForm();
  const topic: string = Form.useWatch("topic", form) ?? params.get("topic") ?? "business";
  const [sent, setSent] = useState<{ ref: string; topic: string } | null>(null);

  const submit = (values: Record<string, unknown>) => {
    const ref = newReference("C");
    // No backend yet: keep a copy in this browser so the demo can show what was sent.
    saveInquiry({ ref, at: new Date().toISOString(), ...values });
    setSent({ ref, topic: String(values.topic) });
    window.scrollTo(0, 0);
  };

  // Old links to the quote form on this page now go to the quote page.
  if (params.get("topic") === "quote") return <Navigate to="/quote" replace />;

  return (
    <div className="pub">
      <PublicHeader />
      <section className="pub-hero">
        <div className="lp-wrap">
          <span className="lp-eyebrow">Contact us</span>
          <h1>Talk to the KILOGY team</h1>
          <p>For business inquiries, logistics partnerships or technology integration opportunities, send us the details below. Need a price? <Link to="/quote">Request a quote</Link>.</p>
        </div>
      </section>

      <div className="lp-wrap ct-grid">
        <main>
          {sent ? (
            <div className="ct-done" role="status">
              <h2><CheckCircleFilled style={{ color: "#16a34a" }} /> Thank you for contacting KILOGY.</h2>
              <p>Your message has been sent. Our team will reply to the email address you provided.</p>
              <p style={{ marginBottom: 6 }}>Reference number:</p>
              <span className="ct-ref">{sent.ref}</span>
              <Space style={{ marginTop: 20, display: "flex" }} wrap>
                <Button onClick={() => { setSent(null); form.resetFields(); }}>Send another message</Button>
                <Link to="/"><Button type="link">Back to home</Button></Link>
              </Space>
            </div>
          ) : (
            <Form form={form} layout="vertical" requiredMark="optional" className="ct-form" onFinish={submit} scrollToFirstError
              onValuesChange={(changed) => { if ("topic" in changed) form.setFields([{ name: "message", errors: [] }]); }}
              initialValues={{ topic: TOPICS.some((t) => t.value === params.get("topic")) ? params.get("topic") : "business" }}>
              <Form.Item label="What can we help with?" name="topic" rules={[{ required: true }]}>
                <Select options={TOPICS} style={{ maxWidth: 340 }} />
              </Form.Item>


              <h2>Contact information</h2>
              <Row gutter={16}>
                <Col xs={24} md={12}><Form.Item label="Full name" name="name" rules={[{ required: true, message: "Enter your name" }]}><Input autoComplete="name" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label="Company name" name="company"><Input autoComplete="organization" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label="Business email" name="email" rules={[{ required: true, message: "Enter your email" }, { type: "email", message: "Enter a valid email" }]}><Input autoComplete="email" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label="Telephone number" name="phone" rules={[{ required: true, message: "Enter a phone number" }, { pattern: /^[+\d\s().-]{7,20}$/, message: "Enter a valid phone number" }]}><Input autoComplete="tel" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label="Country" name="country" rules={[{ required: true, message: "Choose your country" }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label="Your role" name="role"><Select options={opts(ROLES)} allowClear /></Form.Item></Col>
              </Row>


              <h2>Your message</h2>
              <Form.Item label="Message" name="message" rules={[{ required: true, message: "Write a message" }]}>
                <Input.TextArea rows={5} maxLength={2000} showCount />
              </Form.Item>
              {topic === "security" && (
                <Alert type="warning" showIcon style={{ marginBottom: 16 }}
                  title="Do not access, modify or disclose data beyond the scope of authorization when investigating a suspected vulnerability." />
              )}

              <Form.Item name="ack" valuePropName="checked" style={{ marginBottom: 6 }}
                rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error("Please confirm you have read the Privacy Policy"))) }]}>
                <Checkbox>{ACK} <Link to="/legal#privacy" target="_blank">Read the Privacy Policy</Link></Checkbox>
              </Form.Item>
              <Form.Item name="marketing" valuePropName="checked">
                <Checkbox>{MARKETING}</Checkbox>
              </Form.Item>
              <Button type="primary" size="large" htmlType="submit">Send message</Button>
            </Form>
          )}
        </main>

        <aside className="ct-aside">
          <div className="ct-box">
            <h3><MailOutlined /> Reach us directly</h3>
            <dl>
              <dt>Business inquiries</dt><dd><Fill text={CONTACT.businessEmail} /></dd>
              <dt>Privacy questions</dt><dd><Fill text={CONTACT.privacyEmail} /></dd>
              <dt>Security reports</dt><dd><Fill text={CONTACT.securityEmail} /></dd>
              <dt>Website</dt><dd><Fill text={CONTACT.website} /></dd>
            </dl>
          </div>
          <div className="ct-box">
            <h3>Need a quote?</h3>
            <p>Tell us about your shipment and our team will come back with the options for your lane.</p>
            <Link to="/quote"><Button type="primary" block icon={<FileSearchOutlined />}>Request a quote</Button></Link>
          </div>
          <p className="ktiny"><InfoCircleOutlined /> Highlighted details are still being confirmed by KILOGY.</p>
        </aside>
      </div>

      <PublicFooter />
    </div>
  );
}
