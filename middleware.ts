import NextAuth from "next-auth";
import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { authConfig } from "@/lib/auth.config";
import { HTML_LANG_HEADER, LANDING_LANG_COOKIE, pickLandingLang } from "@/lib/landing-lang";

// Edge-safe NextAuth instance (no Prisma / bcrypt imported here).
const { auth } = NextAuth(authConfig);

const PUBLIC_PREFIXES = ["/auth/signin", "/auth/signup", "/auth/error", "/auth/forgot-password", "/auth/reset-password", "/auth/verify-email", "/about"];

function isPublicPath(pathname: string): boolean {
  // NOTE: the landing page "/" must be matched EXACTLY — using startsWith("/")
  // would match every path and disable auth protection for the whole app.
  // Only these versioned, non-personal files may pass through without a session.
  if (/^\/sound\/studio-v1\/(?:(?:focus|rain|ocean|night|cosmos)\.(?:mp3|ogg)|ui-(?:soft|glass|minimal)\.mp3|credits\.txt)$/.test(pathname)) return true;
  return (
    pathname === "/" || pathname === "/try" || pathname === "/opengraph-image" || pathname === "/robots.txt" || pathname === "/sitemap.xml" || pathname === "/sw.js" || pathname === "/sw-routes.js" || pathname === "/offline.html" || pathname === "/manifest.webmanifest" ||
    PUBLIC_PREFIXES.some((route) => pathname === route || pathname.startsWith(route + "/"))
  );
}

function next(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path !== "/" && path !== "/about" && path !== "/try" && !path.startsWith("/auth/")) {
    return NextResponse.next();
  }
  const headers = new Headers(req.headers);
  headers.set(HTML_LANG_HEADER, pickLandingLang(req.cookies.get(LANDING_LANG_COOKIE)?.value, req.headers.get("accept-language")));
  return NextResponse.next({ request: { headers } });
}

const authMiddleware = auth((req) => {
  const session = req.auth;
  const pathname = req.nextUrl.pathname;
  const isPublicRoute = isPublicPath(pathname);

  // If user is not authenticated and trying to access protected route
  if (!session && !isPublicRoute) {
    const signInUrl = new URL("/auth/signin", req.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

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
    if (pathname.startsWith("/teacher") && userRole !== "TEACHER" && userRole !== "ADMIN") {
      return NextResponse.redirect(new URL(getRoleDefaultRoute(userRole), req.url));
    }

    // Admin routes
    if (pathname.startsWith("/admin") && userRole !== "ADMIN") {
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
    const pathname = req.nextUrl.pathname;
    if (isPublicPath(pathname)) {
      return next(req);
    }
    const signInUrl = new URL("/auth/signin", req.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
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
