/**
 * Which URLs need a signed-in user. Pure and edge-safe (middleware.ts).
 *
 * Only the app's real private areas are listed: an unknown URL is NOT sent to
 * sign-in, it falls through to Next.js and gets an honest 404 (app/not-found.tsx).
 * tests/route-access.test.ts checks every top-level folder in app/ is either
 * listed here or public, so a new private area can't be forgotten.
 */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/learning",
  "/learning-dna",
  "/studio",
  "/coach",
  "/progress",
  "/profile",
  "/settings",
  "/messages",
  "/notifications",
  "/homework",
  "/calendar",
  "/rankings",
  "/rewards",
  "/flashcards",
  "/grammar",
  "/article",
  "/challenge",
  "/mentor",
  "/offline",
  "/teacher",
  "/admin",
  "/billing",
  "/certificate",
  "/checkin",
  "/materials",
  "/schedule",
  "/study",
  "/tutoring",
  "/class",
  "/arcade",
] as const;

/** Top-level app/ folders that are public (or not pages). */
export const PUBLIC_APP_FOLDERS = ["about", "auth", "api"] as const;

const matches = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(prefix + "/");

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => matches(pathname, p));
}
