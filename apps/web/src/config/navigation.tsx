import {
  AimOutlined, ApiOutlined, BankOutlined, BarChartOutlined, CalendarOutlined, CarOutlined, CodeSandboxOutlined,
  CreditCardOutlined, EnvironmentOutlined, FileSearchOutlined, FileTextOutlined, HomeOutlined,
  KeyOutlined, ReconciliationOutlined, SafetyCertificateOutlined, SettingOutlined, TeamOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { ModuleId } from "../data/access";

export interface NavItem {
  path: string;
  label: string;
  icon: ReactNode;
  /** true = the page is not built yet; it opens the "coming soon" page. */
  comingSoon?: boolean;
  /** Sidebar section the item is listed under. */
  group: NavGroup;
  /** Permission module: the item shows only for staff who can view it. */
  module: ModuleId;
}

export type NavGroup = "Overview" | "Shipping" | "Network" | "Business" | "Administration";
export const NAV_GROUPS: NavGroup[] = ["Overview", "Shipping", "Network", "Business", "Administration"];

/**
 * Sidebar menu, grouped by task. Add a page here and in app/routes.tsx.
 * Items marked comingSoon route to pages/ComingSoon.tsx until they are built.
 */
export const NAV_ITEMS: NavItem[] = [
  { path: "/dashboard", label: "Dashboard", icon: <HomeOutlined />, group: "Overview", module: "dashboard" },
  { path: "/tracking", label: "Tracking", icon: <EnvironmentOutlined />, group: "Overview", module: "tracking" },
  { path: "/shipments", label: "Shipments", icon: <CodeSandboxOutlined />, group: "Shipping", module: "shipments" },
  { path: "/quotes", label: "Quotes", icon: <FileSearchOutlined />, group: "Shipping", module: "quotes" },
  { path: "/bookings", label: "Bookings", icon: <CalendarOutlined />, comingSoon: true, group: "Shipping", module: "bookings" },
  { path: "/documents", label: "Documents", icon: <FileTextOutlined />, group: "Shipping", module: "documents" },
  { path: "/customs", label: "Customs", icon: <SafetyCertificateOutlined />, comingSoon: true, group: "Shipping", module: "customs" },
  { path: "/carriers", label: "Carriers", icon: <CarOutlined />, group: "Network", module: "carriers" },
  { path: "/integrations", label: "Integration Hub", icon: <ApiOutlined />, group: "Network", module: "integrations" },
  { path: "/warehouses", label: "Warehouses", icon: <BankOutlined />, comingSoon: true, group: "Network", module: "warehouses" },
  { path: "/ai-optimization", label: "Route Optimizer", icon: <AimOutlined />, comingSoon: true, group: "Network", module: "carriers" },
  { path: "/payments", label: "Payments", icon: <CreditCardOutlined />, group: "Business", module: "payments" },
  { path: "/analytics", label: "Analytics", icon: <BarChartOutlined />, group: "Business", module: "analytics" },
  { path: "/reports", label: "Reports", icon: <ReconciliationOutlined />, group: "Business", module: "reports" },
  { path: "/staff", label: "Manage staff", icon: <TeamOutlined />, group: "Administration", module: "staff" },
  { path: "/access", label: "Access control", icon: <KeyOutlined />, group: "Administration", module: "access" },
];

/** Pinned to the bottom of the sidebar, below the groups. */
export const SETTINGS_ITEM = { path: "/settings", label: "Settings", icon: <SettingOutlined />, module: "settings" as ModuleId };

export const COMING_SOON = NAV_ITEMS.filter((n) => n.comingSoon);

/** The nav item a URL belongs to, e.g. /shipments/123 → /shipments. */
export function activeNavPath(pathname: string): string {
  const match = [...NAV_ITEMS, SETTINGS_ITEM].filter((n) => pathname.startsWith(n.path)).sort((a, b) => b.path.length - a.path.length)[0];
  return match?.path ?? "";
}
