// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("app/globals.css", "utf8");
const rule = (selector: string) => {
  const at = css.indexOf(`${selector} {`);
  return at < 0 ? "" : css.slice(at, css.indexOf("}", at) + 1);
};

describe("page transition never traps full-screen exams under the sidebar", () => {
  it("fades in with fill mode backwards (no lasting stacking context)", () => {
    const enter = rule(".page-enter");
    expect(enter).toMatch(/animation:\s*av-page-enter\s+\d+ms\s+[\w-]+\s+backwards;/);
    expect(enter).not.toMatch(/\b(both|forwards)\b/);
  });

  it("skips the fade on pages that render an exam shell", () => {
    expect(css).toContain(".page-enter:has(.exam-shell, .mock-cdi) { animation: none; }");
  });

  it("keeps exam shells above the sidebar", () => {
    const shell = readFileSync("components/exam/exam-shell.tsx", "utf8");
    const sidebar = readFileSync("components/layout/app-sidebar.tsx", "utf8");
    expect(shell).toContain("exam-shell fixed inset-0 z-[70]");
    expect(sidebar).toContain("lg:z-40");
  });
});
