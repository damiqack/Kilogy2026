/**
 * Quote requests sent from the public "Get a quote" page (/quote).
 * Options follow the "Get a Quote" form in Kilogy's website content document (page 8).
 *
 * Submissions go to the API (POST /v1/inquiries), which stores them for the team. If the API
 * can't be reached, the request is kept in this browser (localStorage "kilogy.inquiries",
 * shared with the Contact page) so the visitor still gets a reference number.
 */
import { apiRequest } from "./http";

export const ROLES = ["Importer", "Exporter", "Manufacturer", "Retailer or e-commerce business", "Freight forwarder or logistics provider", "Individual customer", "Other"];
export const SHIPMENT_TYPES = ["Commercial cargo", "E-commerce shipment", "Personal shipment", "Industrial cargo", "Agricultural products", "Other"];
export const MODES = ["Air freight", "Ocean freight — FCL", "Ocean freight — LCL", "Road freight", "Courier or express", "Multimodal", "Not sure — recommend an option"];
export const SERVICES = ["Port-to-port", "Airport-to-airport", "Door-to-door", "Door-to-port", "Port-to-door", "Warehouse and distribution", "Customs coordination", "Other"];
export const WEIGHT_UNITS = ["kg", "lb", "metric tonnes"];
export const VOLUME_UNITS = ["m³", "ft³"];
export const PACKAGE_TYPES = ["Cartons", "Pallets", "Crates", "Containers", "Other"];
export const CONTAINERS = ["20-foot", "40-foot", "40-foot high cube", "Other", "Not applicable"];
export const PRIORITIES = ["Lowest available cost", "Fastest available delivery", "Balanced cost and speed", "Most reliable option", "Lower environmental impact", "Expert recommendation"];
export const CURRENCIES = ["CAD", "USD", "EUR", "GBP", "NGN", "GHS", "KES", "ZAR", "XAF"];
export const YES_NO_UNSURE = ["Yes", "No", "Not sure"];
export const ASSISTANCE = ["Yes", "No", "Please advise"];

export const ACK = "I have read the KILOGY Privacy Policy and understand that my information will be used to respond to my quotation request and coordinate relevant logistics services.";
export const MARKETING = "I agree to receive KILOGY product updates and marketing communications. I understand that I can unsubscribe at any time.";

export interface QuoteRequest {
  ref: string;
  at: string;
  topic: "quote";
  name: string;
  company?: string;
  email: string;
  phone: string;
  country: string;
  role?: string;
  shipmentType?: string;
  mode?: string;
  service?: string;
  originCountry: string;
  originCity: string;
  destCountry: string;
  destCity: string;
  shipDate?: string;
  deliverBy?: string;
  commodity: string;
  weight: number;
  weightUnit: string;
  volume?: number;
  volumeUnit?: string;
  packages: number;
  packageType?: string;
  container?: string;
  dimensions?: string;
  dangerous?: string;
  temperature?: string;
  handling?: string;
  priority?: string;
  budget?: number;
  currency?: string;
  preferredCarrier?: string;
  assistance?: string;
  message?: string;
  files?: { name: string; size: number }[];
  marketing?: boolean;
}

const KEY = "kilogy.inquiries";

export function newReference(kind: "Q" | "C") {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `KLG-${kind}-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

/** Everything sent from the website (quote requests and contact messages), newest first. */
export function readInquiries(): Record<string, unknown>[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveInquiry(item: Record<string, unknown>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([item, ...readInquiries()].slice(0, 50)));
  } catch {
    /* storage unavailable: the confirmation still shows */
  }
}

export const readQuoteRequests = () => readInquiries().filter((i) => i.topic === "quote") as unknown as QuoteRequest[];

/**
 * Sends an inquiry (quote request or contact message) to the API, which stores it and assigns
 * the reference number. If the API is unreachable, the inquiry is kept in this browser instead
 * so the visitor still gets a confirmation — those only appear to admins using the same browser.
 */
export async function submitInquiry(fields: Record<string, unknown>): Promise<{ ref: string; at: string; stored: "api" | "browser" }> {
  try {
    const r = await apiRequest<{ ref: string; at: string }>("/v1/inquiries", { body: fields });
    return { ...r, stored: "api" };
  } catch {
    const local = { ...fields, ref: newReference(fields.topic === "quote" ? "Q" : "C"), at: new Date().toISOString() };
    saveInquiry(local);
    return { ref: local.ref as string, at: local.at as string, stored: "browser" };
  }
}

/** French labels for the options above. Saved values stay in English so admins see one language. */
const FR: Record<string, string> = {
  "Importer": "Importateur", "Exporter": "Exportateur", "Manufacturer": "Fabricant", "Retailer or e-commerce business": "Détaillant ou commerce électronique",
  "Freight forwarder or logistics provider": "Transitaire ou fournisseur logistique", "Individual customer": "Particulier", "Other": "Autre",
  "Commercial cargo": "Marchandises commerciales", "E-commerce shipment": "Envoi de commerce électronique", "Personal shipment": "Envoi personnel",
  "Industrial cargo": "Marchandises industrielles", "Agricultural products": "Produits agricoles",
  "Air freight": "Fret aérien", "Ocean freight — FCL": "Fret maritime — FCL (conteneur complet)", "Ocean freight — LCL": "Fret maritime — LCL (groupage)",
  "Road freight": "Transport routier", "Courier or express": "Messagerie ou express", "Multimodal": "Multimodal", "Not sure — recommend an option": "Je ne sais pas — recommandez une option",
  "Port-to-port": "Port à port", "Airport-to-airport": "Aéroport à aéroport", "Door-to-door": "Porte-à-porte", "Door-to-port": "Porte à port", "Port-to-door": "Port à porte",
  "Warehouse and distribution": "Entreposage et distribution", "Customs coordination": "Coordination douanière",
  "metric tonnes": "tonnes métriques", "Cartons": "Cartons", "Pallets": "Palettes", "Crates": "Caisses", "Containers": "Conteneurs",
  "20-foot": "20 pieds", "40-foot": "40 pieds", "40-foot high cube": "40 pieds high cube", "Not applicable": "Sans objet",
  "Lowest available cost": "Coût le plus bas", "Fastest available delivery": "Livraison la plus rapide", "Balanced cost and speed": "Équilibre coût et rapidité",
  "Most reliable option": "Option la plus fiable", "Lower environmental impact": "Impact environnemental réduit", "Expert recommendation": "Recommandation d'expert",
  "Yes": "Oui", "No": "Non", "Not sure": "Je ne sais pas", "Please advise": "Veuillez me conseiller",
};

/** Select options in the visitor's language; the value saved is always the English text. */
export const optionsFor = (list: string[], lang: "en" | "fr") => list.map((x) => ({ value: x, label: lang === "fr" ? FR[x] ?? x : x }));

export const ACK_FR = "J'ai lu la Politique de confidentialité de KILOGY et je comprends que mes renseignements serviront à répondre à ma demande de soumission et à coordonner les services logistiques pertinents.";
export const MARKETING_FR = "J'accepte de recevoir des nouvelles et des communications marketing de KILOGY. Je comprends que je peux me désabonner en tout temps.";
