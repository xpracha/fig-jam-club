import { getSessionCookie } from "better-auth/cookies";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Not "@/server/auth": its "server-only" guard is meant for the app's bundles.
import { auth } from "@/server/auth/config";

/** The only pages a pending account may open, besides logging in and out. */
const OPEN_TO_PENDING = ["/waiting", "/profile"];

export const isOpenToPending = (pathname: string) =>
  OPEN_TO_PENDING.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

// proxy — sends a pending account to the waiting page from every other page
// (AUTH-3). It only redirects: pages, server actions and API routes check
// permissions themselves, and getCurrentUser gives a pending account none (NFR-4).
export const proxy = async (request: NextRequest) => {
  // Signed-out visitors cost no database read.
  if (isOpenToPending(request.nextUrl.pathname) || !getSessionCookie(request)) {
    return NextResponse.next();
  }
  const session = await auth.api.getSession({ headers: request.headers });
  if (session?.user.accountStatus === "PENDING") {
    return NextResponse.redirect(new URL("/waiting", request.url));
  }
  return NextResponse.next();
};

export const config = {
  // Pages only: not the API (it answers 401 / 403 itself), the auth pages,
  // Next's own files or static files such as images.
  matcher: [
    "/((?!api/|_next/static|_next/image|login|signup|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
