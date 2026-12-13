import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "kusa_session";
const DEMO_COOKIE = "kusa_demo";
const djangoApiUrl = (process.env.DJANGO_API_URL ?? "").replace(/\/$/, "");
const PROTECTED = ["/tableau-de-bord", "/mes-applications"];
const AUTH_PAGES = ["/connexion", "/inscription"];

/** Ask Django whether the session cookie still belongs to a signed-in user. */
async function sessionIsValid(session: string) {
  try {
    const response = await fetch(`${djangoApiUrl}/api/v1/auth/me`, {
      headers: { Cookie: `${SESSION_COOKIE}=${session}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (response.status === 401 || response.status === 403) return false;
    return response.ok ? true : null;
  } catch {
    return null; // Backend unreachable: let the page decide.
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED.some((p) => path.startsWith(p));
  const isAuthPage = AUTH_PAGES.some((p) => path.startsWith(p));

  if (djangoApiUrl) {
    const session = request.cookies.get(SESSION_COOKIE)?.value;
    // Protected pages only need a cookie here; the dashboard validates it with
    // Django and sends a stale session back to /connexion.
    if (!session && isProtected) {
      const to = new URL("/connexion", request.url);
      to.searchParams.set("suite", path + request.nextUrl.search);
      return NextResponse.redirect(to);
    }
    // On the sign-in pages a cookie is checked before skipping the form, so a
    // stale session is cleared instead of bouncing between the two pages.
    if (session && isAuthPage && !request.nextUrl.searchParams.has("oubli")) {
      const valid = await sessionIsValid(session);
      if (valid) return NextResponse.redirect(new URL("/tableau-de-bord", request.url));
      if (valid === false) {
        const response = NextResponse.next({ request });
        response.cookies.delete(SESSION_COOKIE);
        return response;
      }
    }
    return NextResponse.next({ request });
  }

  // Local demo mode, without a backend.
  const signedIn = process.env.NODE_ENV !== "production" && Boolean(request.cookies.get(DEMO_COOKIE)?.value);
  if (!signedIn && isProtected) {
    const to = new URL("/connexion", request.url);
    to.searchParams.set("suite", path + request.nextUrl.search);
    return NextResponse.redirect(to);
  }
  if (signedIn && isAuthPage && !request.nextUrl.searchParams.has("oubli")) {
    return NextResponse.redirect(new URL("/tableau-de-bord", request.url));
  }
  return NextResponse.next({ request });
}

export const config = {
  matcher: ["/tableau-de-bord/:path*", "/mes-applications", "/connexion", "/inscription"],
};
