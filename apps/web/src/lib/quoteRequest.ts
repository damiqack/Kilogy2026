/**
 * Quote requests sent from the public "Get a quote" page (/quote).
 * Options follow the "Get a Quote" form in Kilogy's website content document (page 8).
 *
 * PROTOTYPE ONLY: requests are kept in this browser (localStorage "kilogy.inquiries", shared with
 * the Contact page) so admins can see them on the Quotes page. The API will store them later.
 */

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
