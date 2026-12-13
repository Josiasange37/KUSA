"use client";

import type { ApiErrorBody } from "@/lib/backend/types";

/* Browser calls to the Django Ninja API. /api/v1 is rewritten to Django by
   next.config.ts, so the session cookie is sent automatically; writes also
   carry the CSRF token Django stores in a readable cookie. */

const CSRF_COOKIE = "kusa_csrftoken";

function readCookie(name: string) {
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) return decodeURIComponent(trimmed.slice(prefix.length));
  }
  return null;
}

async function csrfToken() {
  const existing = readCookie(CSRF_COOKIE);
  if (existing) return existing;
  const response = await fetch("/api/v1/auth/csrf", { credentials: "same-origin" });
  const body = await response.json().catch(() => null);
  return (body?.data?.token as string | undefined) ?? readCookie(CSRF_COOKIE);
}

export type ClientResult<T> = { ok: true; data: T } | { ok: false; status: number; error: ApiErrorBody };

export async function api<T>(path: string, init: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown } = {}): Promise<ClientResult<T>> {
  const method = init.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET") {
    const token = await csrfToken();
    if (token) headers["X-CSRFToken"] = token;
  }
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers,
    credentials: "same-origin",
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    return { ok: false, status: response.status, error: payload?.error ?? { code: "request_error", message: `HTTP ${response.status}` } };
  }
  return { ok: true, data: payload as T };
}
