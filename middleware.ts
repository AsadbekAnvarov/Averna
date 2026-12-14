import NextAuth from "next-auth";
import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { authConfig } from "@/lib/auth.config";
import { isProtectedPath } from "@/lib/route-access";
import { HTML_LANG_HEADER, LANDING_LANG_COOKIE, pickLandingLang } from "@/lib/landing-lang";

// Edge-safe NextAuth instance (no Prisma / bcrypt imported here).
const { auth } = NextAuth(authConfig);

function next(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (p !== "/" && p !== "/about" && p !== "/try" && !p.startsWith("/auth/")) return NextResponse.next();
  const headers = new Headers(req.headers);
  headers.set(HTML_LANG_HEADER, pickLandingLang(req.cookies.get(LANDING_LANG_COOKIE)?.value, req.headers.get("accept-language")));
  return NextResponse.next({ request: { headers } });
}

function toSignIn(req: NextRequest) {
  const signInUrl = new URL("/auth/signin", req.url);
  signInUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
  return NextResponse.redirect(signInUrl);
}

const authMiddleware = auth((req) => {
  const session = req.auth;
  const pathname = req.nextUrl.pathname;

  // Signed out on a private area → sign in. Public pages and unknown URLs
  // pass through (unknown ones get a real 404 from app/not-found.tsx).
  if (!session && isProtectedPath(pathname)) return toSignIn(req);

  // NOTE: We intentionally do NOT redirect authenticated users away from the
  // auth pages here. Doing so can create an infinite redirect loop
  // (ERR_TOO_MANY_REDIRECTS) whenever the Edge middleware and the server
  // components disagree about the session — e.g. a stale/expired JWT cookie
  // that middleware still reads as valid but the server `auth()` rejects.
  // The sign-in page performs its own post-login navigation, so this redirect
  // was only a minor convenience and is not needed for correctness.

  // Role-based route protection
  if (session) {
    const userRole = session.user.role;

    // Teacher routes
    if ((pathname === "/teacher" || pathname.startsWith("/teacher/")) && userRole !== "TEACHER" && userRole !== "ADMIN") {
      return NextResponse.redirect(new URL(getRoleDefaultRoute(userRole), req.url));
    }

    // Admin routes
    if ((pathname === "/admin" || pathname.startsWith("/admin/")) && userRole !== "ADMIN") {
      return NextResponse.redirect(new URL(getRoleDefaultRoute(userRole), req.url));
    }
  }

  return next(req);
});

/**
 * Wrap the NextAuth middleware so that ANY failure while resolving the session
 * (e.g. a missing NEXTAUTH_SECRET/AUTH_SECRET in production, or a token decode
 * error) does NOT crash the entire site with a 500 (MIDDLEWARE_INVOCATION_FAILED).
 * Instead we fail safe: public pages still load, and protected pages redirect to
 * sign-in. The app stays up; the fix is still to set the secret in the env.
 */
export default async function middleware(req: NextRequest, event: NextFetchEvent) {
  try {
    // NextAuth types its wrapper as a route handler; as middleware it receives
    // (and forwards) the fetch event, which is exactly what we pass.
    return await authMiddleware(req, event as unknown as Parameters<typeof authMiddleware>[1]);
  } catch (error) {
    console.error("Middleware auth error (failing safe):", error);
    return isProtectedPath(req.nextUrl.pathname) ? toSignIn(req) : next(req);
  }
}

function getRoleDefaultRoute(role: string): string {
  switch (role) {
    case "STUDENT":
      return "/dashboard";
    case "TEACHER":
      return "/teacher/dashboard";
    case "ADMIN":
      return "/admin/dashboard";
    default:
      return "/";
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.svg$).*)",
  ],
};
