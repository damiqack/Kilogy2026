import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { DEMO_PASSWORD } from "../src/accounts/db";

const QUOTE = {
  topic: "quote",
  name: "Ada Obi",
  email: "ada@example.com",
  phone: "+1 514 555 0199",
  originCountry: "CA", originCity: "Montreal", destCountry: "NG", destCity: "Lagos",
  commodity: "Auto parts", weight: 250, weightUnit: "kg", packages: 4,
  files: [{ name: "packing-list.pdf", size: 1024 }],
  marketing: false,
};

async function signIn(app: ReturnType<typeof createApp>) {
  const res = await request(app).post("/v1/auth/login").send({ identifier: "superadmin", password: DEMO_PASSWORD });
  return res.body.token as string;
}

describe("POST /v1/inquiries", () => {
  it("stores a quote request and returns a reference number", async () => {
    const app = createApp();
    const res = await request(app).post("/v1/inquiries").send(QUOTE);
    expect(res.status).toBe(201);
    expect(res.body.ref).toMatch(/^KLG-Q-\d{8}-[A-Z0-9]{4}$/);
    expect(res.body.at).toBeTruthy();
  });

  it("uses the contact reference format for non-quote topics", async () => {
    const app = createApp();
    const res = await request(app).post("/v1/inquiries").send({ topic: "business", name: "Ada Obi", email: "ada@example.com", phone: "+1 514 555 0199", message: "Hello" });
    expect(res.status).toBe(201);
    expect(res.body.ref).toMatch(/^KLG-C-/);
  });

  it("rejects an inquiry without a valid email", async () => {
    const app = createApp();
    const res = await request(app).post("/v1/inquiries").send({ ...QUOTE, email: "not-an-email" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
  });

  it("rate limits after 10 submissions from the same address", async () => {
    const app = createApp();
    for (let i = 0; i < 10; i++) {
      const ok = await request(app).post("/v1/inquiries").send(QUOTE);
      expect(ok.status).toBe(201);
    }
    const blocked = await request(app).post("/v1/inquiries").send(QUOTE);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("rate_limited");
  });
});

describe("GET /v1/inquiries", () => {
  it("requires a staff session", async () => {
    const app = createApp();
    const res = await request(app).get("/v1/inquiries");
    expect(res.status).toBe(401);
  });

  it("returns stored inquiries, newest first, to signed-in staff", async () => {
    const app = createApp();
    await request(app).post("/v1/inquiries").send(QUOTE);
    await request(app).post("/v1/inquiries").send({ ...QUOTE, name: "Second Sender" });
    const token = await signIn(app);
    const res = await request(app).get("/v1/inquiries").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].name).toBe("Second Sender");
    expect(res.body.data[1].commodity).toBe("Auto parts");
  });
});
