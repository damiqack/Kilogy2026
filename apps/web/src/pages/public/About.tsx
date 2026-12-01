import {
  ApiOutlined, ArrowRightOutlined, BarChartOutlined, BranchesOutlined, ClusterOutlined, CreditCardOutlined, DashboardOutlined,
  DollarOutlined, EnvironmentOutlined, InboxOutlined, RiseOutlined, WarningOutlined,
} from "@ant-design/icons";
import { Button } from "antd";
import { useNavigate } from "react-router-dom";
import heroPhoto from "../../assets/photos/cta-network.webp";
import ambitionPhoto from "../../assets/photos/slide-multimodal.webp";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import "../landing/landing.css";
import { useLang } from "../../components/Lang";
import { aboutCopy } from "./about-content";
import "./public.css";

const SOLUTION_ICONS = [<DashboardOutlined />, <ApiOutlined />, <DollarOutlined />, <BranchesOutlined />, <EnvironmentOutlined />,
  <InboxOutlined />, <RiseOutlined />, <BarChartOutlined />, <CreditCardOutlined />, <ClusterOutlined />];

/** About us page at /about (copy in about-content.ts). */
export function AboutPage() {
  useScrollOnNavigate();
  const navigate = useNavigate();
  const { lang, t } = useLang();
  const { ABOUT_HERO, ABOUT_INTRO, AMBITION, AUDIENCE, CHALLENGE, COMMITMENT, HOW, MISSION, PRINCIPLES, SOLUTION_INTRO, SOLUTIONS, VISION } = aboutCopy(lang);
  return (
    <div className="pub">
      <PublicHeader />
      <main>
      <section className="pub-hero has-photo" style={{ backgroundImage: `url(${heroPhoto})` }}>
        <div className="lp-wrap">
          <span className="lp-eyebrow">{t("About us", "À propos")}</span>
          <h1>{ABOUT_HERO.title}</h1>
          <p>{ABOUT_HERO.body}</p>
        </div>
      </section>

      <section className="lp-wrap pub-section">
        {ABOUT_INTRO.map((p) => <p key={p} className="pub-lead">{p}</p>)}
        <div className="ab-pair">
          <div className="ab-card"><h3>{t("Our mission", "Notre mission")}</h3><p>{MISSION}</p></div>
          <div className="ab-card"><h3>{t("Our vision", "Notre vision")}</h3><p>{VISION}</p></div>
        </div>
      </section>

      <section className="lp-wrap pub-section ab-challenge">
        <div>
          <span className="lp-eyebrow is-dark">{t("The challenge we address", "Le défi que nous relevons")}</span>
          <h2 className="pub-h2">{t("Logistics is spread across too many systems", "La logistique est dispersée dans trop de systèmes")}</h2>
          <p className="pub-lead">{CHALLENGE.body}</p>
          <p className="pub-lead" style={{ marginBottom: 0 }}>{CHALLENGE.close}</p>
        </div>
        <div>
          <p className="pub-lead" style={{ marginBottom: 12, color: "#0f172a", fontWeight: 600 }}>{CHALLENGE.lead}</p>
          <ul>{CHALLENGE.points.map((p) => <li key={p}><WarningOutlined />{p}</li>)}</ul>
        </div>
      </section>

      <section className="lp-wrap pub-section">
        <span className="lp-eyebrow is-dark">{t("Our solution", "Notre solution")}</span>
        <h2 className="pub-h2">{t("One platform for the whole shipment", "Une seule plateforme pour tout l'envoi")}</h2>
        <p className="pub-lead">{SOLUTION_INTRO}</p>
        <ul className="ab-grid">
          {SOLUTIONS.map((s, i) => (
            <li key={s.title}><span className="ico" aria-hidden>{SOLUTION_ICONS[i]}</span><h3>{s.title}</h3><p>{s.body}</p></li>
          ))}
        </ul>
      </section>

      <section className="lp-wrap pub-section">
        <span className="lp-eyebrow is-dark">{t("How KILOGY works", "Comment fonctionne KILOGY")}</span>
        <p className="ab-flow-tag">{HOW.tagline}</p>
        <ol className="ab-flow">{HOW.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="ab-note">{HOW.note}</p>
      </section>

      <section className="lp-wrap pub-section">
        <span className="lp-eyebrow is-dark">{t("Who we serve", "Nos clients")}</span>
        <h2 className="pub-h2">{t("Built for businesses that move goods across borders", "Conçue pour les entreprises qui expédient à l'international")}</h2>
        <ul className="ab-chips">{AUDIENCE.map((a) => <li key={a}>{a}</li>)}</ul>
      </section>

      <section className="lp-wrap pub-section">
        <span className="lp-eyebrow is-dark">{t("Our technology philosophy", "Notre philosophie technologique")}</span>
        <h2 className="pub-h2">{t("Five principles", "Cinq principes")}</h2>
        <ul className="ab-principles">{PRINCIPLES.map((p) => <li key={p.title}><b>{p.title}</b><span>{p.body}</span></li>)}</ul>
      </section>

      <section className="lp-wrap pub-section ab-ambition">
        <img src={ambitionPhoto} alt={t("Container ship, truck and cargo plane at a port at night", "Porte-conteneurs, camion et avion-cargo dans un port, la nuit")} loading="lazy" />
        <div>
          <span className="lp-eyebrow is-dark">{t("Our global ambition", "Notre ambition mondiale")}</span>
          <h2 className="pub-h2">{t("Starting with Canada and Africa", "En commençant par le Canada et l'Afrique")}</h2>
          {AMBITION.map((p) => <p key={p}>{p}</p>)}
        </div>
      </section>

      <section className="lp-wrap">
        <div className="lp-cta" style={{ backgroundImage: "none" }}>
          <div>
            <h2>{t("Our commitment", "Notre engagement")}</h2>
            <p>{COMMITMENT}</p>
          </div>
          <Button size="large" onClick={() => navigate("/contact")}>{t("Contact us", "Nous joindre")} <ArrowRightOutlined /></Button>
        </div>
      </section>

      </main>
      <PublicFooter />
    </div>
  );
}
