import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * English/French for the public website. The choice is remembered in this browser and sets the
 * page's lang attribute. Write copy as t("English", "Français") or keep both in content files.
 */
export type Lang = "en" | "fr";
const KEY = "kilogy.lang";

interface LangValue { lang: Lang; setLang: (l: Lang) => void; t: (en: string, fr: string) => string }
const LangContext = createContext<LangValue>({ lang: "en", setLang: () => {}, t: (en) => en });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try { return localStorage.getItem(KEY) === "fr" ? "fr" : "en"; } catch { return "en"; }
  });
  useEffect(() => { document.documentElement.lang = lang === "fr" ? "fr-CA" : "en"; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  }, []);
  const t = useCallback((en: string, fr: string) => (lang === "fr" ? fr : en), [lang]);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** EN | FR switch for the public header. */
export function LanguageToggle({ onDark = true }: { onDark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`lang-toggle${onDark ? " is-dark" : ""}`} role="group" aria-label={lang === "fr" ? "Langue" : "Language"}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")} lang="en" title="English">EN</button>
      <button type="button" aria-pressed={lang === "fr"} onClick={() => setLang("fr")} lang="fr" title="Français">FR</button>
    </div>
  );
}

/** Country name in the visitor's language (falls back to the English list). */
export function countryName(code: string, lang: Lang, fallback?: string) {
  try {
    return new Intl.DisplayNames([lang === "fr" ? "fr-CA" : "en"], { type: "region" }).of(code) ?? fallback ?? code;
  } catch {
    return fallback ?? code;
  }
}
