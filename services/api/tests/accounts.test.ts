import request from "supertest";
import { describe, expect, it } from "vitest";
import { AccountsDb, DEMO_PASSWORD } from "../src/accounts/db";
import { createApp } from "../src/app";

const fresh = (extra: Parameters<typeof createApp>[0] = {}) => {
  const accounts = new AccountsDb();
  return { accounts, app: createApp({ accounts, ...extra }) };
};
const login = async (app: ReturnType<typeof createApp>, identifier: string, password = DEMO_PASSWORD) =>
  request(app).post("/v1/auth/login").send({ identifier, password });
const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

describe("sign-in", () => {
  it("signs in by username or email and returns the user with permissions, never the password hash", async () => {
    const { app } = fresh();
    const byName = await login(app, "superadmin");
    expect(byName.status).toBe(200);
    expect(byName.body.user).toMatchObject({ username: "superadmin", role: "super_admin", roleLabel: "Super admin" });
    expect(byName.body.user.passwordHash).toBeUndefined();
    expect(byName.body.user.permissions.integrations).toContain("delete");
    expect((await login(app, "ADMIN@kilogy.test")).status).toBe(200);
    expect((await request(app).get("/v1/auth/me").set(bearer(byName.body.token))).body.user.lastSignInAt).toBeTruthy();
  });

  it("rejects wrong passwords and locks the account after 5 tries", async () => {
    const { app } = fresh();
    for (let i = 0; i < 5; i++) expect((await login(app, "agent", "nope")).status).toBe(401);
    const locked = await login(app, "agent");
    expect(locked.status).toBe(429);
  });

  it("needs a valid token for protected routes", async () => {
    const { app } = fresh();
    expect((await request(app).get("/v1/auth/me")).status).toBe(401);
    expect((await request(app).get("/v1/auth/me").set(bearer("garbage"))).status).toBe(401);
  });
});

describe("staff management", () => {
  it("lets a super admin create staff with a temporary password they must change", async () => {
    const { app } = fresh();
    const su = (await login(app, "superadmin")).body.token;
    const created = await request(app).post("/v1/staff").set(bearer(su)).send({
      username: "amina", name: "Amina Diallo", email: "amina@kilogy.test", businessAddress: "1 Rue Example, Montréal", department: "Sales", role: "agent",
    });
    expect(created.status).toBe(201);
    expect(created.body.user).toMatchObject({ status: "invited", mustChangePassword: true, role: "agent" });
    const temp = created.body.tempPassword as string;
    expect(temp).toMatch(/^(?=.*\d)(?=.*[A-Za-z]).{12}$/);

    const first = await login(app, "amina", temp);
    expect(first.body.user.mustChangePassword).toBe(true);
    const weak = await request(app).post("/v1/auth/change-password").set(bearer(first.body.token)).send({ current: temp, next: "short" });
    expect(weak.status).toBe(400);
    const changed = await request(app).post("/v1/auth/change-password").set(bearer(first.body.token)).send({ current: temp, next: "NewPassword123" });
    expect(changed.body.user).toMatchObject({ status: "active", mustChangePassword: false });
    // The old token stops working; the new one works.
    expect((await request(app).get("/v1/auth/me").set(bearer(first.body.token))).status).toBe(401);
    expect((await request(app).get("/v1/auth/me").set(bearer(changed.body.token))).status).toBe(200);
  });

  it("keeps staff management to super admins and protects the last super admin", async () => {
    const { app, accounts } = fresh();
    const admin = (await login(app, "admin")).body.token;
    expect((await request(app).get("/v1/staff").set(bearer(admin))).status).toBe(403);
    expect((await request(app).post("/v1/staff").set(bearer(admin)).send({ username: "x1", name: "X", email: "x@x.test", role: "agent" })).status).toBe(403);

    const su = (await login(app, "superadmin")).body.token;
    const me = accounts.findByLogin("superadmin")!;
    expect((await request(app).patch(`/v1/staff/${me.id}`).set(bearer(su)).send({ role: "admin" })).status).toBe(400);
    expect((await request(app).delete(`/v1/staff/${me.id}`).set(bearer(su))).status).toBe(400);
    expect((await request(app).post("/v1/staff").set(bearer(su)).send({ username: "admin", name: "Dup", email: "dup@x.test", role: "agent" })).status).toBe(409);
  });

  it("suspending someone ends their session and blocks sign-in", async () => {
    const { app, accounts } = fresh();
    const su = (await login(app, "superadmin")).body.token;
    const agentToken = (await login(app, "agent")).body.token;
    const agent = accounts.findByLogin("agent")!;
    await request(app).patch(`/v1/staff/${agent.id}`).set(bearer(su)).send({ status: "suspended" });
    expect((await request(app).get("/v1/auth/me").set(bearer(agentToken))).status).toBe(401);
    expect((await login(app, "agent")).status).toBe(403);
  });
});

describe("access control", () => {
  it("gives admins and agents their role's modules and lets a super admin change them", async () => {
    const { app, accounts } = fresh();
    const agent = (await login(app, "agent")).body.user;
    expect(agent.permissions.integrations).toBeUndefined();
    expect(agent.permissions.analytics).toBeUndefined();
    expect(agent.permissions.shipments).toEqual(["view", "create", "edit"]);

    const su = (await login(app, "superadmin")).body.token;
    // Super-admin-only modules can't be handed out, and any action implies view.
    const put = await request(app).put("/v1/access/roles/agent").set(bearer(su)).send({ permissions: { analytics: ["create"], integrations: ["view"] } });
    expect(put.body.permissions).toEqual({ analytics: ["view", "create"] });
    expect((await login(app, "agent")).body.user.permissions).toEqual({ analytics: ["view", "create"] });

    // One person can have their own set, and go back to the role's with null.
    const adm = accounts.findByLogin("admin")!;
    await request(app).patch(`/v1/staff/${adm.id}`).set(bearer(su)).send({ permissions: { reports: ["view"] } });
    expect((await login(app, "admin")).body.user).toMatchObject({ customPermissions: true, permissions: { reports: ["view"] } });
    await request(app).patch(`/v1/staff/${adm.id}`).set(bearer(su)).send({ permissions: null });
    expect((await login(app, "admin")).body.user.customPermissions).toBe(false);
  });
});

