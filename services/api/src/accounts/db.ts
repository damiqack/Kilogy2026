import bcrypt from "bcryptjs";
import { randomBytes, randomInt } from "crypto";
import fs from "fs";
import path from "path";
import { newId } from "../lib/ids";
import { cleanPermissions, DEFAULT_ROLE_PERMISSIONS, effectivePermissions, ROLE_LABEL, type PermissionSet, type Role } from "./permissions";

export type StaffStatus = "invited" | "active" | "suspended";
export type NotificationKey = "exceptions" | "delayRisk" | "integrationErrors" | "weeklySummary";

export interface UserRecord {
  id: string;
  username: string;
  name: string;
  email: string;
  businessAddress: string;
  passwordHash: string;
  role: Role;
  department: string;
  title: string;
  phone: string;
  timeZone: string;
  language: "en" | "fr";
  twoFactor: boolean;
  notifications: Record<NotificationKey, boolean>;
  status: StaffStatus;
  mustChangePassword: boolean;
  /** null = use the role's permissions. Ignored for super admins. */
  permissions: PermissionSet | null;
  tokenVersion: number;
  failedLogins: number;
  lockedUntil: string | null;
  createdAt: string;
  createdBy: string | null;
  lastSignInAt: string | null;
  signIns: { at: string; device: string }[];
}

export interface CompanyProfile {
  legalName: string;
  platformName: string;
  email: string;
  phone: string;
  website: string;
  address: { line1: string; line2: string; city: string; region: string; postalCode: string; country: string };
}

interface DbShape {
  version: 1;
  users: UserRecord[];
  roleDefaults: Record<"admin" | "agent", PermissionSet>;
  company: CompanyProfile;
}

/** What the API returns about a staff member: never the password hash or lockout counters. */
export type PublicUser = Omit<UserRecord, "passwordHash" | "tokenVersion" | "failedLogins" | "lockedUntil" | "permissions"> & {
  roleLabel: string;
  permissions: PermissionSet;
  customPermissions: boolean;
};

export const DEMO_PASSWORD = "kilogy-demo";
const NOTIFY_DEFAULTS: Record<NotificationKey, boolean> = { exceptions: true, delayRisk: true, integrationErrors: true, weeklySummary: true };

/** A temporary password: 12 characters, easy to read aloud, always with letters and digits. */
export function tempPassword(): string {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = letters + digits;
  const chars = [letters[randomInt(letters.length)], digits[randomInt(digits.length)]];
  while (chars.length < 12) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export const hashPassword = (pw: string) => bcrypt.hashSync(pw, 10);
export const checkPassword = (pw: string, hash: string) => bcrypt.compareSync(pw, hash);

/** A new password must be at least 10 characters with a letter and a number. */
export function passwordProblem(pw: string): string | null {
  if (pw.length < 10) return "Use at least 10 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use at least one letter and one number.";
  return null;
}

function seed(): DbShape {
  const now = new Date().toISOString();
  const base = (u: Partial<UserRecord> & Pick<UserRecord, "username" | "name" | "email" | "role" | "title" | "department">): UserRecord => ({
    id: newId("usr"), businessAddress: "", passwordHash: hashPassword(DEMO_PASSWORD), phone: "", timeZone: "America/Toronto", language: "en",
    twoFactor: false, notifications: { ...NOTIFY_DEFAULTS }, status: "active", mustChangePassword: false, permissions: null, tokenVersion: 0,
    failedLogins: 0, lockedUntil: null, createdAt: now, createdBy: null, lastSignInAt: null, signIns: [], ...u,
  });
  // On a live server, start with a single super admin and a random temporary password (printed
  // once to the API log) instead of the shared test accounts.
  const live = process.env.NODE_ENV === "production" && !process.env.VITEST;
  const firstPassword = live ? tempPassword() : DEMO_PASSWORD;
  if (live) console.log(`First start: sign in as "superadmin" with the temporary password ${firstPassword} and choose your own.`);
  const users = live
    ? [base({ username: "superadmin", name: "Super admin", email: "superadmin@kilogy.co", role: "super_admin", title: "Platform owner", department: "Executive", passwordHash: hashPassword(firstPassword), mustChangePassword: true })]
    : [
      base({ username: "superadmin", name: "Yannick Nkayilu", email: "superadmin@kilogy.test", role: "super_admin", title: "Founder and platform owner", department: "Executive" }),
      base({ username: "admin", name: "Grace Mbuyi", email: "admin@kilogy.test", role: "admin", title: "Operations manager", department: "Operations" }),
      base({ username: "agent", name: "Daniel Osei", email: "agent@kilogy.test", role: "agent", title: "Logistics agent", department: "Customer service" }),
    ];
  return {
    version: 1,
    users,
    roleDefaults: JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS)),
    company: {
      legalName: "Kimuntu Power Inc.", platformName: "KILOGY", email: "contact@kimuntu.co", phone: "", website: "https://www.kilogy.co",
      address: { line1: "", line2: "", city: "", region: "", postalCode: "", country: "CA" },
    },
  };
}

