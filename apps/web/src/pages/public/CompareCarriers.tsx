import { ArrowRightOutlined, CheckOutlined, ExportOutlined } from "@ant-design/icons";
import { Button, Segmented } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ocean from "../../assets/photos/slide-ocean.webp";
import { countryName, useLang } from "../../components/Lang";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import { PROVIDERS, type Capability, type Category } from "../../config/integrations";
import { CARRIERS } from "../../data/carriers";
import { siteCopy } from "../landing/content";
import "../landing/landing.css";
import "./public.css";

/** Public company facts for each provider (their own websites; no prices or partnership claims). */
const ABOUT: Record<string, { website: string; en: string; fr: string }> = {
  maersk: { website: "https://www.maersk.com", en: "Danish container shipping and integrated logistics group with a global ocean network.", fr: "Groupe danois de transport maritime par conteneurs et de logistique intégrée, avec un réseau océanique mondial." },
  msc: { website: "https://www.msc.com", en: "Mediterranean Shipping Company, one of the world's largest container carriers.", fr: "Mediterranean Shipping Company, l'un des plus grands transporteurs de conteneurs au monde." },
  zim: { website: "https://www.zim.com", en: "Israeli container line known for digital tools and niche ocean routes.", fr: "Compagnie maritime israélienne reconnue pour ses outils numériques et ses routes spécialisées." },
  "cma-cgm": { website: "https://www.cma-cgm.com", en: "French container shipping and logistics group serving ports worldwide.", fr: "Groupe français de transport maritime et de logistique desservant les ports du monde entier." },
  "hapag-lloyd": { website: "https://www.hapag-lloyd.com", en: "German container line with global liner services and reefer expertise.", fr: "Compagnie maritime allemande offrant des services mondiaux et une expertise en conteneurs réfrigérés." },
  one: { website: "https://www.one-line.com", en: "Ocean Network Express, a Singapore-based container line formed by three Japanese carriers.", fr: "Ocean Network Express, compagnie maritime basée à Singapour issue de trois transporteurs japonais." },
  dhl: { website: "https://www.dhl.com", en: "International express courier for documents and parcels in more than 220 countries and territories.", fr: "Messagerie express internationale pour documents et colis dans plus de 220 pays et territoires." },
  fedex: { website: "https://www.fedex.com", en: "Express and parcel delivery with international air services.", fr: "Livraison express et de colis avec services aériens internationaux." },
  ups: { website: "https://www.ups.com", en: "Parcel delivery and logistics with ground, air and international services.", fr: "Livraison de colis et logistique : services terrestres, aériens et internationaux." },
  "canada-post": { website: "https://www.canadapost-postescanada.ca", en: "Canada's postal service, shipping parcels from Canada domestically and abroad.", fr: "Le service postal du Canada, pour l'expédition de colis au pays et à l'étranger." },
  purolator: { website: "https://www.purolator.com", en: "Canadian courier for express and ground parcels within Canada and to the U.S.", fr: "Messagerie canadienne pour colis express et terrestres au Canada et vers les États-Unis." },
  ship4wd: { website: "https://ship4wd.com", en: "Digital freight forwarder for small and mid-sized businesses in North America.", fr: "Transitaire numérique pour les petites et moyennes entreprises en Amérique du Nord." },
  project44: { website: "https://www.project44.com", en: "Supply chain visibility platform that tracks shipments across many carriers.", fr: "Plateforme de visibilité qui suit les envois de nombreux transporteurs." },
  freightos: { website: "https://www.freightos.com", en: "Online freight marketplace for comparing and booking international freight.", fr: "Marché en ligne pour comparer et réserver du fret international." },
  fourkites: { website: "https://www.fourkites.com", en: "Real-time shipment visibility with predictive arrival times.", fr: "Visibilité des envois en temps réel avec heures d'arrivée prédictives." },
};

const CATEGORY: Record<Category, { en: string; fr: string }> = {
  ocean: { en: "Ocean freight", fr: "Fret maritime" }, air_express: { en: "Air and express", fr: "Aérien et express" },
  canadian: { en: "Canadian delivery", fr: "Livraison au Canada" }, forwarding: { en: "Freight forwarding", fr: "Transit de fret" },
  platform: { en: "Multi-carrier platform", fr: "Plateforme multitransporteurs" },
};
const MODE: Record<string, { en: string; fr: string }> = {
  air: { en: "Air", fr: "Aérien" }, ocean: { en: "Ocean", fr: "Maritime" }, road: { en: "Road", fr: "Routier" }, rail: { en: "Rail", fr: "Ferroviaire" }, parcel: { en: "Parcel", fr: "Colis" },
};
const CAN: Partial<Record<Capability, { en: string; fr: string }>> = {
  rates: { en: "Instant rates", fr: "Tarifs instantanés" }, quotes: { en: "Freight quotes", fr: "Soumissions de fret" }, booking: { en: "Booking", fr: "Réservation" },
  tracking: { en: "Tracking", fr: "Suivi" }, documents: { en: "Shipping documents", fr: "Documents d'expédition" }, pickup: { en: "Pickup", fr: "Ramassage" },
};
/** Demo record for the carriers already in the prototype's network, keyed by provider id. */
const RECORD: Record<string, string> = { dhl: "dhl", fedex: "fedex", ups: "ups", "canada-post": "canadapost", maersk: "maersk" };

/**
 * Public carrier comparison at /compare, opened in a new tab from the homepage's "Compare options".
 * Shows every shipping company in the Kilogy network with company information; prices come with a quote.
 */
