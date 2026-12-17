/**
 * The student dashboard used to have five sub-tabs (`/dashboard?tab=learn`…).
 * It is now one focused Today screen and each former tab has its own page, so
 * old links and bookmarks are sent there. Pure.
 */
export const DASHBOARD_TAB_KEYS = ["home", "learn", "progress", "class", "fun"] as const;
export type DashboardTabKey = (typeof DASHBOARD_TAB_KEYS)[number];
export const DEFAULT_DASHBOARD_TAB: DashboardTabKey = "home";

export function isDashboardTab(v: unknown): v is DashboardTabKey {
  return typeof v === "string" && (DASHBOARD_TAB_KEYS as readonly string[]).includes(v);
}

/** The tab a `?tab=` search param selects; anything unknown (or missing) is Today. */
export function parseDashboardTab(v: string | string[] | null | undefined): DashboardTabKey {
  const raw = Array.isArray(v) ? v[0] : v;
  const key = raw?.trim().toLowerCase();
  return isDashboardTab(key) ? key : DEFAULT_DASHBOARD_TAB;
}

/** Where each former dashboard tab lives now. Today stays plain `/dashboard`. */
export const FORMER_TAB_DESTINATIONS: Record<DashboardTabKey, string> = {
  home: "/dashboard",
  learn: "/learning",
  progress: "/progress",
  class: "/class",
  fun: "/arcade",
};

/** The page an old `/dashboard?tab=…` link should open (null: stay on Today). */
export function formerTabRedirect(v: string | string[] | null | undefined): string | null {
  const key = parseDashboardTab(v);
  return key === DEFAULT_DASHBOARD_TAB ? null : FORMER_TAB_DESTINATIONS[key];
}
