import * as Sentry from "@sentry/nextjs";
import { privateDataCollection, tracesSampleRate } from "@/lib/sentry-options";

// Browser error reporting. Off unless NEXT_PUBLIC_SENTRY_DSN is set at build
// time. No session replay: it would record what visitors type and see.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
    tracesSampleRate: tracesSampleRate(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE),
    dataCollection: privateDataCollection,
  });
}

// Traces client-side navigations. A no-op when Sentry was not initialised.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
