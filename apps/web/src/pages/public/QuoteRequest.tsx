import { CheckCircleFilled, FileSearchOutlined, InboxOutlined, LockOutlined, MailOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { Alert, App, Button, Checkbox, Col, DatePicker, Form, Input, InputNumber, Row, Select, Upload, type UploadFile } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import port from "../../assets/photos/slide-port.webp";
import multimodal from "../../assets/photos/slide-multimodal.webp";
import { CarrierLogos } from "../../components/CarrierLogos";
import { KilogyLogo } from "../../components/KilogyLogo";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import { QuoteAssistant, type AssistantFields } from "../../components/QuoteAssistant";
import { COUNTRIES } from "../../config/reference";
import {
  ACK, ACK_FR, ASSISTANCE, CONTAINERS, CURRENCIES, MARKETING, MARKETING_FR, MODES, optionsFor, PACKAGE_TYPES, PRIORITIES, ROLES,
  SERVICES, SHIPMENT_TYPES, submitInquiry, VOLUME_UNITS, WEIGHT_UNITS, YES_NO_UNSURE, type QuoteRequest,
} from "../../lib/quoteRequest";
import { countryName, useLang } from "../../components/Lang";
import { FOOTER_BYLINE, FOOTER_LANES, siteCopy } from "../landing/content";
import { CONTACT } from "./about-content";
import "../landing/landing.css";
import "./public.css";

const COUNTRY = new Map(COUNTRIES);
const MAX_FILE_MB = 10;

/** "CA:Montreal" from the homepage quick-quote box → country code and city. */
function splitPlace(v: string | null) {
  const [country, city] = (v ?? "").split(":");
  return COUNTRY.has(country) ? { country, city: city ?? "" } : { country: undefined, city: "" };
}


/** Public quote request page at /quote: everything a customer needs to ask Kilogy for a quotation. */
export function QuoteRequestPage() {
  useScrollOnNavigate();
  const { message } = App.useApp();
  const [params] = useSearchParams();
  const [form] = Form.useForm();
  const [sent, setSent] = useState<QuoteRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { lang, t } = useLang();
  const opts = (xs: string[]) => optionsFor(xs, lang);
  const countryOpts = COUNTRIES.map(([v, label]) => ({ value: v, label: countryName(v, lang, label) })).sort((a, b) => a.label.localeCompare(b.label, lang));
  const net = siteCopy(lang).NETWORK;
  const NEXT_STEPS = [
    { title: t("We review your request", "Nous examinons votre demande"), body: t("Our team checks the details and contacts you if anything is missing.", "Notre équipe vérifie les détails et communique avec vous s'il manque quelque chose.") },
    { title: t("We compare the options", "Nous comparons les options"), body: t("Kilogy compares suitable carriers and routes for your lane, cargo and priority.", "Kilogy compare les transporteurs et itinéraires adaptés à votre trajet, votre marchandise et votre priorité.") },
    { title: t("You receive your quotation", "Vous recevez votre soumission"), body: t("Pricing, service conditions and timing are sent to you. Nothing is booked until you confirm.", "Les prix, conditions de service et délais vous sont transmis. Rien n'est réservé avant votre confirmation.") },
  ];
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

  async function submit(v: Record<string, unknown>) {
    const day = (d: unknown) => (d ? (d as Dayjs).format("YYYY-MM-DD") : undefined);
    const files = ((v.files as UploadFile[] | undefined) ?? []).map((f) => ({ name: f.name, size: f.size ?? 0 }));
    const { ack: _ack, files: _files, ...rest } = v;
    setSubmitting(true);
    try {
      const payload = Object.fromEntries(
        Object.entries({ ...rest, topic: "quote", shipDate: day(v.shipDate), deliverBy: day(v.deliverBy), files }).filter(([, val]) => val !== undefined && val !== null),
      );
      const saved = await submitInquiry(payload);
      setSent({ ...payload, ref: saved.ref, at: saved.at } as unknown as QuoteRequest);
      window.scrollTo(0, 0);
    } finally {
      setSubmitting(false);
    }
  }

  /** Puts everything Ask Kilogy AI learned into the form, keeping only values the form accepts. */
  function applyAssistant(f: AssistantFields) {
    const v: Record<string, unknown> = {};
    const put = (key: string, value: unknown) => {
      if (value !== undefined && value !== null && value !== "") v[key] = value;
    };
    put("name", f.name);
    put("company", f.company);
    put("email", f.email);
    put("phone", f.phone);
    put("originCity", f.originCity);
    put("destCity", f.destCity);
    put("commodity", f.commodity);
    if (f.country && COUNTRY.has(f.country)) v.country = f.country;
    if (f.originCountry && COUNTRY.has(f.originCountry)) v.originCountry = f.originCountry;
    if (f.destCountry && COUNTRY.has(f.destCountry)) v.destCountry = f.destCountry;
    if (typeof f.weight === "number" && f.weight > 0) v.weight = f.weight;
    if (f.weightUnit && WEIGHT_UNITS.includes(f.weightUnit)) v.weightUnit = f.weightUnit;
    if (typeof f.packages === "number" && f.packages >= 1) v.packages = Math.round(f.packages);
    if (f.mode && MODES.includes(f.mode)) v.mode = f.mode;
    if (f.priority && PRIORITIES.includes(f.priority)) v.priority = f.priority;
    if (f.dangerous && YES_NO_UNSURE.includes(f.dangerous)) v.dangerous = f.dangerous;
    if (f.shipDate) {
      const d = dayjs(f.shipDate);
      if (d.isValid() && !d.isBefore(dayjs().startOf("day"))) v.shipDate = d;
    }
    form.setFieldsValue(v);
  }

  const checkFile = (file: File) => {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      message.error(t(`${file.name} is larger than ${MAX_FILE_MB} MB.`, `${file.name} dépasse ${MAX_FILE_MB} Mo.`));
      return Upload.LIST_IGNORE;
    }
    return false; // keep the file with the request; nothing uploads until the form is sent
  };

  return (
    <div className="pub">
      <PublicHeader />
      <main>
      <section className="pub-hero has-photo qr-hero" style={{ backgroundImage: `url(${port})` }}>
        <div className="lp-wrap">
          <span className="lp-eyebrow">{t("Get a quote", "Obtenir une soumission")}</span>
          <h1>{t("Get a logistics quote", "Obtenez une soumission logistique")}</h1>
          <p>{t("Tell us about your shipment and logistics requirements. KILOGY will use the information you provide to assess your needs and, where available, help identify suitable transportation and logistics options.", "Parlez-nous de votre envoi et de vos besoins logistiques. KILOGY utilisera ces renseignements pour évaluer vos besoins et, lorsque c'est possible, trouver des options de transport et de logistique adaptées.")}</p>
          <ul className="qr-trust">
            <li><SafetyCertificateOutlined /><span><b>{t("No obligation", "Sans engagement")}</b>{t("A request, not a booking", "Une demande, pas une réservation")}</span></li>
            <li><LockOutlined /><span><b>{t("Private", "Confidentiel")}</b>{t("Used only to answer your request", "Utilisé uniquement pour répondre à votre demande")}</span></li>
            <li><MailOutlined /><span><b>{t("Reference number", "Numéro de référence")}</b>{t("Given as soon as you send", "Remis dès l'envoi")}</span></li>
          </ul>
        </div>
      </section>

      <div className="lp-wrap qr-grid">
        <div>
          {sent ? (
            <div className="ct-done qr-done" role="status">
              <h2><CheckCircleFilled style={{ color: "#16a34a" }} /> {t("Thank you for contacting KILOGY.", "Merci d'avoir communiqué avec KILOGY.")}</h2>
              <p>{t("Your quotation request has been submitted. Our team will review the information and contact you if additional details are required.", "Votre demande de soumission a été envoyée. Notre équipe examinera l'information et communiquera avec vous si d'autres détails sont nécessaires.")}</p>
              <p>{t("Your request is not a confirmed booking. Pricing, availability, service conditions and delivery estimates will be communicated separately when available.", "Votre demande n'est pas une réservation confirmée. Les prix, la disponibilité, les conditions de service et les délais de livraison vous seront communiqués séparément.")}</p>
              <p style={{ marginBottom: 6 }}>{t("Reference number:", "Numéro de référence :")}</p>
              <span className="ct-ref">{sent.ref}</span>
              <dl className="qr-summary">
                <div><dt>{t("Route", "Trajet")}</dt><dd>{sent.originCity}, {countryName(sent.originCountry, lang, COUNTRY.get(sent.originCountry))} → {sent.destCity}, {countryName(sent.destCountry, lang, COUNTRY.get(sent.destCountry))}</dd></div>
                <div><dt>{t("Cargo", "Marchandise")}</dt><dd>{sent.commodity} · {sent.weight} {sent.weightUnit} · {sent.packages} {sent.packages === 1 ? t("package", "colis") : t("packages", "colis")}</dd></div>
                {sent.mode && <div><dt>{t("Mode", "Mode")}</dt><dd>{sent.mode}</dd></div>}
                {sent.priority && <div><dt>{t("Priority", "Priorité")}</dt><dd>{sent.priority}</dd></div>}
                <div><dt>{t("We'll reply to", "Réponse envoyée à")}</dt><dd>{sent.email}</dd></div>
              </dl>
              <p className="qr-fine">{t("A booking becomes effective only when the applicable provider or authorized party confirms acceptance under the relevant terms. Before payment or booking confirmation, you will receive the service details, applicable charges, cancellation conditions and the identity of the contracting party.", "Une réservation ne prend effet que lorsque le fournisseur concerné ou une partie autorisée confirme son acceptation selon les conditions applicables. Avant tout paiement ou confirmation, vous recevrez les détails du service, les frais applicables, les conditions d'annulation et l'identité de la partie contractante.")}</p>
              <div className="qr-done-actions">
                <Button onClick={() => { setSent(null); form.resetFields(); }}>{t("Request another quote", "Demander une autre soumission")}</Button>
                <Link to="/"><Button type="link">{t("Back to home", "Retour à l'accueil")}</Button></Link>
              </div>
            </div>
          ) : (
            <Form form={form} layout="vertical" requiredMark="optional" className="ct-form qr-form" onFinish={submit} scrollToFirstError initialValues={initialValues}>
              <Alert type="info" showIcon style={{ marginBottom: 8 }}
                title={t("Submitting this form is a request for information or a quotation. It does not confirm a booking or guarantee a price, capacity or delivery date.", "L'envoi de ce formulaire constitue une demande d'information ou de soumission. Il ne confirme pas une réservation et ne garantit ni un prix, ni une capacité, ni une date de livraison.")} />

              <fieldset className="qr-step">
                <legend><span className="qr-num">1</span>{t("Contact information", "Coordonnées")}</legend>
                <Row gutter={16}>
                  <Col xs={24} md={12}><Form.Item label={t("Full name", "Nom complet")} name="name" rules={[{ required: true, message: t("Enter your name", "Entrez votre nom") }]}><Input autoComplete="name" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Company name", "Nom de l'entreprise")} name="company"><Input autoComplete="organization" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Business email", "Courriel professionnel")} name="email" rules={[{ required: true, message: t("Enter your email", "Entrez votre courriel") }, { type: "email", message: t("Enter a valid email", "Entrez un courriel valide") }]}><Input autoComplete="email" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Telephone number", "Numéro de téléphone")} name="phone" rules={[{ required: true, message: t("Enter a phone number", "Entrez un numéro de téléphone") }, { pattern: /^[+\d\s().-]{7,20}$/, message: t("Enter a valid phone number", "Entrez un numéro de téléphone valide") }]}><Input autoComplete="tel" /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Country", "Pays")} name="country" rules={[{ required: true, message: t("Choose your country", "Choisissez votre pays") }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Your role", "Votre rôle")} name="role"><Select options={opts(ROLES)} allowClear /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">2</span>{t("Shipment requirements", "Exigences de l'envoi")}</legend>
                <Row gutter={16}>
                  <Col xs={24} md={8}><Form.Item label={t("Shipment type", "Type d'envoi")} name="shipmentType"><Select options={opts(SHIPMENT_TYPES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={8}><Form.Item label={t("Transportation mode", "Mode de transport")} name="mode"><Select options={opts(MODES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={8}><Form.Item label={t("Service required", "Service requis")} name="service"><Select options={opts(SERVICES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Origin country", "Pays d'origine")} name="originCountry" rules={[{ required: true, message: t("Choose the origin country", "Choisissez le pays d'origine") }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Origin city or postal code", "Ville ou code postal d'origine")} name="originCity" rules={[{ required: true, message: t("Enter the origin city or postal code", "Entrez la ville ou le code postal d'origine") }]}><Input /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Destination country", "Pays de destination")} name="destCountry" rules={[{ required: true, message: t("Choose the destination country", "Choisissez le pays de destination") }]}><Select showSearch optionFilterProp="label" options={countryOpts} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Destination city or postal code", "Ville ou code postal de destination")} name="destCity" rules={[{ required: true, message: t("Enter the destination city or postal code", "Entrez la ville ou le code postal de destination") }]}><Input /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Preferred shipping date", "Date d'expédition souhaitée")} name="shipDate"><DatePicker style={{ width: "100%" }} disabledDate={(d) => d.isBefore(dayjs().startOf("day"))} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Required delivery date", "Date de livraison requise")} name="deliverBy"><DatePicker style={{ width: "100%" }} disabledDate={(d) => d.isBefore(dayjs().startOf("day"))} /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">3</span>{t("Cargo details", "Détails de la marchandise")}</legend>
                <Row gutter={16}>
                  <Col span={24}><Form.Item label={t("Commodity description", "Description de la marchandise")} name="commodity" rules={[{ required: true, message: t("Describe the goods", "Décrivez la marchandise") }]}><Input placeholder={t("e.g. Laptop computers and accessories", "p. ex. Ordinateurs portables et accessoires")} /></Form.Item></Col>
                  <Col xs={16} md={8}><Form.Item label={t("Total weight", "Poids total")} name="weight" rules={[{ required: true, message: t("Enter the total weight", "Entrez le poids total") }]}><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={8} md={4}><Form.Item className="qr-unit" label={t("Unit", "Unité")} name="weightUnit"><Select options={opts(WEIGHT_UNITS)} /></Form.Item></Col>
                  <Col xs={16} md={8}><Form.Item label={t("Total volume", "Volume total")} name="volume"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={8} md={4}><Form.Item className="qr-unit" label={t("Unit", "Unité")} name="volumeUnit"><Select options={opts(VOLUME_UNITS)} /></Form.Item></Col>
                  <Col xs={12} md={6}><Form.Item label={t("Number of packages", "Nombre de colis")} name="packages" rules={[{ required: true, message: t("Enter the number of packages", "Entrez le nombre de colis") }]}><InputNumber min={1} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={12} md={6}><Form.Item label={t("Package type", "Type d'emballage")} name="packageType"><Select options={opts(PACKAGE_TYPES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Container requirement, if applicable", "Conteneur requis, le cas échéant")} name="container"><Select options={opts(CONTAINERS)} allowClear /></Form.Item></Col>
                  <Col span={24}><Form.Item label={t("Dimensions per package", "Dimensions par colis")} name="dimensions" extra={t("Length × width × height, with units, e.g. 120 × 80 × 100 cm", "Longueur × largeur × hauteur, avec unités, p. ex. 120 × 80 × 100 cm")}><Input /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Is the cargo dangerous or regulated?", "La marchandise est-elle dangereuse ou réglementée?")} name="dangerous"><Select options={opts(YES_NO_UNSURE)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Temperature-controlled transport?", "Transport à température contrôlée?")} name="temperature"><Select options={opts(["Yes", "No"])} allowClear /></Form.Item></Col>
                  <Col span={24}><Form.Item label={t("Additional handling requirements", "Exigences de manutention supplémentaires")} name="handling"><Input placeholder={t("e.g. Fragile, keep upright, liftgate needed at delivery", "p. ex. Fragile, garder à la verticale, hayon élévateur requis à la livraison")} /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">4</span>{t("Service preferences", "Préférences de service")}</legend>
                <Row gutter={16}>
                  <Col xs={24} md={12}><Form.Item label={t("Priority", "Priorité")} name="priority"><Select options={opts(PRIORITIES)} allowClear /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Preferred carrier", "Transporteur préféré")} name="preferredCarrier"><Input placeholder={t("Leave blank to let us recommend one", "Laissez vide pour que nous en recommandions un")} /></Form.Item></Col>
                  <Col xs={16} md={8}><Form.Item label={t("Budget", "Budget")} name="budget"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item></Col>
                  <Col xs={8} md={4}><Form.Item className="qr-unit" label={t("Currency", "Devise")} name="currency"><Select options={opts(CURRENCIES)} /></Form.Item></Col>
                  <Col xs={24} md={12}><Form.Item label={t("Customs or insurance assistance required?", "Aide pour les douanes ou l'assurance?")} name="assistance"><Select options={opts(ASSISTANCE)} allowClear /></Form.Item></Col>
                </Row>
              </fieldset>

              <fieldset className="qr-step">
                <legend><span className="qr-num">5</span>{t("Additional information", "Renseignements supplémentaires")}</legend>
                <Form.Item label={t("Message", "Message")} name="message" extra={t("Describe any special requirements, delivery constraints or additional services you need.", "Décrivez toute exigence particulière, contrainte de livraison ou service supplémentaire requis.")}>
                  <Input.TextArea rows={4} maxLength={2000} showCount />
                </Form.Item>
                <Form.Item label={t("Files", "Fichiers")} name="files" valuePropName="fileList" getValueFromEvent={(e) => e?.fileList}
                  extra={t(`Optional: packing list, commercial invoice or photos. PDF, Word, Excel, CSV, JPG or PNG, up to ${MAX_FILE_MB} MB each. Don't upload sensitive documents unless they're needed for the quote.`, `Facultatif : liste de colisage, facture commerciale ou photos. PDF, Word, Excel, CSV, JPG ou PNG, jusqu'à ${MAX_FILE_MB} Mo chacun. Ne téléversez pas de documents sensibles sauf s'ils sont nécessaires à la soumission.`)}>
                  <Upload.Dragger multiple maxCount={5} beforeUpload={checkFile} accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.jpg,.jpeg,.png">
                    <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                    <p className="ant-upload-text">{t("Drop files here or click to choose", "Déposez des fichiers ici ou cliquez pour les choisir")}</p>
                  </Upload.Dragger>
                </Form.Item>
              </fieldset>

              <Form.Item name="ack" valuePropName="checked" style={{ marginBottom: 6 }}
                rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error(t("Please confirm you have read the Privacy Policy", "Veuillez confirmer avoir lu la Politique de confidentialité")))) }]}>
                <Checkbox>{lang === "fr" ? ACK_FR : ACK} <Link to="/legal#privacy" target="_blank">{t("Read the Privacy Policy", "Lire la Politique de confidentialité")}</Link></Checkbox>
              </Form.Item>
              <Form.Item name="marketing" valuePropName="checked">
                <Checkbox>{lang === "fr" ? MARKETING_FR : MARKETING}</Checkbox>
              </Form.Item>
              <Button type="primary" size="large" htmlType="submit" loading={submitting} icon={<FileSearchOutlined />}>{t("Request My Quote", "Demander ma soumission")}</Button>
            </Form>
          )}
        </div>

        <aside className="qr-aside">
          <div className="qr-card">
            <img src={multimodal} alt={t("Container ship, truck and cargo plane at a port at night", "Porte-conteneurs, camion et avion-cargo dans un port, la nuit")} />
            <div className="qr-card-body">
              <h3>{t("What happens next", "Prochaines étapes")}</h3>
              <ol className="qr-next">
                {NEXT_STEPS.map((s) => <li key={s.title}><b>{s.title}</b><span>{s.body}</span></li>)}
              </ol>
            </div>
          </div>
          <div className="qr-brand">
            <KilogyLogo onDark height={30} />
            <p>{t("One platform. Every carrier. Every shipment.", "Une plateforme. Tous les transporteurs. Chaque envoi.")}</p>
            <p className="qr-lanes"><span>{t("Lanes we focus on", "Nos principaux corridors")}</span>{FOOTER_LANES}</p>
            <p className="qr-byline">{FOOTER_BYLINE}</p>
          </div>
          <div className="ct-box">
            <h3>{t("Questions first?", "Des questions d'abord?")}</h3>
            <p>{t("Email", "Écrivez à")} <a href={`mailto:${CONTACT.businessEmail}`}>{CONTACT.businessEmail}</a> {t("or", "ou")} <Link to="/contact">{t("send us a message", "envoyez-nous un message")}</Link>.</p>
          </div>
        </aside>
      </div>

      <section className="lp-wrap lp-logos qr-logos" aria-label={net.title}>
        <div className="lp-logos-head"><b>{net.title}</b><span>{net.note} <Link to="/legal#integrations">{net.notice}</Link></span></div>
        <CarrierLogos />
      </section>

      </main>
      {!sent && <QuoteAssistant onFields={applyAssistant} />}
      <PublicFooter />
    </div>
  );
}
