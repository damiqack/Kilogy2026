import express, { type NextFunction, type Request, type RequestHandler, type Response } from "express";
import { ZodError } from "zod";
import { config } from "./config";
import { AccountsDb } from "./accounts/db";
import { createHub, createHubRouter, type IntegrationHub } from "./hub";
import { accountsRouter } from "./routes/accounts";
import { authenticate, requirePermission } from "./accounts/auth";
import { askRouter } from "./routes/ask";
import { inquiriesRouter, InquiriesStore } from "./routes/inquiries";
import { quoteAssistantRouter } from "./routes/quoteAssistant";
import { rateLimit } from "./lib/rateLimit";
import { ApiError } from "./lib/errors";
import { Collection } from "./lib/store";
import { quotesRouter } from "./routes/quotes";
import { decide as liveDecide, type DecideFn } from "./services/aiEngine";
import type { Quote } from "./types";

/** Account used until the auth middleware (API keys + JWT) is in place. */
export const DEV_ACCOUNT_ID = "acct_dev";

export interface AppDeps {
  decide?: DecideFn;
  quotes?: Collection<Quote>;
  hub?: IntegrationHub;
  /** Staff accounts; defaults to the saved file (in-memory under tests). */
  accounts?: AccountsDb;
  anthropicApiKey?: string;
  /** OpenAI key for Ask Kilogy AI (the public quote helper); scripted questions without it. */
  openaiApiKey?: string;
  /** Website inquiries; defaults to the saved file (in-memory under tests). */
  inquiries?: InquiriesStore;
  /** Require a staff session for /v1/quotes and /v1/hub; defaults to config.protectStaffRoutes. */
  protectStaffRoutes?: boolean;
  fetch?: typeof fetch;
}

/**
 * Builds the Express app. Dependencies can be passed in so tests run without the
 * Python AI engine.
 */
export function createApp(deps: AppDeps = {}) {
  const app = express();
  // Behind a load balancer or CDN, trust the first proxy hop so req.ip (rate limiting) sees the client, not the proxy.
  app.set("trust proxy", 1);
  const quotes = deps.quotes ?? new Collection<Quote>();
  const accounts = deps.accounts ?? new AccountsDb(process.env.VITEST ? undefined : config.accountsFile);
  const inquiries = deps.inquiries ?? new InquiriesStore(process.env.VITEST ? undefined : config.inquiriesFile);

  // Let the web app (Vite dev server and preview) call the API from the browser.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && config.corsOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key");
    }
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: "1mb" }));

  // Placeholder for auth: every request belongs to the dev account for now.
  app.use((_req, res, next) => {
    res.locals.accountId = DEV_ACCOUNT_ID;
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "api" });
  });

  app.use("/v1", accountsRouter(accounts, config.jwtSecret));
  app.use("/v1", askRouter({ db: accounts, secret: config.jwtSecret, apiKey: deps.anthropicApiKey ?? config.anthropicApiKey, model: config.anthropicModel, openaiApiKey: deps.openaiApiKey ?? config.openaiApiKey, openaiModel: config.openaiModel, fetch: deps.fetch }));
  // Ask Kilogy AI: the quote helper on the public "Get a quote" page (no sign-in needed).
  app.use("/v1/quote-assistant", rateLimit({ windowMs: 5 * 60_000, max: 40 }));
  app.use("/v1", quoteAssistantRouter({ apiKey: deps.openaiApiKey ?? config.openaiApiKey, model: config.openaiModel, fetch: deps.fetch }));
  // Quote requests and contact messages from the public website.
  app.use("/v1", inquiriesRouter({ store: inquiries, db: accounts, secret: config.jwtSecret }));
  // On a live server, quotes and the hub are for signed-in staff only (see config.protectStaffRoutes).
  const protect = deps.protectStaffRoutes ?? config.protectStaffRoutes;
  const staffOnly = (module: "quotes" | "integrations"): RequestHandler[] => {
    if (!protect) return [];
    const checks = [authenticate(accounts, config.jwtSecret), requirePermission(accounts, module)];
    // Carrier webhooks are called by the providers themselves, not by signed-in staff.
    return checks.map((h): RequestHandler => (req, res, next) => (req.path.startsWith("/webhooks/") ? next() : h(req, res, next)));
  };
  app.use("/v1/quotes", ...staffOnly("quotes"), quotesRouter({ decide: deps.decide ?? liveDecide, quotes }));
  // KILOGY API Integration Hub: rates, bookings, tracking, documents and webhooks across providers.
  app.use("/v1/hub", ...staffOnly("integrations"), createHubRouter(deps.hub ?? createHub()));

  app.use((req, _res, next) => next(new ApiError(404, "not_found", `No route for ${req.method} ${req.path}`)));

  // Every error leaves the API in the same shape: { error: { code, message, details? } }
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({ error: { code: "validation_error", message: "Invalid request body", details: err.issues } });
      return;
    }
    if (err instanceof ApiError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: { code: "invalid_json", message: "Request body is not valid JSON" } });
      return;
    }
    console.error(err);
    res.status(500).json({ error: { code: "internal", message: "Unexpected server error" } });
  });

  return app;
}
