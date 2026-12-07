import { randomBytes } from "crypto";
import { Router } from "express";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { authenticate, requirePermission } from "../accounts/auth";
import type { AccountsDb } from "../accounts/db";
import { rateLimit } from "../lib/rateLimit";

/**
 * Inquiries sent from the public website: quote requests (/quote) and contact messages (/contact).
 * Before this endpoint existed they were only saved in the visitor's browser, so the team never
 * received them. POST is public (the sender isn't signed in); reading them requires a staff
 * session with the quotes permission.
 */

/** What every inquiry must carry; the rest of the form travels as extra keys. */
const inquiryBody = z
  .object({
    topic: z.string().trim().min(2).max(40),
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().regex(/^[+\d\s().-]{7,20}$/),
  })
  .catchall(
    z.union([
      z.string().max(2000),
      z.number().finite(),
      z.boolean(),
      z.array(z.object({ name: z.string().max(255), size: z.number().int().nonnegative() })).max(5),
    ]),
  );

export interface Inquiry extends Record<string, unknown> {
  ref: string;
  at: string;
  topic: string;
  name: string;
  email: string;
  phone: string;
}

/** Same reference format the web app used when it kept inquiries locally (KLG-Q-20261207-XXXX). */
function newReference(topic: string): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const kind = topic === "quote" ? "Q" : "C";
  return `KLG-${kind}-${ymd}-${randomBytes(3).toString("hex").slice(0, 4).toUpperCase()}`;
}

/**
 * Website inquiries saved to one JSON file so they survive restarts (no file = in-memory, as the
 * tests use). Stands in for the inquiries table planned for PostgreSQL.
 */
export class InquiriesStore {
  private rows: Inquiry[];

  constructor(private file?: string) {
    this.rows = file && fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Inquiry[]) : [];
  }

  private save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${randomBytes(4).toString("hex")}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.rows, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }

  add(fields: Record<string, unknown>): Inquiry {
    const inquiry = { ...fields, ref: newReference(String(fields.topic)), at: new Date().toISOString() } as Inquiry;
    this.rows.unshift(inquiry);
    this.save();
    return inquiry;
  }

  /** Newest first (stored that way). */
  list(): Inquiry[] {
    return this.rows;
  }
}

export interface InquiriesDeps {
  store: InquiriesStore;
  db: AccountsDb;
  secret: string;
}

export function inquiriesRouter(deps: InquiriesDeps) {
  const r = Router();

  // A visitor sends at most a handful of forms; anything past this is abuse or a bug.
  r.post("/inquiries", rateLimit({ windowMs: 5 * 60_000, max: 10 }), (req, res) => {
    const body = inquiryBody.parse(req.body);
    const saved = deps.store.add(body);
    res.status(201).json({ ref: saved.ref, at: saved.at });
  });

  r.get("/inquiries", authenticate(deps.db, deps.secret), requirePermission(deps.db, "quotes"), (_req, res) => {
    res.json({ data: deps.store.list() });
  });

  return r;
}
