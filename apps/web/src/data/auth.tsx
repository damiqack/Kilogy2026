import { Button, Result, Spin } from "antd";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ApiCallError, apiRequest } from "../lib/http";
import { moduleLabel, type Action, type ModuleId, type PermissionSet, type Role } from "./access";

export { ROLE_LABEL } from "./access";
export type { Role } from "./access";

/**
 * Staff sign-in, backed by the Kilogy API (services/api: /v1/auth). The API checks passwords
 * (hashed), issues a signed session token and decides permissions; the app keeps the token and
 * shows each person only the modules they may use.
 */

export type NotificationKey = "exceptions" | "delayRisk" | "integrationErrors" | "weeklySummary";

export interface StaffUser {
  id: string;
  username: string;
  name: string;
  email: string;
  businessAddress: string;
  role: Role;
  roleLabel: string;
  department: string;
  title: string;
  phone: string;
  timeZone: string;
  language: "en" | "fr";
  twoFactor: boolean;
  notifications: Record<NotificationKey, boolean>;
  status: "invited" | "active" | "suspended";
  mustChangePassword: boolean;
  permissions: PermissionSet;
  customPermissions: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  signIns: SignInRecord[];
}

export interface SignInRecord { at: string; device: string }

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

interface AuthValue {
  user: StaffUser | null;
  /** false while the saved session is being checked with the API. */
  ready: boolean;
  /** When this browser session signed in. */
  signedInAt: string | null;
  history: SignInRecord[];
  token: string | null;
  signIn: (identifier: string, password: string, remember: boolean) => Promise<Result<{ mustChangePassword: boolean }>>;
  signOut: () => void;
  updateProfile: (patch: Partial<StaffUser>) => Promise<Result>;
  changePassword: (current: string, next: string) => Promise<Result>;
  can: (module: ModuleId, action?: Action) => boolean;
  /** Calls the API as the signed-in user; signs out if the session has ended. */
  call: <T>(path: string, opts?: { method?: string; body?: unknown }) => Promise<T>;
}

const TOKEN_KEY = "kilogy.token";
const SIGNED_IN_KEY = "kilogy.signedInAt";

function readToken(): { token: string | null; remember: boolean } {
  try {
    const local = localStorage.getItem(TOKEN_KEY);
    if (local) return { token: local, remember: true };
    return { token: sessionStorage.getItem(TOKEN_KEY), remember: false };
  } catch {
    return { token: null, remember: false };
  }
}
function storeToken(token: string | null, remember: boolean) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    /* storage blocked: the session lasts until the page is closed */
  }
}
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [{ token, remember }, setSession] = useState(readToken);
  const [user, setUser] = useState<StaffUser | null>(null);
  const [ready, setReady] = useState(!readToken().token);
  const [signedInAt, setSignedInAt] = useState<string | null>(() => {
    try { return sessionStorage.getItem(SIGNED_IN_KEY) ?? localStorage.getItem(SIGNED_IN_KEY); } catch { return null; }
  });

  const setToken = useCallback((t: string | null, keep: boolean) => {
    storeToken(t, keep);
    setSession({ token: t, remember: keep });
  }, []);

  const signOut = useCallback(() => {
    setToken(null, false);
    setUser(null);
    setSignedInAt(null);
    try { sessionStorage.removeItem(SIGNED_IN_KEY); localStorage.removeItem(SIGNED_IN_KEY); } catch { /* ignore */ }
  }, [setToken]);

  // Check a saved session with the API on load.
  useEffect(() => {
    if (!token || user) return;
    let cancelled = false;
    apiRequest<{ user: StaffUser }>("/v1/auth/me", { token })
      .then((r) => { if (!cancelled) setUser(r.user); })
      .catch((e) => { if (!cancelled && e instanceof ApiCallError && e.status === 401) signOut(); })
      .finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, [token, user, signOut]);

  const call = useCallback(async <T,>(path: string, opts: { method?: string; body?: unknown } = {}) => {
    try {
      return await apiRequest<T>(path, { ...opts, token });
    } catch (e) {
      if (e instanceof ApiCallError && e.status === 401) signOut();
      throw e;
    }
  }, [token, signOut]);

  const signIn = useCallback<AuthValue["signIn"]>(async (identifier, password, keep) => {
    try {
      const r = await apiRequest<{ token: string; user: StaffUser }>("/v1/auth/login", { body: { identifier, password, remember: keep } });
      setToken(r.token, keep);
      setUser(r.user);
      setReady(true);
      const at = new Date().toISOString();
      setSignedInAt(at);
      try { (keep ? localStorage : sessionStorage).setItem(SIGNED_IN_KEY, at); } catch { /* ignore */ }
      return { ok: true, mustChangePassword: r.user.mustChangePassword };
    } catch (e) {
      return { ok: false, error: errorText(e) };
    }
  }, [setToken]);

  const updateProfile = useCallback<AuthValue["updateProfile"]>(async (patch) => {
    try {
      const r = await call<{ user: StaffUser }>("/v1/auth/me", { method: "PATCH", body: patch });
      setUser(r.user);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errorText(e) };
    }
  }, [call]);

  const changePassword = useCallback<AuthValue["changePassword"]>(async (current, next) => {
    try {
      const r = await call<{ token: string; user: StaffUser }>("/v1/auth/change-password", { body: { current, next, remember } });
      setToken(r.token, remember);
      setUser(r.user);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errorText(e) };
    }
  }, [call, remember, setToken]);

  const can = useCallback((module: ModuleId, action: Action = "view") => !!user?.permissions[module]?.includes(action), [user]);

  const value = useMemo<AuthValue>(() => ({
    user, ready, signedInAt, history: user?.signIns ?? [], token, signIn, signOut, updateProfile, changePassword, can, call,
  }), [user, ready, signedInAt, token, signIn, signOut, updateProfile, changePassword, can, call]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/**
 * Only signed-in staff get past this; with a module, only those allowed to view it.
 * Staff who still have a temporary password are sent to set their own first.
 */
export function RequireAuth({ children, module }: { children: ReactNode; module?: ModuleId }) {
  const { user, ready, can } = useAuth();
  const { pathname, search } = useLocation();
  if (!ready) return <div style={{ display: "grid", placeItems: "center", minHeight: "60vh" }}><Spin size="large" /></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (user.mustChangePassword) return <Navigate to={`/login?step=password&next=${encodeURIComponent(pathname + search)}`} replace />;
  if (module && !can(module)) {
    return (
      <Result status="403" title={`You don't have access to ${moduleLabel(module)}`}
        subTitle="Ask a super admin to give you access on the Access control page."
        extra={<Link to="/dashboard"><Button type="primary">Back to dashboard</Button></Link>} />
    );
  }
  return <>{children}</>;
}

export const initials = (name: string) => name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
