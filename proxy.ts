import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Proxy runs at the edge on every request — used for routing decisions only.
// Actual security checks live in each individual route handler and page.

const publicPaths = ["/login", "/api/auth", "/api/cron"]

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow Next.js internals and static assets through unconditionally.
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/public")
  ) {
    return NextResponse.next()
  }

  // Allow public paths through unconditionally.
  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Check for any NextAuth session cookie — name varies by environment.
  // Production uses __Secure- prefix, development does not.
  const cookies = request.cookies
  const hasSession =
    cookies.has("authjs.session-token") ||
    cookies.has("__Secure-authjs.session-token")

  if (!hasSession) {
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
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.svg|.*\\.ico|.*\\.webp).*)",
  ],
}