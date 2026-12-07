import inventory from "../../assets/photos/slide-inventory.webp";
import lastMile from "../../assets/photos/slide-last-mile.webp";
import multimodal from "../../assets/photos/slide-multimodal.webp";
import ocean from "../../assets/photos/slide-ocean.webp";
import port from "../../assets/photos/slide-port.webp";
import warehouse from "../../assets/photos/slide-warehouse.webp";
import type { Lang } from "../../components/Lang";
import type { Slide } from "../../components/PhotoCarousel";

/**
 * Public website copy in English and French. Edit text here; layout lives in Landing.tsx and
 * PublicChrome.tsx. Keep claims to what the prototype does today; add coverage or partner figures
 * only once Kilogy confirms them. French wording should be reviewed by a native speaker before launch.
 */

type T = { en: string; fr: string };
const pick = (lang: Lang) => (x: T) => x[lang];

/** Bottom-left line of the site footer, in place of a copyright notice. */
export const FOOTER_BYLINE = "Kilogy empowered by Kimuntu Power Inc.";
export const FOOTER_LANES = "Montreal · Toronto · Vancouver → Lagos · Accra · Kinshasa · Nairobi";

/** Contact emails from the 11/9 meeting. */
export const EMAILS = { kilogy: "contact@kilogy.co", kimuntu: "contact@kimuntupower.com" };

const ORIGINS_T: { value: string; label: T }[] = [
  { value: "CA:Montreal", label: { en: "Montreal, Canada", fr: "Montréal, Canada" } },
  { value: "CA:Toronto", label: { en: "Toronto, Canada", fr: "Toronto, Canada" } },
  { value: "CA:Vancouver", label: { en: "Vancouver, Canada", fr: "Vancouver, Canada" } },
  { value: "CA:Calgary", label: { en: "Calgary, Canada", fr: "Calgary, Canada" } },
  { value: "CA:Ottawa", label: { en: "Ottawa, Canada", fr: "Ottawa, Canada" } },
];
const DESTINATIONS_T: { value: string; label: T }[] = [
  { value: "CD:Kinshasa", label: { en: "Kinshasa, DRC", fr: "Kinshasa, RDC" } },
  { value: "NG:Lagos", label: { en: "Lagos, Nigeria", fr: "Lagos, Nigéria" } },
  { value: "GH:Accra", label: { en: "Accra, Ghana", fr: "Accra, Ghana" } },
  { value: "KE:Nairobi", label: { en: "Nairobi, Kenya", fr: "Nairobi, Kenya" } },
  { value: "SN:Dakar", label: { en: "Dakar, Senegal", fr: "Dakar, Sénégal" } },
  { value: "ZA:Johannesburg", label: { en: "Johannesburg, South Africa", fr: "Johannesburg, Afrique du Sud" } },
];
/** Cargo types: the value (English) is what gets saved with a quote request. */
const CARGO_T: T[] = [
  { en: "General cargo", fr: "Marchandises générales" }, { en: "Electronics", fr: "Électronique" }, { en: "Documents", fr: "Documents" },
  { en: "Apparel", fr: "Vêtements" }, { en: "Auto parts", fr: "Pièces automobiles" }, { en: "Medical supplies", fr: "Fournitures médicales" },
];

