import { ArrowRightOutlined, CalendarOutlined, CheckOutlined } from "@ant-design/icons";
import { Button, DatePicker, Input, Select } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import cta from "../../assets/photos/cta-network.webp";
import hero from "../../assets/photos/hero-network.webp";
import { CarrierLogos } from "../../components/CarrierLogos";
import { ModeIcon } from "../../components/ModeIcon";
import { PhotoCarousel } from "../../components/PhotoCarousel";
import { PublicFooter, PublicHeader, useScrollOnNavigate } from "../../components/PublicChrome";
import { CARGO_TYPES, DESTINATIONS, FACTS, HERO, NETWORK, ORIGINS, QUOTE_POINTS, RATE_SAMPLE, SLIDES, STEPS, TRACK_POINTS, TRACK_SAMPLE } from "./content";
import "./landing.css";
import { STEP_ART } from "./StepArt";

/**
 * Public landing page at "/" for customers. Every call to action goes to the public quote page
 * (/quote); nothing here links into the admin app or shows its data.
 */
export function LandingPage() {
  const navigate = useNavigate();
  useScrollOnNavigate();
  const [from, setFrom] = useState(ORIGINS[0].value);
  const [to, setTo] = useState(DESTINATIONS[0].value);
  const [cargo, setCargo] = useState(CARGO_TYPES[0]);
  const [weight, setWeight] = useState("500 kg");
  const [when, setWhen] = useState(dayjs().add(3, "day"));
  const findOptions = () => {
    const q = new URLSearchParams({ from, to, cargo, weight, date: when.format("YYYY-MM-DD") });
    navigate(`/quote?${q}`);
  };

  return (
    <div className="lp">
      <section className="lp-hero">
        <div className="lp-hero-photo" style={{ backgroundImage: `url(${hero})` }} aria-hidden />

        <PublicHeader overHero />

        <div className="lp-wrap lp-hero-copy">
          <span className="lp-eyebrow">{HERO.eyebrow}</span>
          <h1>{HERO.title}</h1>
          <p>{HERO.body}</p>
          <div className="lp-hero-ctas">
            <Button type="primary" size="large" onClick={() => navigate("/quote")}>Get a quote <ArrowRightOutlined /></Button>
          </div>
        </div>
      </section>

      <div className="lp-wrap">
        <form className="lp-quote" aria-label="Quick quote" onSubmit={(e) => { e.preventDefault(); findOptions(); }}>
          <label><span>From</span><Select aria-label="From" value={from} onChange={setFrom} options={ORIGINS} variant="borderless" /></label>
          <label><span>To</span><Select aria-label="To" value={to} onChange={setTo} options={DESTINATIONS} variant="borderless" /></label>
          <label><span>Cargo</span><Select aria-label="Cargo type" value={cargo} onChange={setCargo} options={CARGO_TYPES.map((c) => ({ value: c, label: c }))} variant="borderless" /></label>
          <label><span>Weight</span><Input aria-label="Weight" value={weight} onChange={(e) => setWeight(e.target.value)} variant="borderless" /></label>
          <label><span>Ship date</span><DatePicker aria-label="Ship date" value={when} onChange={(d) => d && setWhen(d)} format="MMM D" variant="borderless" allowClear={false} suffixIcon={<CalendarOutlined />} /></label>
          <Button type="primary" htmlType="submit" size="large">Continue to quote</Button>
        </form>
      </div>

      <section className="lp-wrap lp-logos" aria-label={NETWORK.title}>
        <div className="lp-logos-head"><b>{NETWORK.title}</b><span>{NETWORK.note} <Link to="/legal#integrations">Integration notice</Link></span></div>
        <CarrierLogos />
      </section>

      <section className="lp-wrap lp-section" id="how">
        <h2 className="lp-h2">From quote to doorstep in three steps</h2>
        <ol className="lp-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>{(() => { const Art = STEP_ART[i]; return <div className="lp-step-art"><Art /></div>; })()}<span className="lp-step-n">{String(i + 1).padStart(2, "0")}</span><h3>{s.title}</h3><p>{s.body}</p></li>
          ))}
        </ol>
      </section>

      <section className="lp-wrap lp-section" id="network">
        <div className="lp-section-head">
          <div>
            <span className="lp-eyebrow is-dark">Network</span>
            <h2 className="lp-h2">Every leg of the journey, in one place</h2>
          </div>
          <p>From the port to the warehouse to the front door, Kilogy keeps each handoff on the same shipment record.</p>
        </div>
        <PhotoCarousel label="Kilogy across the supply chain" slides={SLIDES} />
      </section>

      <section className="lp-wrap lp-split" id="quotes">
        <div className="lp-split-copy">
          <span className="lp-eyebrow is-dark">Quotes</span>
          <h2 className="lp-h2">See every option before you commit.</h2>
          <ul className="lp-checks">{QUOTE_POINTS.map((p) => <li key={p}><CheckOutlined />{p}</li>)}</ul>
          <Link to="/quote" className="lp-link">Request a quote <ArrowRightOutlined /></Link>
        </div>
        <div className="lp-panel">
          <div className="lp-panel-head"><b>Montreal → Kinshasa</b><span>500 kg · general cargo</span></div>
          <ul className="lp-rates">
            {RATE_SAMPLE.map((r) => (
              <li key={r.name}>
                <span className="lp-rate-ico">{r.modes.map((m) => <ModeIcon key={m} mode={m} size={18} />)}</span>
                <div><b>{r.name}</b>{r.tag && <em>{r.tag}</em>}<small>{r.transit} · {r.reliability} on time</small></div>
                <strong>{r.price}</strong>
              </li>
            ))}
          </ul>
          <p className="lp-panel-note">Sample prices for illustration.</p>
        </div>
      </section>

      <section className="lp-wrap lp-split is-reversed" id="tracking">
        <div className="lp-split-copy">
          <span className="lp-eyebrow is-dark">Tracking</span>
          <h2 className="lp-h2">Know where every box is, and what could slow it down.</h2>
          <ul className="lp-checks">{TRACK_POINTS.map((p) => <li key={p}><CheckOutlined />{p}</li>)}</ul>
          <Link to="/quote" className="lp-link">Start with a quote <ArrowRightOutlined /></Link>
        </div>
        <div className="lp-panel">
          <div className="lp-panel-head"><b className="mono">KLG-SAMPLE-0001</b><span>Montreal → Lagos · air</span></div>
          <ol className="lp-track">
            {TRACK_SAMPLE.map((t) => (
              <li key={t.title} className={`is-${t.state}`}>
                <div><b>{t.title}</b><span>{t.location}</span></div>
                <time>{t.time}</time>
              </li>
            ))}
          </ol>
          <p className="lp-panel-note">Sample shipment for illustration.</p>
        </div>
      </section>

      <section className="lp-wrap lp-numbers" aria-label="Kilogy at a glance">
        {FACTS.map((f) => <div key={f.label}><b>{f.value}</b><span>{f.label}</span></div>)}
      </section>

      <section className="lp-wrap">
        <div className="lp-cta" style={{ backgroundImage: `linear-gradient(90deg, rgba(11,31,77,0.96) 0%, rgba(11,31,77,0.85) 45%, rgba(11,31,77,0.35) 100%), url(${cta})` }}>
          <div>
            <h2>Moving goods between Canada and Africa?</h2>
            <p>Tell us about your shipment and we will come back with the options for your lane.</p>
          </div>
          <Button size="large" onClick={() => navigate("/quote")}>Get a quote <ArrowRightOutlined /></Button>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
