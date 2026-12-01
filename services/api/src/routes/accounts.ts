import { Router } from "express";
import { z } from "zod";
import { authenticate, currentUser, deviceName, requirePermission, requireSuper, signToken } from "../accounts/auth";
import { checkPassword, hashPassword, passwordProblem, tempPassword, type AccountsDb, type UserRecord } from "../accounts/db";
import { ACTIONS, ASSIGNABLE_MODULES, MODULES, ROLE_LABEL, type PermissionSet } from "../accounts/permissions";
import { ApiError, notFound } from "../lib/errors";

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

const username = z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/, "Usernames are 3–32 characters: letters, numbers, dots, dashes or underscores.");
const email = z.string().trim().toLowerCase().email("Enter a valid email address.");
const text = (max = 200) => z.string().trim().max(max);
const permissionSet = z.record(z.string(), z.array(z.enum(ACTIONS))) as unknown as z.ZodType<PermissionSet>;

const profilePatch = z.object({
  name: text(100).min(1).optional(),
  email: email.optional(),
  businessAddress: text(300).optional(),
  phone: text(40).optional(),
  title: text(100).optional(),
  timeZone: text(60).optional(),
  language: z.enum(["en", "fr"]).optional(),
  twoFactor: z.boolean().optional(),
  notifications: z.object({ exceptions: z.boolean(), delayRisk: z.boolean(), integrationErrors: z.boolean(), weeklySummary: z.boolean() }).partial().optional(),
}).strict();

const newStaff = z.object({
  username,
  name: text(100).min(1, "Enter a name."),
  email,
  businessAddress: text(300).default(""),
  department: text(100).default(""),
  title: text(100).default(""),
  phone: text(40).default(""),
  role: z.enum(["admin", "agent", "super_admin"]),
  tempPassword: z.string().optional(),
}).strict();