describe("company settings", () => {
  it("anyone signed in can read; only those allowed can edit", async () => {
    const { app } = fresh();
    const agent = (await login(app, "agent")).body.token;
    expect((await request(app).get("/v1/settings/company").set(bearer(agent))).body.company.legalName).toBe("Kimuntu Power Inc.");
    const body = { legalName: "Kimuntu Power Inc.", platformName: "KILOGY", email: "contact@kimuntu.co", phone: "", website: "https://www.kilogy.co",
      address: { line1: "100 King St W", line2: "", city: "Toronto", region: "ON", postalCode: "M5X 1A9", country: "CA" } };
    expect((await request(app).put("/v1/settings/company").set(bearer(agent)).send(body)).status).toBe(403);
    const su = (await login(app, "superadmin")).body.token;
    expect((await request(app).put("/v1/settings/company").set(bearer(su)).send(body)).body.company.address.city).toBe("Toronto");
  });
});

describe("Ask Kilogy", () => {
  const context = { shipments: [
    { trackingId: "KLG-20261101-101", status: "in_transit", origin: "Montreal, CA", destination: "Lagos, NG", carrier: "DHL Express", eta: "Nov 9", delayed: true },
    { trackingId: "KLG-20261101-102", status: "delivered", origin: "Toronto, CA", destination: "Accra, GH", carrier: "FedEx" },
  ] };

  it("answers from platform data without an AI key", async () => {
    const { app } = fresh({ anthropicApiKey: "", openaiApiKey: "" });
    const t = (await login(app, "agent")).body.token;
    const a = await request(app).post("/v1/ask").set(bearer(t)).send({ question: "Where is KLG-20261101-101?", context });
    expect(a.body.source).toBe("built-in");
    expect(a.body.answer).toContain("Lagos");
    expect((await request(app).post("/v1/ask").set(bearer(t)).send({ question: "Any delays?", context })).body.answer).toContain("KLG-20261101-101");
  });

  it("sends the question and the allowed data to Claude when a key is set", async () => {
    let sent: { headers: Record<string, string>; body: { system: string; messages: { content: string }[] } } | null = null;
    const fakeFetch = (async (_url: string, init?: RequestInit) => {
      sent = { headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) };
      return new Response(JSON.stringify({ content: [{ type: "text", text: "One shipment is delayed: KLG-20261101-101." }] }), { status: 200 });
    }) as typeof fetch;
    const { app } = fresh({ anthropicApiKey: "test-key", openaiApiKey: "", fetch: fakeFetch });
    const t = (await login(app, "agent")).body.token;
    const a = await request(app).post("/v1/ask").set(bearer(t)).send({ question: "Any delays?", context });
    expect(a.body).toMatchObject({ source: "claude", answer: "One shipment is delayed: KLG-20261101-101." });
    expect(sent!.headers["x-api-key"]).toBe("test-key");
    expect(sent!.body.system).toContain("KLG-20261101-101");
    expect(sent!.body.system).not.toContain("\"staff\""); // agents don't see the staff list
    expect(sent!.body.messages.at(-1)!.content).toBe("Any delays?");
  });

  it("uses ChatGPT when an OpenAI key is set, and falls back to built-in answers if it fails", async () => {
    let sent: { url: string; headers: Record<string, string>; body: { messages: { role: string; content: string }[] } } | null = null;
    const okFetch = (async (url: string, init?: RequestInit) => {
      sent = { url: String(url), headers: init?.headers as Record<string, string>, body: JSON.parse(String(init?.body)) };
      return new Response(JSON.stringify({ choices: [{ message: { content: "KLG-20261101-101 is delayed." } }] }), { status: 200 });
    }) as typeof fetch;
    const { app } = fresh({ anthropicApiKey: "claude-key", openaiApiKey: "openai-key", fetch: okFetch });
    const t = (await login(app, "agent")).body.token;
    const a = await request(app).post("/v1/ask").set(bearer(t)).send({ question: "Any delays?", context });
    expect(a.body).toMatchObject({ source: "openai", answer: "KLG-20261101-101 is delayed." });
    expect(sent!.url).toContain("api.openai.com");
    expect(sent!.headers.authorization).toBe("Bearer openai-key");
    expect(sent!.body.messages[0].role).toBe("system");
    expect(sent!.body.messages[0].content).toContain("KLG-20261101-101");
    expect(sent!.body.messages.at(-1)!.content).toBe("Any delays?");

    const failFetch = (async () => new Response("{}", { status: 500 })) as typeof fetch;
    const { app: app2 } = fresh({ openaiApiKey: "openai-key", fetch: failFetch });
    const t2 = (await login(app2, "agent")).body.token;
    const b = await request(app2).post("/v1/ask").set(bearer(t2)).send({ question: "Any delays?", context });
    expect(b.body.source).toBe("built-in");
    expect(b.body.note).toBeTruthy();
  });

  it("needs a signed-in user", async () => {
    const { app } = fresh();
    expect((await request(app).post("/v1/ask").send({ question: "hi" })).status).toBe(401);
  });
});
