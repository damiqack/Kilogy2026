import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ApiError } from "../lib/errors";
import type { AccountsDb, UserRecord } from "./db";
import { can, type Action, type ModuleId } from "./permissions";

export interface SessionClaims { sub: string; v: number }

export function signToken(secret: string, u: UserRecord, remember: boolean) {
  return jwt.sign({ sub: u.id, v: u.tokenVersion } satisfies SessionClaims, secret, { expiresIn: remember ? "30d" : "12h" });
}

/** Reads the bearer token; puts the signed-in staff member on res.locals.user or answers 401. */
export function authenticate(db: AccountsDb, secret: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return next(new ApiError(401, "unauthenticated", "Sign in to continue."));
    let claims: SessionClaims;
    try {
      claims = jwt.verify(token, secret) as unknown as SessionClaims;
    } catch {
      return next(new ApiError(401, "session_expired", "Your session has ended. Sign in again."));
    }
    const user = db.get(claims.sub);
    if (!user || user.tokenVersion !== claims.v) return next(new ApiError(401, "session_expired", "Your session has ended. Sign in again."));
    if (user.status === "suspended") return next(new ApiError(403, "suspended", "This account is suspended. Contact a super admin."));
    res.locals.user = user;
    next();
  };
}

export const currentUser = (res: Response) => res.locals.user as UserRecord;

export function requireSuper(_req: Request, res: Response, next: NextFunction) {
  if (currentUser(res).role !== "super_admin") return next(new ApiError(403, "forbidden", "Only a super admin can do this."));
  next();
}

export function requirePermission(db: AccountsDb, module: ModuleId, action: Action = "view") {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!can(db.permissionsOf(currentUser(res)), module, action)) {
      return next(new ApiError(403, "forbidden", `You don't have permission to ${action} ${module}. Ask a super admin for access.`));
    }
    next();
  };
}

/** Readable device name from the browser's user agent, for the sign-in history. */
export function deviceName(ua = "") {
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}
