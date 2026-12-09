import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// A quick redirect for visitors with no session cookie. It does not validate the cookie:
// `requireRole` does the real check next to the data.
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  return NextResponse.redirect(new URL("/sign-in", request.url));
}

export const config = {
  matcher: ["/account/:path*", "/staff/:path*", "/admin/:path*"],
};
