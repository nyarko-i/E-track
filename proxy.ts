import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Proxy runs at the edge on every request — used for routing decisions only.
// Actual security checks live in each individual route handler and page.
// See: CVE-2025-29927 — middleware/proxy alone is not a security boundary.

// Routes that are accessible without a session cookie.
const publicPaths = ["/login", "/api/auth"]

// The session cookie name used by Auth.js v5.
const SESSION_COOKIE = "authjs.session-token"

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public paths and cron through unconditionally.
  if (
    publicPaths.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/api/cron")
  ) {
    return NextResponse.next()
  }

  // Allow Next.js internals and static assets through.
  if (
  pathname.startsWith("/_next") ||
  pathname.startsWith("/favicon.ico") ||
  pathname.startsWith("/public") ||
  pathname === "/logo.png"
) {
  return NextResponse.next()
}

  const sessionCookie = request.cookies.get(SESSION_COOKIE)?.value

  // No session cookie — redirect page requests to login,
  // return 401 for API requests.
  if (!sessionCookie) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "Unauthorised" }, { status: 401 })
    }
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}