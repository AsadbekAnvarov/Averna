/**
 * The student dashboard is one focused Today screen. Its former sub-tabs
 * (`/dashboard?tab=…`) have their own pages now, and old links are redirected
 * there (lib/dashboard/tabs.ts + app/dashboard/page.tsx).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  DASHBOARD_TAB_KEYS,
  DEFAULT_DASHBOARD_TAB,
  FORMER_TAB_DESTINATIONS,
  formerTabRedirect,
  parseDashboardTab,
} from "@/lib/dashboard/tabs";

const routeExists = (href: string) => existsSync(join("app", ...href.split("/").filter(Boolean), "page.tsx"));

describe("parseDashboardTab", () => {
  it("always returns a known tab key, whatever the param", () => {
    const param = fc.oneof(fc.string(), fc.array(fc.string()), fc.constant(undefined), fc.constant(null));
    fc.assert(
      fc.property(param, (v) => {
        expect(DASHBOARD_TAB_KEYS).toContain(parseDashboardTab(v));
      })
    );
  });

  it("ignores case and surrounding whitespace", () => {
    expect(parseDashboardTab(" Learn ")).toBe("learn");
    expect(parseDashboardTab(["FUN", "home"])).toBe("fun");
  });

  it("falls back to Today", () => {
    expect(DEFAULT_DASHBOARD_TAB).toBe("home");
    expect(parseDashboardTab(undefined)).toBe("home");
    expect(parseDashboardTab("nope")).toBe("home");
  });
});

describe("old dashboard tab links", () => {
  it.each([
    ["learn", "/learning"],
    ["progress", "/progress"],
    ["class", "/class"],
    ["fun", "/arcade"],
  ])("?tab=%s goes to %s, an existing page", (tab, destination) => {
    expect(formerTabRedirect(tab)).toBe(destination);
    expect(routeExists(destination)).toBe(true);
  });

  it("keeps Today (and anything unknown) on /dashboard", () => {
    expect(formerTabRedirect(undefined)).toBeNull();
    expect(formerTabRedirect("home")).toBeNull();
    expect(formerTabRedirect("nope")).toBeNull();
    expect(FORMER_TAB_DESTINATIONS.home).toBe("/dashboard");
  });

  it("is applied by the dashboard page, which renders only Today", () => {
    const page = readFileSync("app/dashboard/page.tsx", "utf8");
    expect(page).toContain("formerTabRedirect(searchParams.tab)");
    expect(page).toContain("<HomeTab");
    expect(page).not.toMatch(/LearnTab|ProgressTab|ClassTab|PlayTab/);
    expect(readFileSync("app/dashboard/layout.tsx", "utf8")).not.toContain("DashboardTabs");
  });

  it("moves the Class and Play panels to their own pages", () => {
    expect(readFileSync("app/class/page.tsx", "utf8")).toContain("<ClassTab");
    expect(readFileSync("app/arcade/page.tsx", "utf8")).toContain("<PlayTab");
  });
});