const staffPatch = z.object({
  name: text(100).min(1).optional(),
  email: email.optional(),
  businessAddress: text(300).optional(),
  department: text(100).optional(),
  title: text(100).optional(),
  phone: text(40).optional(),
  role: z.enum(["admin", "agent", "super_admin"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
  permissions: permissionSet.nullable().optional(),
}).strict();

const company = z.object({
  legalName: text(150).min(1, "Enter the company's legal name."),
  platformName: text(60),
  email: z.string().trim().max(150),
  phone: text(40),
  website: text(150),
  address: z.object({ line1: text(150), line2: text(150), city: text(100), region: text(100), postalCode: text(20), country: text(2) }),
}).strict();

/**
 * Staff accounts and access control, mounted at /v1:
 * /auth (sign in, me, password), /staff (super admin), /access (super admin), /settings/company.
 */
export function accountsRouter(db: AccountsDb, secret: string) {
  const r = Router();
  const auth = authenticate(db, secret);
  const pub = (u: UserRecord) => db.toPublic(u);
  const superAdmins = () => db.users().filter((u) => u.role === "super_admin" && u.status !== "suspended");

  // ---- Sign-in ----
  r.post("/auth/login", (req, res) => {
    const body = z.object({ identifier: z.string().min(1), password: z.string().min(1), remember: z.boolean().optional() }).parse(req.body);
    const user = db.findByLogin(body.identifier);
    const wrong = new ApiError(401, "invalid_credentials", "That username or email and password don't match a Kilogy account.");
    if (!user) throw wrong;
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      throw new ApiError(429, "locked", `Too many failed attempts. Try again after ${new Date(user.lockedUntil).toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" })}.`);
    }
    if (!checkPassword(body.password, user.passwordHash)) {
      const fails = user.failedLogins + 1;
      db.update(user.id, fails >= MAX_FAILS
        ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() }
        : { failedLogins: fails });
      throw wrong;
    }
    if (user.status === "suspended") throw new ApiError(403, "suspended", "This account is suspended. Contact a super admin.");
    const at = new Date().toISOString();
    db.update(user.id, { failedLogins: 0, lockedUntil: null, lastSignInAt: at, signIns: [{ at, device: deviceName(req.headers["user-agent"]) }, ...user.signIns].slice(0, 10) });
    res.json({ token: signToken(secret, user, !!body.remember), user: pub(user) });
  });

  r.get("/auth/me", auth, (_req, res) => {
    res.json({ user: pub(currentUser(res)) });
  });

  r.patch("/auth/me", auth, (req, res) => {
    const me = currentUser(res);
    const patch = profilePatch.parse(req.body);
    if (patch.email && db.taken("email", patch.email, me.id)) throw new ApiError(409, "email_taken", "Another account already uses that email.");
    const next = db.update(me.id, { ...patch, notifications: { ...me.notifications, ...patch.notifications } })!;
    res.json({ user: pub(next) });
  });

  r.post("/auth/change-password", auth, (req, res) => {
    const me = currentUser(res);
    const body = z.object({ current: z.string(), next: z.string(), remember: z.boolean().optional() }).parse(req.body);
    if (!checkPassword(body.current, me.passwordHash)) throw new ApiError(400, "wrong_password", "Your current password is incorrect.");
    const problem = passwordProblem(body.next);
    if (problem) throw new ApiError(400, "weak_password", problem);
    if (body.next === body.current) throw new ApiError(400, "same_password", "Choose a password you haven't used here before.");
    const next = db.update(me.id, { passwordHash: hashPassword(body.next), mustChangePassword: false, status: me.status === "invited" ? "active" : me.status, tokenVersion: me.tokenVersion + 1 })!;
    // Changing the password signs out other sessions; this one gets a fresh token.
    res.json({ token: signToken(secret, next, !!body.remember), user: pub(next) });
  });

  // ---- Company profile ----
  r.get("/settings/company", auth, (_req, res) => {
    res.json({ company: db.company() });
  });

  r.put("/settings/company", auth, requirePermission(db, "settings", "edit"), (req, res) => {
    res.json({ company: db.setCompany(company.parse(req.body)) });
  });

  // ---- Staff (super admin) ----
  r.get("/staff", auth, requireSuper, (_req, res) => {
    res.json({ staff: db.users().map(pub) });
  });

  /** Names and sign-in history only, for the admin reports. */
  r.get("/staff/directory", auth, requirePermission(db, "reports"), (_req, res) => {
    res.json({ staff: db.users().map((u) => ({ id: u.id, username: u.username, name: u.name, email: u.email, role: u.role, roleLabel: ROLE_LABEL[u.role], title: u.title, department: u.department, status: u.status, lastSignInAt: u.lastSignInAt, signIns: u.signIns })) });
  });

  r.post("/staff", auth, requireSuper, (req, res) => {
    const body = newStaff.parse(req.body);
    if (db.taken("username", body.username)) throw new ApiError(409, "username_taken", "That username is already in use.");
    if (db.taken("email", body.email)) throw new ApiError(409, "email_taken", "Another account already uses that email.");
    const password = body.tempPassword?.trim() || tempPassword();
    const problem = passwordProblem(password);
    if (problem) throw new ApiError(400, "weak_password", `Temporary password: ${problem}`);
    const { tempPassword: _t, ...fields } = body;
    const user = db.create({ ...fields, passwordHash: hashPassword(password), status: "invited", mustChangePassword: true, permissions: null, createdBy: currentUser(res).id });
    res.status(201).json({ user: pub(user), tempPassword: password });
  });

  r.patch("/staff/:id", auth, requireSuper, (req, res) => {
    const me = currentUser(res);
    const target = db.get(req.params.id as string);
    if (!target) throw notFound("Staff member");
    const body = staffPatch.parse(req.body);
    if (target.id === me.id && ((body.role && body.role !== me.role) || body.status === "suspended")) {
      throw new ApiError(400, "own_account", "You can't change your own user type or suspend yourself.");
    }
    const losingSuper = target.role === "super_admin" && ((body.role && body.role !== "super_admin") || body.status === "suspended");
    if (losingSuper && superAdmins().length <= 1) throw new ApiError(400, "last_super_admin", "Keep at least one active super admin.");
    if (body.email && db.taken("email", body.email, target.id)) throw new ApiError(409, "email_taken", "Another account already uses that email.");
    const patch: Partial<UserRecord> = { ...body } as Partial<UserRecord>;
    if (body.status === "active" && target.status === "invited") delete patch.status; // invited stays invited until they set a password
    if (body.status === "suspended") patch.tokenVersion = target.tokenVersion + 1; // ends their sessions
    const next = db.update(target.id, patch)!;
    res.json({ user: pub(next) });
  });

  r.post("/staff/:id/reset-password", auth, requireSuper, (req, res) => {
    const target = db.get(req.params.id as string);
    if (!target) throw notFound("Staff member");
    const password = tempPassword();
    const next = db.update(target.id, { passwordHash: hashPassword(password), mustChangePassword: true, tokenVersion: target.tokenVersion + 1, failedLogins: 0, lockedUntil: null })!;
    res.json({ user: pub(next), tempPassword: password });
  });

  r.delete("/staff/:id", auth, requireSuper, (req, res) => {
    const me = currentUser(res);
    const target = db.get(req.params.id as string);
    if (!target) throw notFound("Staff member");
    if (target.id === me.id) throw new ApiError(400, "own_account", "You can't delete your own account.");
    if (target.role === "super_admin" && superAdmins().length <= 1) throw new ApiError(400, "last_super_admin", "Keep at least one active super admin.");
    db.remove(target.id);
    res.status(204).end();
  });

  // ---- Access control (super admin) ----
  r.get("/access", auth, requireSuper, (_req, res) => {
    res.json({ modules: MODULES, assignable: ASSIGNABLE_MODULES, actions: ACTIONS, roleDefaults: db.roleDefaults() });
  });

  r.put("/access/roles/:role", auth, requireSuper, (req, res) => {
    const role = z.enum(["admin", "agent"]).parse(req.params.role);
    const { permissions } = z.object({ permissions: permissionSet }).parse(req.body);
    res.json({ role, permissions: db.setRoleDefaults(role, permissions) });
  });

  return r;
}
