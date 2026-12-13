import * as Sentry from "@sentry/nextjs";
import { privateDataCollection, tracesSampleRate } from "@/lib/sentry-options";

// Server and edge error reporting. Off unless SENTRY_DSN is set.
export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  if (process.env.NEXT_RUNTIME !== "nodejs" && process.env.NEXT_RUNTIME !== "edge") return;
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV,
    release: process.env.SENTRY_RELEASE || undefined,
    tracesSampleRate: tracesSampleRate(process.env.SENTRY_TRACES_SAMPLE_RATE),
    // Never attach cookies, headers, IP addresses or user details to events.
    dataCollection: privateDataCollection,
  });
}

// Reports errors thrown while rendering Server Components, route handlers and
// server actions. A no-op when Sentry was not initialised.
export const onRequestError = Sentry.captureRequestError;
