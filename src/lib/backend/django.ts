import "server-only";
import { cookies, headers } from "next/headers";
import type { ApiErrorBody } from "@/lib/backend/types";

/* Server-side client for the Django Ninja API.

   The browser reaches Django through the /api/v1 rewrite in next.config.ts, so
   Django's session and CSRF cookies live on this site's domain. Server
   Components and Server Actions forward those same cookies here. */

export const SESSION_COOKIE = "kusa_session";
export const CSRF_COOKIE = "kusa_csrftoken";
const FORWARDED_COOKIES = [SESSION_COOKIE, CSRF_COOKIE] as const;
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const apiUrl = () => (process.env.DJANGO_API_URL ?? "").replace(/\/$/, "");
const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export function isBackendConfigured() {
  return Boolean(apiUrl());
}

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ApiErrorBody };

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Copy Django's Set-Cookie headers to the browser. Server Actions only. */
  persistCookies?: boolean;
};

type ParsedCookie = {
  name: string;
  value: string;
  maxAge?: number;
  expires?: Date;
  path?: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite?: "lax" | "strict" | "none";
};

function parseSetCookie(header: string): ParsedCookie | null {
  const [pair, ...attributes] = header.split(";").map((part) => part.trim());
  const eq = pair.indexOf("=");
  if (eq < 1) return null;
  const cookie: ParsedCookie = {
    name: pair.slice(0, eq),
    value: pair.slice(eq + 1).replace(/^"(.*)"$/, "$1"),
    httpOnly: false,
    secure: false,
  };
  for (const attribute of attributes) {
    const [rawKey, ...rest] = attribute.split("=");
    const key = rawKey.toLowerCase();
    const value = rest.join("=");
    if (key === "max-age") cookie.maxAge = Number(value);
    else if (key === "expires") cookie.expires = new Date(value);
    else if (key === "path") cookie.path = value;
    else if (key === "httponly") cookie.httpOnly = true;
    else if (key === "secure") cookie.secure = true;
    else if (key === "samesite") cookie.sameSite = value.toLowerCase() as ParsedCookie["sameSite"];
  }
  return cookie;
}

function djangoCookies(response: Response) {
  return response.headers
    .getSetCookie()
    .map(parseSetCookie)
    .filter((cookie): cookie is ParsedCookie => Boolean(cookie && (FORWARDED_COOKIES as readonly string[]).includes(cookie.name)));
}

async function persist(found: ParsedCookie[]) {
  const jar = await cookies();
  for (const { name, value, maxAge, ...options } of found) {
    if (!value || maxAge === 0) jar.delete(name);
    else jar.set(name, value, { ...options, maxAge });
  }
}

/* The visitor's address, from a source the visitor cannot write.
   Vercel overwrites x-vercel-forwarded-for and x-real-ip on every request.
   Behind our own proxy, the trusted entry is the rightmost one in
   X-Forwarded-For (the one that proxy appended); the leftmost entry is
   whatever the client sent and must never be used for rate limiting. */
async function clientAddress() {
  const h = await headers();
  const platform = h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim();
  if (platform) return platform;
  const chain = h.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  return chain?.length ? chain[chain.length - 1] : null;
}

/** Fetch a CSRF cookie for a client that has none yet (first write of a visit). */
async function fetchCsrf(sent: Map<string, string>, persistCookies: boolean) {
  const cookieHeader = [...sent].map(([name, value]) => `${name}=${value}`).join("; ");
  const response = await fetch(`${apiUrl()}/api/v1/auth/csrf`, {
    headers: cookieHeader ? { Cookie: cookieHeader, Accept: "application/json" } : { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const found = djangoCookies(response);
  if (persistCookies) await persist(found);
  return found.find((cookie) => cookie.name === CSRF_COOKIE)?.value ?? null;
}

export async function django<T>(path: string, { method = "GET", body, persistCookies = false }: Options = {}): Promise<ApiResult<T>> {
  if (!isBackendConfigured()) {
    return { ok: false, status: 503, error: { code: "backend_unavailable", message: "The KUSA backend is not configured." } };
  }

  const jar = await cookies();
  const sent = new Map<string, string>();
  for (const name of FORWARDED_COOKIES) {
    const value = jar.get(name)?.value;
    if (value) sent.set(name, value);
  }

  const requestHeaders = new Headers({ Accept: "application/json" });
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  const address = await clientAddress();
  if (address) requestHeaders.set("X-Forwarded-For", address);

  try {
    if (UNSAFE_METHODS.has(method)) {
      // Django checks the origin and a double-submitted CSRF token on session writes.
      requestHeaders.set("Origin", siteUrl());
      requestHeaders.set("Referer", `${siteUrl()}/`);
      if (!sent.has(CSRF_COOKIE)) {
        const token = await fetchCsrf(sent, persistCookies);
        if (token) sent.set(CSRF_COOKIE, token);
      }
      const csrf = sent.get(CSRF_COOKIE);
      if (csrf) requestHeaders.set("X-CSRFToken", csrf);
    }
    if (sent.size) requestHeaders.set("Cookie", [...sent].map(([name, value]) => `${name}=${value}`).join("; "));

    const response = await fetch(`${apiUrl()}/api/v1${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    if (persistCookies) await persist(djangoCookies(response));

    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const error = (payload as { error?: ApiErrorBody } | null)?.error;
      return { ok: false, status: response.status, error: error ?? { code: "request_error", message: `HTTP ${response.status}` } };
    }
    return { ok: true, status: response.status, data: payload as T };
  } catch {
    return { ok: false, status: 503, error: { code: "backend_unreachable", message: "The KUSA backend could not be reached." } };
  }
}

/** True when the browser holds a Django session cookie. Cheap: no request is made. */
export async function hasSessionCookie() {
  return Boolean((await cookies()).get(SESSION_COOKIE)?.value);
}
