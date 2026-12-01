/**
 * Who can do what in the admin app.
 *
 * - Super admin: the whole platform, including staff, access control and the Integration Hub.
 * - Admin and agent: only the modules and actions they are given. Each role has defaults that a
 *   super admin can change on the Access page, and any one person can be given their own set.
 */

export const ROLES = ["super_admin", "admin", "agent"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = { super_admin: "Super admin", admin: "Admin", agent: "Agent" };

export const ACTIONS = ["view", "create", "edit", "approve", "delete"] as const;
export type Action = (typeof ACTIONS)[number];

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
  // Super admin only: never given to admins or agents.
  { id: "integrations", label: "Integration Hub", superOnly: true },
  { id: "staff", label: "Manage staff", superOnly: true },
  { id: "access", label: "Access control", superOnly: true },
] as const;
export type ModuleId = (typeof MODULES)[number]["id"];

export type PermissionSet = Partial<Record<ModuleId, Action[]>>;

const SUPER_ONLY = new Set<string>(MODULES.filter((m) => "superOnly" in m && m.superOnly).map((m) => m.id));
export const isSuperOnly = (m: string) => SUPER_ONLY.has(m);
export const ASSIGNABLE_MODULES = MODULES.filter((m) => !SUPER_ONLY.has(m.id)).map((m) => m.id);

const ALL: Action[] = [...ACTIONS];
const VCEA: Action[] = ["view", "create", "edit", "approve"];

/** Starting permissions for each role; super admins can change them on the Access page. */
export const DEFAULT_ROLE_PERMISSIONS: Record<Exclude<Role, "super_admin">, PermissionSet> = {
  admin: {
    dashboard: ["view"], shipments: ALL, quotes: ALL, bookings: VCEA, tracking: ["view", "edit"], documents: ALL,
    customs: VCEA, carriers: ["view", "edit"], warehouses: VCEA, payments: ["view", "approve"], reports: ["view", "create"],
    assistant: ["view"], developers: ["view"], settings: ["view"],
  },
  agent: {
    dashboard: ["view"], shipments: ["view", "create", "edit"], quotes: ["view", "create"], bookings: ["view", "create"],
    tracking: ["view"], documents: ["view", "create"], customs: ["view"], carriers: ["view"], assistant: ["view"], settings: ["view"],
  },
};

/** Keep only known modules and actions, never super-admin-only modules, in a fixed order. */
export function cleanPermissions(p: PermissionSet): PermissionSet {
  const out: PermissionSet = {};
  for (const id of ASSIGNABLE_MODULES) {
    const acts = (p[id] ?? []).filter((a): a is Action => (ACTIONS as readonly string[]).includes(a));
    // Any other action implies being able to see the module.
    const set = new Set(acts.length ? ["view", ...acts] : []);
    if (set.size) out[id] = ACTIONS.filter((a) => set.has(a));
  }
  return out;
}

export function effectivePermissions(role: Role, custom: PermissionSet | null | undefined, roleDefaults: Record<"admin" | "agent", PermissionSet>): PermissionSet {
  if (role === "super_admin") return Object.fromEntries(MODULES.map((m) => [m.id, [...ACTIONS]])) as PermissionSet;
  return cleanPermissions(custom ?? roleDefaults[role]);
}

export const can = (perms: PermissionSet, module: ModuleId, action: Action = "view") => !!perms[module]?.includes(action);
