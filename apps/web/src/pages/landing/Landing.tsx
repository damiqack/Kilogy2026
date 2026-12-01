import { ArrowRightOutlined, CalendarOutlined, CheckOutlined, ExportOutlined } from "@ant-design/icons";
import { Button, DatePicker, Input, Select } from "antd";
import dayjs from "dayjs";
import "dayjs/locale/fr";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import cta from "../../assets/photos/cta-network.webp";
import hero from "../../assets/photos/hero-network.webp";
import { CarrierLogos } from "../../components/CarrierLogos";
import { useLang } from "../../components/Lang";
import { ModeIcon } from "../../components/ModeIcon";
import { PhotoCarousel } from "../../components/PhotoCarousel";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import { siteCopy } from "./content";
import "./landing.css";
import { STEP_ART } from "./StepArt";

/**
 * Public landing page at "/" for customers, in English or French. Calls to action go to the public
 * quote page (/quote); "Compare options" opens the carrier comparison (/compare) in a new tab.
 * Nothing here links into the staff app or shows its data.
 */
export function LandingPage() {
  const navigate = useNavigate();
  const { lang } = useLang();
  const c = siteCopy(lang);
  useScrollOnNavigate();
  const [from, setFrom] = useState(c.ORIGINS[0].value);
  const [to, setTo] = useState(c.DESTINATIONS[0].value);
  const [cargo, setCargo] = useState(c.CARGO_TYPES[0].value);
  const [weight, setWeight] = useState("500 kg");
  const [when, setWhen] = useState(dayjs().add(3, "day"));
  const compare = () => {
    const q = new URLSearchParams({ from, to, cargo, weight, date: when.format("YYYY-MM-DD") });
    window.open(`/compare?${q}`, "_blank", "noopener");
  };

  return (
    <div className="lp">
      <main>
      <section className="lp-hero">
        <div className="lp-hero-photo" style={{ backgroundImage: `url(${hero})` }} aria-hidden />
        <PublicHeader overHero />
        <div className="lp-wrap lp-hero-copy">
          <span className="lp-eyebrow">{c.HERO.eyebrow}</span>
          <h1>{c.HERO.title}</h1>
          <p>{c.HERO.body}</p>
          <div className="lp-hero-ctas">
            <Button type="primary" size="large" onClick={() => navigate("/quote")}>{c.GET_QUOTE} <ArrowRightOutlined /></Button>
          </div>
        </div>
      </section>

      <div className="lp-wrap">
        <form className="lp-quote" aria-label={c.QUICK.label} onSubmit={(e) => { e.preventDefault(); compare(); }}>
          <label><span>{c.QUICK.from}</span><Select aria-label={c.QUICK.from} value={from} onChange={setFrom} options={c.ORIGINS} variant="borderless" /></label>
          <label><span>{c.QUICK.to}</span><Select aria-label={c.QUICK.to} value={to} onChange={setTo} options={c.DESTINATIONS} variant="borderless" /></label>
          <label><span>{c.QUICK.cargo}</span><Select aria-label={c.QUICK.cargo} value={cargo} onChange={setCargo} options={c.CARGO_TYPES} variant="borderless" /></label>
          <label><span>{c.QUICK.weight}</span><Input aria-label={c.QUICK.weight} value={weight} onChange={(e) => setWeight(e.target.value)} variant="borderless" /></label>
          <label><span>{c.QUICK.date}</span><DatePicker aria-label={c.QUICK.date} value={when} onChange={(d) => d && setWhen(d)} format={lang === "fr" ? "D MMM" : "MMM D"} variant="borderless" allowClear={false} suffixIcon={<CalendarOutlined />} /></label>
          <Button type="primary" htmlType="submit" size="large" title={c.QUICK.compareHint} icon={<ExportOutlined />} iconPlacement="end">{c.QUICK.compare}</Button>
        </form>
      </div>

      <section className="lp-wrap lp-logos" aria-label={c.NETWORK.title}>
        <div className="lp-logos-head"><b>{c.NETWORK.title}</b><span>{c.NETWORK.note} <Link to="/legal#integrations">{c.NETWORK.notice}</Link></span></div>
        <CarrierLogos />
      </section>

      <section className="lp-wrap lp-section" id="how">
        <h2 className="lp-h2">{c.STEPS_TITLE}</h2>
        <ol className="lp-steps">
          {c.STEPS.map((s, i) => (
            <li key={i}>{(() => { const Art = STEP_ART[i]; return <div className="lp-step-art"><Art /></div>; })()}<span className="lp-step-n">{String(i + 1).padStart(2, "0")}</span><h3>{s.title}</h3><p>{s.body}</p></li>
          ))}
        </ol>
      </section>

      <section className="lp-wrap lp-section" id="network">
        <div className="lp-section-head">
          <div>
            <span className="lp-eyebrow is-dark">{c.NETWORK_SECTION.eyebrow}</span>
            <h2 className="lp-h2">{c.NETWORK_SECTION.title}</h2>
          </div>
          <p>{c.NETWORK_SECTION.body}</p>
        </div>
        <PhotoCarousel key={lang} label={c.NETWORK_SECTION.carousel} slides={c.SLIDES} />
      </section>

      <section className="lp-wrap lp-split" id="quotes">
        <div className="lp-split-copy">
          <span className="lp-eyebrow is-dark">{c.QUOTES.eyebrow}</span>
          <h2 className="lp-h2">{c.QUOTES.title}</h2>
          <ul className="lp-checks">{c.QUOTES.points.map((p) => <li key={p}><CheckOutlined />{p}</li>)}</ul>
          <Link to="/quote" className="lp-link">{c.QUOTES.link} <ArrowRightOutlined /></Link>
        </div>
        <div className="lp-panel">
          <div className="lp-panel-head"><b>{lang === "fr" ? "Montréal → Kinshasa" : "Montreal → Kinshasa"}</b><span>{c.QUOTES.panel}</span></div>
          <ul className="lp-rates">
            {c.RATE_SAMPLE.map((r) => (
              <li key={r.name}>
                <span className="lp-rate-ico">{r.modes.map((m) => <ModeIcon key={m} mode={m} size={18} />)}</span>
                <div><b>{r.name}</b>{r.tag && <em>{r.tag}</em>}<small>{r.transit} · {r.reliability} {c.QUOTES.onTime}</small></div>
                <strong>{r.price}</strong>
              </li>
            ))}
          </ul>
          <p className="lp-panel-note">{c.QUOTES.note}</p>
        </div>
      </section>

      <section className="lp-wrap lp-split is-reversed" id="tracking">
        <div className="lp-split-copy">
          <span className="lp-eyebrow is-dark">{c.TRACKING.eyebrow}</span>
          <h2 className="lp-h2">{c.TRACKING.title}</h2>
          <ul className="lp-checks">{c.TRACKING.points.map((p) => <li key={p}><CheckOutlined />{p}</li>)}</ul>
          <Link to="/quote" className="lp-link">{c.TRACKING.link} <ArrowRightOutlined /></Link>
        </div>
        <div className="lp-panel">
          <div className="lp-panel-head"><b className="mono">KLG-SAMPLE-0001</b><span>{c.TRACKING.panel}</span></div>
          <ol className="lp-track">
            {c.TRACK_SAMPLE.map((t) => (
              <li key={t.title} className={`is-${t.state}`}>
                <div><b>{t.title}</b><span>{t.location}</span></div>
                <time>{t.time}</time>
              </li>
            ))}
          </ol>
          <p className="lp-panel-note">{c.TRACKING.note}</p>
        </div>
      </section>

      <section className="lp-wrap lp-numbers" aria-label={c.FACTS_LABEL}>
        {c.FACTS.map((f) => <div key={f.label}><b>{f.value}</b><span>{f.label}</span></div>)}
      </section>

      <section className="lp-wrap">
        <div className="lp-cta" style={{ backgroundImage: `linear-gradient(90deg, rgba(11,31,77,0.96) 0%, rgba(11,31,77,0.85) 45%, rgba(11,31,77,0.35) 100%), url(${cta})` }}>
          <div>
            <h2>{c.CTA.title}</h2>
            <p>{c.CTA.body}</p>
          </div>
          <Button size="large" onClick={() => navigate("/quote")}>{c.GET_QUOTE} <ArrowRightOutlined /></Button>
        </div>
      </section>
      </main>

      <PublicFooter />
    </div>
  );
}
