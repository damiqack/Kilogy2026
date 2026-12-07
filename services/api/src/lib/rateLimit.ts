import type { NextFunction, Request, Response } from "express";
import { ApiError } from "./errors";

/**
 * A small fixed-window rate limiter for the public (unauthenticated) endpoints, per client IP.
 * In-memory like the rest of the prototype's state; swap for Redis when real traffic arrives.
 */
export function rateLimit({ windowMs, max }: { windowMs: number; max: number }) {
  const hits = new Map<string, { count: number; resets: number }>();
  return (req: Request, _res: Response, next: NextFunction) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [k, v] of hits) if (now > v.resets) hits.delete(k);
    const key = req.ip ?? "unknown";
    const entry = hits.get(key);
    if (!entry || now > entry.resets) {
      hits.set(key, { count: 1, resets: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) return next(new ApiError(429, "rate_limited", "Too many requests from this address. Please try again in a few minutes."));
    next();
  };
}
