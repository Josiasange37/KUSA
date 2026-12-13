import "server-only";

/** Remembers which of the merchant's applications the dashboard shows. */
export const ACTIVE_APPLICATION_COOKIE = "kusa_active_application";

export const activeApplicationCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};
