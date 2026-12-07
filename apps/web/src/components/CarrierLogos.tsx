import { CARRIERS } from "../data/carriers";
import { useLang } from "./Lang";

/**
 * Carrier logo row for the homepage.
 *
 * Official logo files go in src/assets/carriers/, named by carrier id (dhl.svg, fedex.svg, ups.svg,
 * ethiopian.svg, canadapost.svg, maersk.svg, gig.svg; .png or .webp also work). Use each carrier's
 * own brand or media-kit files. Until a file is added, that carrier shows as a text wordmark.
 * DHL, FedEx, UPS and Ethiopian come from Simple Icons (simpleicons.org), coloured in each brand's colour;
 * Canada Post, Maersk and GIG are PNGs supplied by the team.
 */
const FILES = import.meta.glob("../assets/carriers/*.{svg,png,webp}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const logoFor = (id: string) => Object.entries(FILES).find(([path]) => path.split("/").pop()?.split(".")[0] === id)?.[1];

/** Logos that are a symbol without the company name, so the name is shown under them. */
const SYMBOL_ONLY = new Set(["ups", "ethiopian", "canadapost"]);

const COLORS: Record<string, string> = {
  dhl: "#d40511", fedex: "#4d148c", ups: "#5a3a1a", ethiopian: "#0a7b4a", canadapost: "#c8102e", maersk: "#0a6ebd", gig: "#0f766e",
};

export function CarrierLogos() {
  const { t } = useLang();
  return (
    <ul className="klogos">
      {CARRIERS.map((c) => {
        const src = logoFor(c.id);
        return (
          <li key={c.id} title={`${c.name}: ${c.status === "planned" ? t("planned integration", "intégration prévue") : t("integration in testing", "intégration en test")}`}>
            {src ? (
              <span className="klogos-mark">
                <img src={src} alt={c.name} />
                {SYMBOL_ONLY.has(c.id) && <span className="klogos-cap" aria-hidden>{c.name.replace(/ \(.*\)$/, "")}</span>}
              </span>
            ) : (
              <span className="klogos-word" style={{ color: COLORS[c.id] ?? "#0b1f4d" }}>{c.name.replace(/ \(.*\)$/, "")}</span>
            )}
            {c.status === "planned" && <span className="klogos-soon">{t("Planned", "Prévu")}</span>}
          </li>
        );
      })}
    </ul>
  );
}