/**
 * Staff accounts, role permissions and the company profile, saved to one JSON file so they survive
 * restarts (pass no file for an in-memory store, as the tests do). Stands in for the users tables
 * planned for PostgreSQL.
 */
export class AccountsDb {
  private data: DbShape;

  constructor(private file?: string) {
    this.data = file && fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as DbShape) : seed();
    if (file && !fs.existsSync(file)) this.save();
  }

  private save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${randomBytes(4).toString("hex")}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }

  users() {
    return this.data.users;
  }

  get(id: string) {
    return this.data.users.find((u) => u.id === id);
  }

  findByLogin(identifier: string) {
    const v = identifier.trim().toLowerCase();
    return this.data.users.find((u) => u.username.toLowerCase() === v || u.email.toLowerCase() === v);
  }

  taken(field: "username" | "email", value: string, exceptId?: string) {
    const v = value.trim().toLowerCase();
    return this.data.users.some((u) => u.id !== exceptId && u[field].toLowerCase() === v);
  }

  create(u: Omit<UserRecord, "id" | "createdAt" | "tokenVersion" | "failedLogins" | "lockedUntil" | "lastSignInAt" | "signIns" | "notifications" | "twoFactor" | "timeZone" | "language"> & Partial<UserRecord>) {
    const rec: UserRecord = {
      id: newId("usr"), createdAt: new Date().toISOString(), tokenVersion: 0, failedLogins: 0, lockedUntil: null, lastSignInAt: null, signIns: [],
      notifications: { ...NOTIFY_DEFAULTS }, twoFactor: false, timeZone: "America/Toronto", language: "en", ...u,
    };
    this.data.users.push(rec);
    this.save();
    return rec;
  }

  update(id: string, patch: Partial<UserRecord>) {
    const u = this.get(id);
    if (!u) return undefined;
    Object.assign(u, patch, { id: u.id });
    this.save();
    return u;
  }

  remove(id: string) {
    this.data.users = this.data.users.filter((u) => u.id !== id);
    this.save();
  }

  roleDefaults() {
    return this.data.roleDefaults;
  }

  setRoleDefaults(role: "admin" | "agent", p: PermissionSet) {
    this.data.roleDefaults[role] = cleanPermissions(p);
    this.save();
    return this.data.roleDefaults[role];
  }

  company() {
    return this.data.company;
  }

  setCompany(c: CompanyProfile) {
    this.data.company = c;
    this.save();
    return c;
  }

  permissionsOf(u: UserRecord) {
    return effectivePermissions(u.role, u.permissions, this.data.roleDefaults);
  }

  toPublic(u: UserRecord): PublicUser {
    const { passwordHash: _h, tokenVersion: _t, failedLogins: _f, lockedUntil: _l, permissions, ...rest } = u;
    return { ...rest, roleLabel: ROLE_LABEL[u.role], permissions: this.permissionsOf(u), customPermissions: u.role !== "super_admin" && permissions !== null };
  }
}
