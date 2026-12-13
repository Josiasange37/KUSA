// Shared by the browser (instrumentation-client.ts) and the server and edge
// runtimes (instrumentation.ts). Sentry only starts when a DSN is set.

const DEFAULT_TRACES_SAMPLE_RATE = 0.1;

/** Parses a 0–1 sample rate from the environment, falling back to 0.1. */
export function tracesSampleRate(value: string | undefined): number {
  if (!value?.trim()) return DEFAULT_TRACES_SAMPLE_RATE;
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : DEFAULT_TRACES_SAMPLE_RATE;
}

/**
 * The SDK's `dataCollection` option (v11 replaced `sendDefaultPii` with it, and
 * its defaults collect everything). Equivalent to `sendDefaultPii: false` and
 * stricter: no user details or IP, no cookies, headers or bodies, and no query
 * strings, which carry password-reset tokens on /connexion.
 */
export const privateDataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
};
