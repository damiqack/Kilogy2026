/**
 * Modules and actions for staff permissions. Mirrors services/api/src/accounts/permissions.ts;
 * the API decides what each person may do, the app only hides what they can't use.
 */
export type Role = "super_admin" | "admin" | "agent";
export const ROLE_LABEL: Record<Role, string> = { super_admin: "Super admin", admin: "Admin", agent: "Agent" };
export const ROLE_HELP: Record<Role, string> = {
  super_admin: "The whole platform, including analytics, the Integration Hub, staff and access control.",
  admin: "The modules and actions you give admins on the Access page.",
  agent: "Day-to-day work with limited features, set on the Access page.",
};

export const ACTIONS = ["view", "create", "edit", "approve", "delete"] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_LABEL: Record<Action, string> = { view: "View", create: "Create", edit: "Edit", approve: "Approve", delete: "Delete" };

export const MODULES = [
  { id: "dashboard", label: "Dashboard" },
  { id: "shipments", label: "Shipments" },
  { id: "quotes", label: "Quotes" },
  { id: "bookings", label: "Bookings" },
  { id: "tracking", label: "Tracking" },
  { id: "documents", label: "Documents" },
  { id: "customs", label: "Customs" },
  { id: "carriers", label: "Carriers" },
  { id: "warehouses", label: "Warehouses" },
  { id: "payments", label: "Payments" },
  { id: "analytics", label: "Analytics" },
  { id: "reports", label: "Reports" },
  { id: "assistant", label: "Ask Kilogy" },
  { id: "developers", label: "Developers" },
  { id: "settings", label: "Settings" },
  { id: "integrations", label: "Integration Hub", superOnly: true },
  { id: "staff", label: "Manage staff", superOnly: true },
  { id: "access", label: "Access control", superOnly: true },
] as const;
export type ModuleId = (typeof MODULES)[number]["id"];
export type PermissionSet = Partial<Record<ModuleId, Action[]>>;
export const ASSIGNABLE = MODULES.filter((m) => !("superOnly" in m)).map((m) => m.id);
export const moduleLabel = (id: string) => MODULES.find((m) => m.id === id)?.label ?? id;
