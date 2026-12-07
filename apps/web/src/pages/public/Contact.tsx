import { CheckCircleFilled, FileSearchOutlined, MailOutlined } from "@ant-design/icons";
import { Alert, Button, Checkbox, Col, Form, Input, Row, Select, Space } from "antd";
import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { countryName, useLang } from "../../components/Lang";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import { COUNTRIES } from "../../config/reference";
import { MARKETING, MARKETING_FR, optionsFor, ROLES, submitInquiry } from "../../lib/quoteRequest";
import "../landing/landing.css";
import { CONTACT } from "./about-content";
import "./public.css";

/** Contact us page at /contact (English or French). Quote requests go to their own page, /quote. */
export function ContactPage() {
  useScrollOnNavigate();
  const { lang, t } = useLang();
  const [params] = useSearchParams();
  const [form] = Form.useForm();
  const topic: string = Form.useWatch("topic", form) ?? params.get("topic") ?? "business";
  const [sent, setSent] = useState<{ ref: string; topic: string } | null>(null);
  const countryOpts = COUNTRIES.map(([v, label]) => ({ value: v, label: countryName(v, lang, label) })).sort((a, b) => a.label.localeCompare(b.label, lang));

  // Quote requests have their own page; this form is for everything else.
  const TOPICS = [
    { value: "business", label: t("Business inquiry", "Demande d'affaires") },
    { value: "partnership", label: t("Logistics partnership", "Partenariat logistique") },
    { value: "integration", label: t("Technology integration", "Intégration technologique") },
    { value: "privacy", label: t("Privacy request", "Demande liée à la confidentialité") },
    { value: "security", label: t("Security report", "Signalement de sécurité") },
  ];

  const submit = async (values: Record<string, unknown>) => {
    const { ack: _ack, ...rest } = values;
    // Stored by the API; kept in this browser only if the API can't be reached.
    const saved = await submitInquiry(Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined && v !== null)));
    setSent({ ref: saved.ref, topic: String(values.topic) });
    window.scrollTo(0, 0);
  };

  // Old links to the quote form on this page now go to the quote page.
  if (params.get("topic") === "quote") return <Navigate to="/quote" replace />;

  return (
    <div className="pub">
      <PublicHeader />
      <main>
      <section className="pub-hero">
        <div className="lp-wrap">
          <span className="lp-eyebrow">{t("Contact us", "Nous joindre")}</span>
          <h1>{t("Talk to the KILOGY team", "Parlez à l'équipe KILOGY")}</h1>
          <p>{t("For business inquiries, logistics partnerships or technology integration opportunities, send us the details below.", "Pour une demande d'affaires, un partenariat logistique ou une occasion d'intégration technologique, envoyez-nous les détails ci-dessous.")} {t("Need a price?", "Besoin d'un prix?")} <Link to="/quote">{t("Request a quote", "Demander une soumission")}</Link>.</p>
        </div>
      </section>

      <div className="lp-wrap ct-grid">
        <div>
          {sent ? (
            <div className="ct-done" role="status">
              <h2><CheckCircleFilled style={{ color: "#16a34a" }} /> {t("Thank you for contacting KILOGY.", "Merci d'avoir communiqué avec KILOGY.")}</h2>
              <p>{t("Your message has been sent. Our team will reply to the email address you provided.", "Votre message a été envoyé. Notre équipe répondra à l'adresse courriel que vous avez fournie.")}</p>
              <p style={{ marginBottom: 6 }}>{t("Reference number:", "Numéro de référence :")}</p>
              <span className="ct-ref">{sent.ref}</span>
              <Space style={{ marginTop: 20, display: "flex" }} wrap>
                <Button onClick={() => { setSent(null); form.resetFields(); }}>{t("Send another message", "Envoyer un autre message")}</Button>
                <Link to="/"><Button type="link">{t("Back to home", "Retour à l'accueil")}</Button></Link>
              </Space>
            </div>
          ) : (
            <Form form={form} layout="vertical" requiredMark="optional" className="ct-form" onFinish={submit} scrollToFirstError
              onValuesChange={(changed) => { if ("topic" in changed) form.setFields([{ name: "message", errors: [] }]); }}
              initialValues={{ topic: TOPICS.some((x) => x.value === params.get("topic")) ? params.get("topic") : "business" }}>
              <Form.Item label={t("What can we help with?", "Comment pouvons-nous vous aider?")} name="topic" rules={[{ required: true }]}>
                <Select options={TOPICS} style={{ maxWidth: 340 }} />
              </Form.Item>

              <h2>{t("Contact information", "Coordonnées")}</h2>
              <Row gutter={16}>
                <Col xs={24} md={12}><Form.Item label={t("Full name", "Nom complet")} name="name" rules={[{ required: true, message: t("Enter your name", "Entrez votre nom") }]}><Input autoComplete="name" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label={t("Company name", "Nom de l'entreprise")} name="company"><Input autoComplete="organization" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label={t("Business email", "Courriel professionnel")} name="email" rules={[{ required: true, message: t("Enter your email", "Entrez votre courriel") }, { type: "email", message: t("Enter a valid email", "Entrez un courriel valide") }]}><Input autoComplete="email" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label={t("Telephone number", "Numéro de téléphone")} name="phone" rules={[{ required: true, message: t("Enter a phone number", "Entrez un numéro de téléphone") }, { pattern: /^[+\d\s().-]{7,20}$/, message: t("Enter a valid phone number", "Entrez un numéro de téléphone valide") }]}><Input autoComplete="tel" /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label={t("Country", "Pays")} name="country" rules={[{ required: true, message: t("Choose your country", "Choisissez votre pays") }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item label={t("Your role", "Votre rôle")} name="role"><Select options={optionsFor(ROLES, lang)} allowClear /></Form.Item></Col>
              </Row>

              <h2>{t("Your message", "Votre message")}</h2>
              <Form.Item label={t("Message", "Message")} name="message" rules={[{ required: true, message: t("Write a message", "Écrivez un message") }]}>
                <Input.TextArea rows={5} maxLength={2000} showCount />
              </Form.Item>
              {topic === "security" && (
                <Alert type="warning" showIcon style={{ marginBottom: 16 }}
                  title={t("Do not access, modify or disclose data beyond the scope of authorization when investigating a suspected vulnerability.", "N'accédez pas aux données, ne les modifiez pas et ne les divulguez pas au-delà de ce qui est autorisé lorsque vous examinez une vulnérabilité soupçonnée.")} />
              )}

              <Form.Item name="ack" valuePropName="checked" style={{ marginBottom: 6 }}
                rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error(t("Please confirm you have read the Privacy Policy", "Veuillez confirmer avoir lu la Politique de confidentialité")))) }]}>
                <Checkbox>{t("I have read the KILOGY Privacy Policy and understand that my information will be used to respond to my message.", "J'ai lu la Politique de confidentialité de KILOGY et je comprends que mes renseignements serviront à répondre à mon message.")} <Link to="/legal#privacy" target="_blank">{t("Read the Privacy Policy", "Lire la Politique de confidentialité")}</Link></Checkbox>
              </Form.Item>
              <Form.Item name="marketing" valuePropName="checked">
                <Checkbox>{lang === "fr" ? MARKETING_FR : MARKETING}</Checkbox>
              </Form.Item>
              <Button type="primary" size="large" htmlType="submit">{t("Send message", "Envoyer le message")}</Button>
            </Form>
          )}
        </div>

        <aside className="ct-aside">
          <div className="ct-box">
            <h3><MailOutlined /> {t("Reach us directly", "Écrivez-nous directement")}</h3>
            <dl>
              <dt>KILOGY</dt><dd><a href={`mailto:${CONTACT.businessEmail}`}>{CONTACT.businessEmail}</a></dd>
              <dt>Kimuntu Power Inc.</dt><dd><a href={`mailto:${CONTACT.companyEmail}`}>{CONTACT.companyEmail}</a></dd>
              <dt>{t("Privacy and security", "Confidentialité et sécurité")}</dt><dd><a href={`mailto:${CONTACT.privacyEmail}`}>{CONTACT.privacyEmail}</a></dd>
              <dt>{t("Website", "Site Web")}</dt><dd><a href={CONTACT.website} target="_blank" rel="noreferrer">{CONTACT.website.replace("https://", "")}</a></dd>
            </dl>
          </div>
          <div className="ct-box">
            <h3>{t("Need a quote?", "Besoin d'une soumission?")}</h3>
            <p>{t("Tell us about your shipment and our team will come back with the options for your lane.", "Parlez-nous de votre envoi et notre équipe vous proposera les options pour votre trajet.")}</p>
            <Link to="/quote"><Button type="primary" block icon={<FileSearchOutlined />}>{t("Request a quote", "Demander une soumission")}</Button></Link>
          </div>
        </aside>
      </div>

      </main>
      <PublicFooter />
    </div>
  );
}
