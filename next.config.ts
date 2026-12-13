import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const djangoApiUrl = (process.env.DJANGO_API_URL ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // The Django Ninja API is served from this site's own /api/v1, so Django's
  // session and CSRF cookies are first-party for the browser and readable by
  // Server Components.
  async rewrites() {
    if (!djangoApiUrl) return [];
    return [{ source: "/api/v1/:path*", destination: `${djangoApiUrl}/api/v1/:path*` }];
  },
};

// Source maps go to Sentry only when all three are set (in CI or on Vercel).
// Without them the build stays silent and sends nothing to Sentry.
const uploadToSentry = Boolean(process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT);

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !uploadToSentry,
  telemetry: false,
  sourcemaps: { upload: uploadToSentry, injectDebugIds: uploadToSentry },
  release: { create: uploadToSentry },
  widenClientFileUpload: uploadToSentry,
});
