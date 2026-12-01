import { Button } from "antd";
import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FOOTER_BYLINE, FOOTER_LANES, siteCopy } from "../pages/landing/content";
import { KilogyLogo } from "./KilogyLogo";
import { LanguageToggle, useLang } from "./Lang";

/** Scrolls to the top on page change, or to the #section in the URL when there is one. */
export function useScrollOnNavigate() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: "start" }), 50);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
}

/** Top navigation for the public site, with the EN/FR switch next to "Get a quote". */
export function PublicHeader({ overHero = false }: { overHero?: boolean }) {
  const navigate = useNavigate();
  const { lang } = useLang();
  const c = siteCopy(lang);
  const header = (
    <header className="lp-nav lp-wrap">
      <Link to="/" aria-label={c.HOME_LABEL}><KilogyLogo onDark height={38} /></Link>
      <nav aria-label={lang === "fr" ? "Principal" : "Main"}>
        {c.NAV.map((n) => <Link key={n.href} to={n.href}>{n.label}</Link>)}
      </nav>
      <div className="lp-nav-actions">
        <Button type="primary" onClick={() => navigate("/quote")}><span className="lp-cta-long">{c.GET_QUOTE}</span><span className="lp-cta-short" aria-hidden>{lang === "fr" ? "Soumission" : "Quote"}</span></Button>
        <LanguageToggle />
      </div>
    </header>
  );
  return overHero ? header : <div className="pub-bar">{header}</div>;
}

/** Footer for the public site: brand, link columns and legal links. */
export function PublicFooter() {
  const { lang } = useLang();
  const c = siteCopy(lang);
  return (
    <footer className="lp-foot">
      <div className="lp-wrap lp-foot-top">
        <div className="lp-foot-brand">
          <Link to="/" aria-label={c.HOME_LABEL}><KilogyLogo onDark height={34} /></Link>
          <p>{c.TAGLINE}</p>
          <p className="lp-foot-lanes"><span>{c.LANES_LABEL}</span>{FOOTER_LANES}</p>
        </div>
        {c.FOOTER_COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2>{col.title}</h2>
            <ul>
              {col.links.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="lp-wrap">
        <div className="lp-foot-bottom">
          <span>{FOOTER_BYLINE}</span>
          <nav aria-label={lang === "fr" ? "Mentions légales" : "Legal"} className="lp-foot-legal">
            {c.LEGAL_LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
          </nav>
        </div>
      </div>
    </footer>
  );
}