export function CompareCarriersPage() {
  useScrollOnNavigate();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { lang, t } = useLang();
  const c = siteCopy(lang);
  const L = (x: { en: string; fr: string }) => x[lang];
  const [mode, setMode] = useState<string>("all");

  const [fromCountry, fromCity] = (params.get("from") ?? "").split(":");
  const [toCountry, toCity] = (params.get("to") ?? "").split(":");
  const hasLane = !!(fromCountry && toCountry);
  const cargo = c.CARGO_TYPES.find((x) => x.value === params.get("cargo"))?.label ?? params.get("cargo");
  const date = params.get("date") && dayjs(params.get("date")).isValid() ? dayjs(params.get("date")).locale(lang).format(lang === "fr" ? "D MMMM YYYY" : "MMMM D, YYYY") : null;
  const quoteLink = `/quote?${params.toString()}`;

  const shown = PROVIDERS.filter((p) => mode === "all" || p.modes.includes(mode));

  return (
    <div className="pub">
      <PublicHeader />
      <main>
      <section className="pub-hero has-photo" style={{ backgroundImage: `url(${ocean})` }}>
        <div className="lp-wrap">
          <span className="lp-eyebrow">{t("Compare carriers", "Comparer les transporteurs")}</span>
          <h1>{t("Every shipping company in the Kilogy network", "Toutes les entreprises de transport du réseau Kilogy")}</h1>
          <p>{t("See who can move your goods, by air, ocean or road. When you request a quote, Kilogy compares their live prices and transit times for your shipment.",
            "Voyez qui peut transporter vos marchandises par avion, par bateau ou par route. Lorsque vous demandez une soumission, Kilogy compare leurs prix et délais pour votre envoi.")}</p>
          {hasLane && (
            <div className="cmp-lane">
              <span><b>{t("Your shipment", "Votre envoi")}</b>
                {fromCity}, {countryName(fromCountry, lang)} → {toCity}, {countryName(toCountry, lang)}
                {cargo && ` · ${cargo}`}{params.get("weight") && ` · ${params.get("weight")}`}{date && ` · ${t("ships", "expédié le")} ${date}`}</span>
              <Button type="primary" onClick={() => navigate(quoteLink)}>{t("Get prices for this shipment", "Obtenir les prix pour cet envoi")} <ArrowRightOutlined /></Button>
            </div>
          )}
        </div>
      </section>

      <div className="lp-wrap cmp-body">
        <div className="cmp-bar">
          <Segmented aria-label={t("Transport mode", "Mode de transport")} value={mode} onChange={(v) => setMode(String(v))}
            options={[{ value: "all", label: `${t("All", "Tous")} (${PROVIDERS.length})` }, ...["air", "ocean", "road"].map((m) => ({ value: m, label: `${L(MODE[m])} (${PROVIDERS.filter((p) => p.modes.includes(m)).length})` }))]} />
          <span className="cmp-note">{c.NETWORK.note} <Link to="/legal#integrations">{c.NETWORK.notice}</Link></span>
        </div>

        <ul className="cmp-grid">
          {shown.map((p) => {
            const about = ABOUT[p.id];
            const rec = CARRIERS.find((x) => x.id === RECORD[p.id]);
            const features = p.capabilities.filter((x) => CAN[x]);
            return (
              <li key={p.id} className="cmp-card">
                <div className="cmp-head">
                  <h2>{p.name}</h2>
                  <span className="cmp-cat">{L(CATEGORY[p.category])}</span>
                </div>
                {about && <p className="cmp-about">{L(about)}</p>}
                <dl className="cmp-facts">
                  <div><dt>{t("Modes", "Modes")}</dt><dd>{p.modes.map((m) => L(MODE[m])).join(", ")}</dd></div>
                  {rec && <div><dt>{t("Coverage", "Couverture")}</dt><dd>{rec.coverage}</dd></div>}
                  {rec && <div><dt>{t("On-time record", "Ponctualité")}</dt><dd>{Math.round(rec.onTime * 100)}% <small>{t("(sample)", "(exemple)")}</small></dd></div>}
                  <div><dt>{t("In Kilogy", "Dans Kilogy")}</dt><dd>{p.phase === 1 ? t("Connecting first", "Connexion en priorité") : p.phase === 2 ? t("Coming next", "Prochaine étape") : t("Planned", "Prévu")}</dd></div>
                </dl>
                {features.length > 0 && (
                  <ul className="cmp-can">{features.map((x) => <li key={x}><CheckOutlined />{L(CAN[x]!)}</li>)}</ul>
                )}
                {about && <a className="cmp-site" href={about.website} target="_blank" rel="noreferrer">{about.website.replace(/^https:\/\/(www\.)?/, "")} <ExportOutlined aria-label={t("opens in a new tab", "s'ouvre dans un nouvel onglet")} /></a>}
              </li>
            );
          })}
        </ul>

        <div className="lp-cta" style={{ marginTop: 48 }}>
          <div>
            <h2>{t("Ready to compare prices?", "Prêt à comparer les prix?")}</h2>
            <p>{t("Tell us about your shipment and Kilogy will come back with the options for your lane.", "Parlez-nous de votre envoi et Kilogy vous proposera les options pour votre trajet.")}</p>
          </div>
          <Button size="large" onClick={() => navigate(hasLane ? quoteLink : "/quote")}>{c.GET_QUOTE} <ArrowRightOutlined /></Button>
        </div>
      </div>

      </main>
      <PublicFooter />
    </div>
  );
}
