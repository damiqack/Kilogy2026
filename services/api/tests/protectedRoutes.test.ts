import request from "supertest";
import { describe, expect, it } from "vitest";
import { AccountsDb, DEMO_PASSWORD } from "../src/accounts/db";
import { createApp } from "../src/app";

const decide = async () => ({ options: [], chargeable_weight_kg: 1 }) as never;
const body = { origin: { country: "CA", city: "Montreal" }, destination: { country: "NG", city: "Lagos" }, package: { weight_kg: 10 } };

describe("staff-only routes on a live server", () => {
  const app = createApp({ accounts: new AccountsDb(), decide, protectStaffRoutes: true });
  const token = async (u: string) => (await request(app).post("/v1/auth/login").send({ identifier: u, password: DEMO_PASSWORD })).body.token as string;

  it("rejects quotes and hub calls without a staff session", async () => {
    expect((await request(app).post("/v1/quotes").send(body)).status).toBe(401);
    expect((await request(app).get("/v1/hub/providers")).status).toBe(401);
  });

  it("lets staff with the quotes permission create quotes", async () => {
    const res = await request(app).post("/v1/quotes").set("Authorization", `Bearer ${await token("agent")}`).send(body);
    expect(res.status).not.toBe(401);
    expect(res.status).not.toBe(403);
  });

  it("keeps the Integration Hub to super admins", async () => {
    expect((await request(app).get("/v1/hub/providers").set("Authorization", `Bearer ${await token("agent")}`)).status).toBe(403);
    expect((await request(app).get("/v1/hub/providers").set("Authorization", `Bearer ${await token("superadmin")}`)).status).toBe(200);
  });

  it("still accepts carrier webhooks without a session", async () => {
    const res = await request(app).post("/v1/hub/webhooks/maersk").send({});
    expect([401, 403]).not.toContain(res.status);
  });
});
