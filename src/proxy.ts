import { getSessionCookie } from "better-auth/cookies";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Not "@/server/auth": its "server-only" guard is meant for the app's bundles.
import { auth } from "@/server/auth/config";

/** The only pages a pending account may open, besides logging in and out. */
const OPEN_TO_PENDING = ["/waiting", "/profile"];

export const isOpenToPending = (pathname: string) =>
  // The landing page exactly: every path starts with "/" (#108).
  pathname === "/" ||
  OPEN_TO_PENDING.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

// proxy — lets only approved accounts into the app (AUTH-3, #108): a signed-out
// visitor goes to /login and a pending account to /waiting from every page but
// the landing (and, for a pending account, its waiting page and profile).
// The auth pages (/login, /signup, /forgot-password, /reset-password) and the
// privacy notice (NFR-5) are outside the matcher. It only redirects: pages,
// server actions and API routes check permissions themselves (NFR-4).
export const proxy = async (request: NextRequest) => {
  const { pathname } = request.nextUrl;
  if (pathname === "/") {
    return NextResponse.next();
  }
  // No session cookie: signed out, without a database read.
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (isOpenToPending(pathname)) {
    return NextResponse.next();
  }
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    // A stale or forged cookie.
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (session.user.accountStatus === "PENDING") {
    return NextResponse.redirect(new URL("/waiting", request.url));
  }
  return NextResponse.next();
};

export const config = {
  // Pages only: not the API (it answers 401 / 403 itself), the auth pages (a
  // signed-out visitor resets a password there, AUTH-2), the privacy notice
  // (NFR-5), Next's own files or static files such as images. The kitchen
  // sink is a dev-only page (404 in production) and stays open to everyone.
  matcher: [
    "/((?!api/|_next/static|_next/image|login|signup|forgot-password|reset-password|privacy|kitchen-sink|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
