import dotenv from "dotenv";
import path from "path";

// Load only this project's .env (repo root), never a parent or global one.
dotenv.config({ path: path.resolve(__dirname, "../../../.env"), quiet: true });

export const config = {
  port: Number(process.env.API_PORT ?? 4100),
  aiEngineUrl: process.env.AI_ENGINE_URL ?? "http://localhost:4200",
  jwtSecret: process.env.JWT_SECRET ?? "change-me-kilogy2026-dev-only",
  jwtExpirySeconds: Number(process.env.JWT_EXPIRY_SECONDS ?? 900),
  devApiKey: process.env.DEV_API_KEY ?? "kg_test_dev_key_123",
  quoteCacheTtlSeconds: Number(process.env.QUOTE_CACHE_TTL_SECONDS ?? 900),
  quoteValiditySeconds: 60 * 60 * 24,
  /** Staff accounts, permissions and the company profile are saved here (git-ignored). */
  accountsFile: process.env.ACCOUNTS_FILE ?? path.resolve(__dirname, "../data/accounts.json"),
  /** Quote requests and contact messages from the public website are saved here (git-ignored). */
  inquiriesFile: process.env.INQUIRIES_FILE ?? path.resolve(__dirname, "../data/inquiries.json"),
  /** Ask Kilogy uses Claude when a key is set; otherwise it gives built-in answers. */
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
  /** Ask Kilogy AI (the quote helper on the public site) uses OpenAI when a key is set; otherwise scripted questions. */
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiModel: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
  /**
   * On a live server the quote and Integration Hub routes need a signed-in staff member.
   * On by default when NODE_ENV=production; set PROTECT_STAFF_ROUTES=false to turn off.
   */
  protectStaffRoutes: (process.env.PROTECT_STAFF_ROUTES ?? (process.env.NODE_ENV === "production" ? "true" : "false")) === "true",
  /** Browser origins allowed to call the API (comma-separated in CORS_ORIGINS). */
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173").split(",").map((s) => s.trim()).filter(Boolean),
};

export type Tier = "free" | "pro" | "enterprise";

/** Requests per hour, per architecture section 2.1. Enterprise is set per account. */
export const TIER_LIMITS: Record<Tier, number> = {
  free: 100,
  pro: 10_000,
  enterprise: 100_000,
};