/** Everything the public pages need, in one language. */
export function siteCopy(lang: Lang) {
  const l = pick(lang);
  return {
    NAV: [
      { label: l({ en: "How it works", fr: "Fonctionnement" }), href: "/#how" },
      { label: l({ en: "Tracking", fr: "Suivi" }), href: "/#tracking" },
      { label: l({ en: "About us", fr: "À propos" }), href: "/about" },
      { label: l({ en: "Contact us", fr: "Nous joindre" }), href: "/contact" },
    ],
    GET_QUOTE: l({ en: "Get a quote", fr: "Obtenir une soumission" }),
    TAGLINE: l({ en: "One platform. Every carrier. Every shipment.", fr: "Une plateforme. Tous les transporteurs. Chaque envoi." }),
    LANES_LABEL: l({ en: "Lanes we focus on", fr: "Nos principaux corridors" }),
    HOME_LABEL: l({ en: "Kilogy home page", fr: "Page d'accueil de Kilogy" }),
    HERO: {
      eyebrow: l({ en: "Logistics operating system", fr: "Système d'exploitation logistique" }),
      title: l({ en: "Ship across borders without juggling carriers.", fr: "Expédiez à l'international sans jongler entre les transporteurs." }),
      body: l({ en: "Kilogy compares air, ocean and road options in one quote, books the one you pick, and keeps you posted until it lands.",
        fr: "Kilogy compare les options aérienne, maritime et routière dans une seule soumission, réserve celle que vous choisissez et vous tient informé jusqu'à la livraison." }),
    },
    ORIGINS: ORIGINS_T.map((o) => ({ value: o.value, label: l(o.label) })),
    DESTINATIONS: DESTINATIONS_T.map((o) => ({ value: o.value, label: l(o.label) })),
    CARGO_TYPES: CARGO_T.map((c) => ({ value: c.en, label: l(c) })),
    QUICK: {
      label: l({ en: "Quick quote", fr: "Soumission rapide" }),
      from: l({ en: "From", fr: "De" }), to: l({ en: "To", fr: "À" }), cargo: l({ en: "Cargo", fr: "Marchandise" }),
      weight: l({ en: "Weight", fr: "Poids" }), date: l({ en: "Ship date", fr: "Date d'envoi" }),
      compare: l({ en: "Compare options", fr: "Comparer les options" }),
      compareHint: l({ en: "Opens the carrier comparison in a new tab", fr: "Ouvre la comparaison des transporteurs dans un nouvel onglet" }),
    },
    NETWORK: {
      title: l({ en: "Carriers in the Kilogy network", fr: "Transporteurs du réseau Kilogy" }),
      note: l({ en: "Integrations in testing and planned. A carrier shown here is not an endorsement or partnership.",
        fr: "Intégrations en test et prévues. La présence d'un transporteur ne constitue ni une recommandation ni un partenariat." }),
      notice: l({ en: "Integration notice", fr: "Avis sur les intégrations" }),
      planned: l({ en: "Planned", fr: "Prévu" }),
    },
    STEPS_TITLE: l({ en: "From quote to doorstep in three steps", fr: "De la soumission à la livraison en trois étapes" }),
    STEPS: [
      { title: l({ en: "Quote", fr: "Soumission" }), body: l({ en: "Enter a lane and a package once. Kilogy asks every connected carrier and ranks the answers by price, speed and reliability.", fr: "Indiquez une seule fois le trajet et le colis. Kilogy interroge chaque transporteur connecté et classe les réponses selon le prix, la rapidité et la fiabilité." }) },
      { title: l({ en: "Book", fr: "Réservation" }), body: l({ en: "Pick an option and book it in one step. Labels, documents and payment stay attached to the shipment.", fr: "Choisissez une option et réservez-la en une étape. Étiquettes, documents et paiement restent liés à l'envoi." }) },
      { title: l({ en: "Track", fr: "Suivi" }), body: l({ en: "Follow every leg on one timeline, with delay risk flagged before it turns into a missed delivery.", fr: "Suivez chaque étape sur une seule chronologie, avec les risques de retard signalés avant qu'ils ne compromettent la livraison." }) },
    ],
    NETWORK_SECTION: {
      eyebrow: l({ en: "Network", fr: "Réseau" }),
      title: l({ en: "Every leg of the journey, in one place", fr: "Chaque étape du trajet, au même endroit" }),
      body: l({ en: "From the port to the warehouse to the front door, Kilogy keeps each handoff on the same shipment record.", fr: "Du port à l'entrepôt jusqu'à la porte, Kilogy conserve chaque transfert dans le même dossier d'envoi." }),
      carousel: l({ en: "Kilogy across the supply chain", fr: "Kilogy tout au long de la chaîne d'approvisionnement" }),
    },
    QUOTES: {
      eyebrow: l({ en: "Quotes", fr: "Soumissions" }),
      title: l({ en: "See every option before you commit.", fr: "Voyez toutes les options avant de vous engager." }),
      points: [
        l({ en: "Air, ocean and road options side by side", fr: "Options aérienne, maritime et routière côte à côte" }),
        l({ en: "Each option shows price, transit time and on-time record", fr: "Chaque option indique le prix, le délai de transit et la ponctualité" }),
        l({ en: "The AI engine explains why it ranked an option first", fr: "Le moteur d'IA explique pourquoi il classe une option en premier" }),
      ],
      link: l({ en: "Request a quote", fr: "Demander une soumission" }),
      panel: l({ en: "500 kg · general cargo", fr: "500 kg · marchandises générales" }),
      note: l({ en: "Sample prices for illustration.", fr: "Prix donnés à titre d'exemple." }),
      onTime: l({ en: "on time", fr: "à l'heure" }),
    },
    RATE_SAMPLE: [
      { name: l({ en: "Express air", fr: "Aérien express" }), modes: ["air"] as ("air" | "ocean")[], transit: l({ en: "5–7 days", fr: "5 à 7 jours" }), price: "$1,245", reliability: "92%", tag: l({ en: "Fastest", fr: "Le plus rapide" }) },
      { name: l({ en: "Air + ocean", fr: "Aérien + maritime" }), modes: ["air", "ocean"] as ("air" | "ocean")[], transit: l({ en: "12–15 days", fr: "12 à 15 jours" }), price: "$950", reliability: "94%", tag: l({ en: "Best value", fr: "Meilleur rapport" }) },
      { name: l({ en: "Ocean LCL", fr: "Maritime LCL" }), modes: ["ocean"] as ("air" | "ocean")[], transit: l({ en: "22–28 days", fr: "22 à 28 jours" }), price: "$685", reliability: "95%", tag: l({ en: "Cheapest", fr: "Le moins cher" }) },
    ],
    TRACKING: {
      eyebrow: l({ en: "Tracking", fr: "Suivi" }),
      title: l({ en: "Know where every box is, and what could slow it down.", fr: "Sachez où se trouve chaque colis, et ce qui pourrait le retarder." }),
      points: [
        l({ en: "One timeline across every carrier on the route", fr: "Une seule chronologie pour tous les transporteurs du trajet" }),
        l({ en: "Delay risk from weather, customs and carrier history", fr: "Risque de retard selon la météo, les douanes et l'historique du transporteur" }),
        l({ en: "Alerts when a shipment needs a decision", fr: "Alertes lorsqu'un envoi demande une décision" }),
      ],
      link: l({ en: "Start with a quote", fr: "Commencer par une soumission" }),
      panel: l({ en: "Montreal → Lagos · air", fr: "Montréal → Lagos · aérien" }),
      note: l({ en: "Sample shipment for illustration.", fr: "Envoi donné à titre d'exemple." }),
    },
    TRACK_SAMPLE: [
      { title: l({ en: "Shipment booked", fr: "Envoi réservé" }), location: l({ en: "Montreal, Canada", fr: "Montréal, Canada" }), time: l({ en: "Mar 3, 09:12", fr: "3 mars, 09 h 12" }), state: "done" },
      { title: l({ en: "Picked up", fr: "Ramassé" }), location: l({ en: "Montreal, Canada", fr: "Montréal, Canada" }), time: l({ en: "Mar 3, 15:40", fr: "3 mars, 15 h 40" }), state: "done" },
      { title: l({ en: "Departed", fr: "Parti" }), location: "Montréal-Trudeau (YUL)", time: l({ en: "Mar 4, 21:05", fr: "4 mars, 21 h 05" }), state: "done" },
      { title: l({ en: "In transit via hub", fr: "En transit par la plaque tournante" }), location: "Addis Ababa Bole (ADD)", time: l({ en: "Mar 5, 18:30", fr: "5 mars, 18 h 30" }), state: "current" },
      { title: l({ en: "Out for delivery", fr: "En cours de livraison" }), location: l({ en: "Lagos, Nigeria", fr: "Lagos, Nigéria" }), time: l({ en: "Est. Mar 7", fr: "Prévu le 7 mars" }), state: "upcoming" },
    ] as { title: string; location: string; time: string; state: "done" | "current" | "upcoming" }[],
    FACTS_LABEL: l({ en: "Kilogy at a glance", fr: "Kilogy en bref" }),
    FACTS: [
      { value: "3", label: l({ en: "transport modes compared in one quote", fr: "modes de transport comparés dans une soumission" }) },
      { value: "15", label: l({ en: "carriers and platforms in our integration plan", fr: "transporteurs et plateformes dans notre plan d'intégration" }) },
      { value: "5 → 6", label: l({ en: "Canadian origins to African destinations", fr: "origines canadiennes vers des destinations africaines" }) },
      { value: "1", label: l({ en: "shipment record from quote to delivery", fr: "dossier d'envoi, de la soumission à la livraison" }) },
    ],
    CTA: {
      title: l({ en: "Moving goods between Canada and Africa?", fr: "Vous expédiez entre le Canada et l'Afrique?" }),
      body: l({ en: "Tell us about your shipment and we will come back with the options for your lane.", fr: "Parlez-nous de votre envoi et nous reviendrons vers vous avec les options pour votre trajet." }),
    },
    SLIDES: [
      { src: multimodal, title: l({ en: "Air, ocean and road in one quote", fr: "Aérien, maritime et routier dans une soumission" }), body: l({ en: "Kilogy compares every mode for your lane and ranks the options by price, speed and CO₂.", fr: "Kilogy compare tous les modes pour votre trajet et classe les options selon le prix, la rapidité et le CO₂." }),
        alt: l({ en: "Container ship, truck and cargo plane at a port at night", fr: "Porte-conteneurs, camion et avion-cargo dans un port, la nuit" }) },
      { src: ocean, title: l({ en: "Ocean freight", fr: "Fret maritime" }), body: l({ en: "The lower-cost, lower-emission choice for shipments that can wait a few weeks.", fr: "Le choix le moins coûteux et le moins émetteur pour les envois qui peuvent attendre quelques semaines." }),
        alt: l({ en: "Loaded container ship at sea with a plane overhead", fr: "Porte-conteneurs chargé en mer, avec un avion au-dessus" }) },
      { src: port, title: l({ en: "Port handoffs", fr: "Transferts au port" }), body: l({ en: "Follow containers through the port and see customs holds before they cause a delay.", fr: "Suivez les conteneurs au port et repérez les retenues douanières avant qu'elles ne causent un retard." }),
        alt: l({ en: "Stacked shipping containers under port cranes", fr: "Conteneurs empilés sous des grues portuaires" }) },
      { src: warehouse, title: l({ en: "Warehousing", fr: "Entreposage" }), body: l({ en: "Pickup, storage and dispatch on the same shipment record.", fr: "Ramassage, entreposage et expédition dans le même dossier d'envoi." }), tag: l({ en: "Coming soon", fr: "Bientôt" }),
        alt: l({ en: "Two workers walking down a warehouse aisle carrying a box", fr: "Deux employés marchant dans une allée d'entrepôt avec une boîte" }) },
      { src: inventory, title: l({ en: "Consolidation", fr: "Groupage" }), body: l({ en: "Group cartons into fewer, fuller shipments to cut cost per kilogram.", fr: "Regroupez les cartons en envois moins nombreux et plus pleins pour réduire le coût au kilogramme." }), tag: l({ en: "Coming soon", fr: "Bientôt" }),
        alt: l({ en: "Pallets of cardboard cartons stacked in a warehouse", fr: "Palettes de cartons empilées dans un entrepôt" }) },
      { src: lastMile, title: l({ en: "Last-mile delivery", fr: "Livraison du dernier kilomètre" }), body: l({ en: "Hand off to local partners and confirm delivery at the door.", fr: "Confiez l'envoi à des partenaires locaux et confirmez la livraison à la porte." }),
        alt: l({ en: "Courier carrying two boxes to a delivery van", fr: "Livreur portant deux boîtes vers une camionnette" }) },
    ] as Slide[],
    /** Footer link columns. The public site only links to public pages, never into the staff app. */
    FOOTER_COLUMNS: [
      { title: l({ en: "Product", fr: "Produit" }), links: [
        { label: l({ en: "Get a quote", fr: "Obtenir une soumission" }), to: "/quote" },
        { label: l({ en: "Compare carriers", fr: "Comparer les transporteurs" }), to: "/compare" },
        { label: l({ en: "How it works", fr: "Fonctionnement" }), to: "/#how" },
      ] },
      { title: l({ en: "Learn", fr: "En savoir plus" }), links: [
        { label: l({ en: "Network", fr: "Réseau" }), to: "/#network" },
        { label: l({ en: "Tracking", fr: "Suivi" }), to: "/#tracking" },
        { label: l({ en: "Integration notice", fr: "Avis sur les intégrations" }), to: "/legal#integrations" },
      ] },
      { title: l({ en: "Company", fr: "Entreprise" }), links: [
        { label: l({ en: "About us", fr: "À propos" }), to: "/about" },
        { label: l({ en: "Contact us", fr: "Nous joindre" }), to: "/contact" },
        { label: l({ en: "Legal", fr: "Mentions légales" }), to: "/legal" },
      ] },
    ],
    LEGAL_LINKS: [
      { label: l({ en: "Privacy", fr: "Confidentialité" }), to: "/legal#privacy" },
      { label: l({ en: "Terms", fr: "Conditions" }), to: "/legal#terms" },
      { label: l({ en: "Cookies", fr: "Témoins" }), to: "/legal#cookies" },
    ],
  };
}

/** English copy, for code that doesn't render in the visitor's language. */
export const ORIGINS = siteCopy("en").ORIGINS;
export const DESTINATIONS = siteCopy("en").DESTINATIONS;
