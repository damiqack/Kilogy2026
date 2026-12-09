import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";

const FULL_FIELDS = {
  originCountry: "CA", originCity: "Montreal", destCountry: "NG", destCity: "Lagos",
  commodity: "Auto parts", weight: 250, weightUnit: "kg", packages: 4,
  name: "Ada Obi", email: "ada@example.com",
};

/** A fake OpenAI chat-completions response whose content is the given JSON. */
const openaiResponse = (content: object) =>
  new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

describe("POST /v1/quote-assistant (scripted, no API key)", () => {
  const app = createApp({ openaiApiKey: "" });

  it("greets and asks for the origin on the first empty call", async () => {
    const res = await request(app).post("/v1/quote-assistant").send({});
    expect(res.status).toBe(200);
    expect(res.body.source).toBe("built-in");
    expect(res.body.complete).toBe(false);
    expect(res.body.reply).toMatch(/city and country/i);
  });

  it("extracts origin city and country from a plain answer", async () => {
    const res = await request(app).post("/v1/quote-assistant").send({ message: "Montreal, Canada", fields: {} });
    expect(res.body.fields).toMatchObject({ originCountry: "CA", originCity: "Montreal" });
    expect(res.body.reply).toMatch(/going/i); // moves on to the destination question
  });

  it("parses weight with units and keeps earlier fields", async () => {
    const fields = { originCountry: "CA", originCity: "Montreal", destCountry: "NG", destCity: "Lagos", commodity: "Apparel" };
    const res = await request(app).post("/v1/quote-assistant").send({ message: "about 600 lb", fields });
    expect(res.body.fields).toMatchObject({ ...fields, weight: 600, weightUnit: "lb" });
  });

  it("re-asks the same question when the answer can't be parsed", async () => {
    const res = await request(app).post("/v1/quote-assistant").send({ message: "hmm not sure", fields: {} });
    expect(res.body.fields).toEqual({});
    expect(res.body.reply).toMatch(/didn't catch/i);
  });

  it("completes once every required field is collected and defaults the contact country", async () => {
    const res = await request(app).post("/v1/quote-assistant").send({ message: "+1 514 555 0199", fields: FULL_FIELDS });
    expect(res.body.complete).toBe(true);
    expect(res.body.fields.phone).toBe("+1 514 555 0199");
    expect(res.body.fields.country).toBe("CA"); // defaults to the origin country
    expect(res.body.reply).toMatch(/Request My Quote/);
  });

  it("for staff, completes after packages without asking for contact details", async () => {
    const fields = {
      originCountry: "CA", originCity: "Montreal", destCountry: "NG", destCity: "Lagos",
      commodity: "Auto parts", weight: 250, weightUnit: "kg",
    };
    const res = await request(app).post("/v1/quote-assistant").send({ message: "4 pallets", fields, audience: "staff" });
    expect(res.body.complete).toBe(true);
    expect(res.body.fields.packages).toBe(4);
    expect(res.body.reply).toMatch(/Generating ranked carrier options/i);
    expect(res.body.fields.email).toBeUndefined();
  });

  it("staff greeting skips contact questions", async () => {
    const res = await request(app).post("/v1/quote-assistant").send({ message: "", audience: "staff" });
    expect(res.body.reply).toMatch(/live quote/i);
    expect(res.body.reply).toMatch(/city and country/i);
  });

  it("drops invalid field values sent by the client instead of failing", async () => {
    const res = await request(app)
      .post("/v1/quote-assistant")
      .send({ message: "", fields: { originCountry: "XX", weight: -5, commodity: "Shoes", bogus: "x" } });
    expect(res.status).toBe(200);
    expect(res.body.fields).toEqual({ commodity: "Shoes" });
  });
});

describe("POST /v1/quote-assistant (OpenAI)", () => {
  it("uses the model's reply and merges the fields it extracted", async () => {
    const fake = vi.fn(async () =>
      openaiResponse({ reply: "Great — where is it going?", fields: { originCountry: "CA", originCity: "Montreal" }, complete: false }));
    const app = createApp({ openaiApiKey: "sk-test", fetch: fake as unknown as typeof fetch });

    const res = await request(app).post("/v1/quote-assistant").send({ message: "I'm shipping from Montreal in Canada" });
    expect(res.body.source).toBe("openai");
    expect(res.body.reply).toBe("Great — where is it going?");
    expect(res.body.fields).toMatchObject({ originCountry: "CA", originCity: "Montreal" });

    const [url, init] = fake.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer sk-test");
  });

  it("never reports complete until the required fields really are there", async () => {
    const fake = vi.fn(async () => openaiResponse({ reply: "All done!", fields: {}, complete: true }));
    const app = createApp({ openaiApiKey: "sk-test", fetch: fake as unknown as typeof fetch });
    const res = await request(app).post("/v1/quote-assistant").send({ message: "thanks" });
    expect(res.body.complete).toBe(false);
  });

  it("falls back to the scripted flow when OpenAI errors", async () => {
    const fake = vi.fn(async () => new Response("nope", { status: 500 }));
    const app = createApp({ openaiApiKey: "sk-test", fetch: fake as unknown as typeof fetch });
    const res = await request(app).post("/v1/quote-assistant").send({ message: "Montreal, Canada" });
    expect(res.status).toBe(200);
    expect(res.body.source).toBe("built-in");
    expect(res.body.note).toMatch(/built-in/i);
    expect(res.body.fields).toMatchObject({ originCountry: "CA", originCity: "Montreal" });
  });
});
