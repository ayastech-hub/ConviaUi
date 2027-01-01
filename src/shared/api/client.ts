import { ApiError, type ApiErrorBody, type SessionTokens } from './types';

const BASE_URL = (import.meta as ImportMeta & { env: Record<string, string> }).env
  ?.VITE_API_BASE_URL || 'https://coviabackend-production-a2fd.up.railway.app';

const SESSION_KEY = 'convia.session';

type TokenGetter = () => SessionTokens | null;
type TokenSetter = (s: SessionTokens | null) => void;
type OnAuthFailure = () => void;

let getTokens: TokenGetter = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionTokens) : null;
  } catch {
    return null;
  }
};

let setTokens: TokenSetter = (s) => {
  if (!s) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(s));
};

let onAuthFailure: OnAuthFailure = () => {};

/** Called once from AuthProvider so the client stays decoupled from React. */
export function bindAuthHandlers(handlers: {
  getTokens: TokenGetter;
  setTokens: TokenSetter;
  onAuthFailure: OnAuthFailure;
}) {
  getTokens = handlers.getTokens;
  setTokens = handlers.setTokens;
  onAuthFailure = handlers.onAuthFailure;
}

export function loadStoredSession(): SessionTokens | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionTokens) : null;
  } catch {
    return null;
  }
}

export function persistSession(s: SessionTokens | null) {
  if (!s) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(s));
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `idemp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  idempotent?: boolean;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

async function parseBody(res: Response): Promise<ApiErrorBody | unknown> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

/** Concurrent 401s share one refresh — prevents refresh-token reuse storms from prefetch. */
let refreshInFlight: Promise<SessionTokens | null> | null = null;

async function refreshSession(): Promise<SessionTokens | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async (): Promise<SessionTokens | null> => {
    const current = getTokens();
    if (!current?.refreshToken || !current.sessionId) return null;
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: current.sessionId, refreshToken: current.refreshToken }),
      });
      if (!res.ok) {
        // Parallel 401→refresh race: backend returns 409 for the loser.
        // Poll briefly for the winner's tokens — do not wipe the session on a race.
        if (res.status === 409) {
          for (let i = 0; i < 8; i++) {
            await new Promise((r) => setTimeout(r, 150));
            const again = getTokens();
            if (
              again?.accessToken &&
              (again.accessToken !== current.accessToken ||
                again.sessionId !== current.sessionId ||
                again.refreshToken !== current.refreshToken)
            ) {
              return again;
            }
          }
          // Still no winner tokens — soft fail this request only; do not sign the user out.
          return getTokens();
        }
        // Real auth failure (401 reuse, expired, mismatch)
        setTokens(null);
        onAuthFailure();
        return null;
      }
      const data = (await res.json()) as { accessToken: string; refreshToken: string; sessionId?: string };
      const next: SessionTokens = {
        ...current,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        ...(data.sessionId ? { sessionId: data.sessionId } : {}),
      };
      setTokens(next);
      return next;
    } catch {
      // Network blip — keep existing session; caller will surface the original 401/error
      return null;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const method = opts.method || (opts.body ? 'POST' : 'GET');
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(opts.headers || {}),
  };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.idempotent && !headers['Idempotency-Key']) headers['Idempotency-Key'] = newIdempotencyKey();

  const attachAuth = (token: string | undefined) => {
    if (opts.auth !== false && token) headers.Authorization = `Bearer ${token}`;
  };

  attachAuth(getTokens()?.accessToken);

  const doFetch = () =>
    fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });

  let res = await doFetch();

  if (res.status === 401 && opts.auth !== false) {
    const refreshed = await refreshSession();
    if (refreshed) {
      attachAuth(refreshed.accessToken);
      res = await doFetch();
    }
  }

  // Protected actions: ask for the authenticator code once and retry (login has its own field).
  if (res.status === 403 && opts.auth !== false && opts.body && typeof opts.body === 'object') {
    const peek = (await res.clone().json().catch(() => ({}))) as { code?: string };
    if (peek.code === 'totp_required') {
      const totpCode = window.prompt('Enter your 6-digit authenticator code')?.trim();
      if (totpCode) {
        opts = { ...opts, body: { ...(opts.body as object), totpCode } };
        res = await doFetch();
      }
    }
  }

  if (!res.ok) {
    const body = (await parseBody(res)) as ApiErrorBody;
    const code = typeof body?.code === 'string' ? body.code : '';
    // PIN / TOTP challenges must not look like a dead session
    const authChallenge =
      code.startsWith('pin_') || code.startsWith('totp_') || code === 'mfa_required';
    if (res.status === 401 && !authChallenge) {
      setTokens(null);
      onAuthFailure();
    }
    throw new ApiError(res.status, body);
  }

  if (res.status === 204) return undefined as T;
  return (await parseBody(res)) as T;
}

export const api = {
  get: <T>(path: string, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'PUT', body }),
  delete: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'DELETE', body }),
};

export function getApiBaseUrl() {
  return BASE_URL;
}
