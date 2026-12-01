import { API_URL } from "../data/api";

/** An error from the Kilogy API, or code "network" when the API can't be reached. */
export class ApiCallError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const API_DOWN_MESSAGE = "Can't reach the Kilogy API. Start it with npm run dev in services/api, then try again.";

/** Calls the Kilogy API with JSON in and out, adding the session token when given. */
export async function apiRequest<T>(path: string, opts: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
      headers: {
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiCallError(0, "network", API_DOWN_MESSAGE);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string; details?: { message?: string }[] } }).error;
    // Validation errors carry the first field problem in details.
    const detail = Array.isArray(err?.details) ? err.details[0]?.message : undefined;
    throw new ApiCallError(res.status, err?.code ?? "error", detail ?? err?.message ?? `Request failed (${res.status}).`);
  }
  return data as T;
}
