import "server-only";

/** Remembers which of the merchant's applications the dashboard shows.
    Chosen on /mes-applications after every sign-in, cleared at sign-in and
    sign-out, and kept only for the browser session. */
export const ACTIVE_APPLICATION_COOKIE = "kusa_active_application";

/** Where the merchant picks (or creates) the application to manage. */
export const APPLICATION_PICKER = "/mes-applications";

export const activeApplicationCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/** Only dashboard paths are accepted as a destination after picking an app. */
export function dashboardDestination(next: string | null | undefined) {
  return next && next.startsWith("/tableau-de-bord") && !next.startsWith("//") ? next : "/tableau-de-bord";
}
