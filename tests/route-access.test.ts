// @vitest-environment node
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isProtectedPath, PROTECTED_PREFIXES, PUBLIC_APP_FOLDERS } from "@/lib/route-access";

describe("route access (middleware)", () => {
  it("protects the private areas and their sub-pages", () => {
    for (const p of ["/dashboard", "/learning/reading/abc", "/settings", "/admin/users", "/teacher/dashboard", "/learning-dna"]) {
      expect(isProtectedPath(p), p).toBe(true);
    }
  });

  it("leaves public pages and unknown URLs alone (they get a real 404)", () => {
    for (const p of ["/", "/about", "/auth/signin", "/does-not-exist", "/dashboardx", "/learn", "/robots.txt"]) {
      expect(isProtectedPath(p), p).toBe(false);
    }
  });

  it("covers every top-level app/ folder that is not public", () => {
    const app = join(process.cwd(), "app");
    const folders = readdirSync(app).filter((f) => statSync(join(app, f)).isDirectory() && !f.startsWith("(") && !f.startsWith("_"));
    const listed = new Set(PROTECTED_PREFIXES.map((p) => p.slice(1).split("/")[0]));
    const missing = folders.filter((f) => !listed.has(f) && !(PUBLIC_APP_FOLDERS as readonly string[]).includes(f));
    expect(missing).toEqual([]);
  });
});
