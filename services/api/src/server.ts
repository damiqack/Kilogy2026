import { createApp } from "./app";
import { AccountsDb, checkPassword, DEMO_PASSWORD } from "./accounts/db";
import { config } from "./config";

// Launch safety: never run in production with the development secrets from .env.example.
if (process.env.NODE_ENV === "production") {
  const problems: string[] = [];
  if (config.jwtSecret === "change-me-kilogy2026-dev-only") problems.push("JWT_SECRET is still the development default — set a long random value.");
  if (config.devApiKey === "kg_test_dev_key_123") problems.push("DEV_API_KEY is still the seeded test key — set a real key or remove it.");
  if (config.corsOrigins.every((o) => o.includes("localhost") || o.includes("127.0.0.1"))) problems.push("CORS_ORIGINS only allows localhost — add https://kilogy.co and https://www.kilogy.co.");
  if (problems.length) {
    console.error("Refusing to start in production:\n- " + problems.join("\n- "));
    process.exit(1);
  }
}

const app = createApp();

// Warn on a live server if any account can still sign in with the shared test password.
if (process.env.NODE_ENV === "production") {
  const accounts = new AccountsDb(config.accountsFile);
  const exposed = accounts.users().filter((u) => checkPassword(DEMO_PASSWORD, u.passwordHash)).map((u) => u.username);
  if (exposed.length) console.warn(`WARNING: these accounts still use the test password and must be removed or reset: ${exposed.join(", ")}`);
}

// On the server, API_HOST=127.0.0.1 keeps the API reachable only through Nginx.
const host = process.env.API_HOST || "0.0.0.0";
app.listen(config.port, host, () => {
  console.log(`Kilogy API listening on http://localhost:${config.port} (AI engine: ${config.aiEngineUrl})`);
});
