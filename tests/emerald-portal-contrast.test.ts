// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../app/emerald-portal.css", import.meta.url), "utf-8");
const blocks = [
  ...css.matchAll(/(?:^|\n)(?:html[^\n]+ )?body:has\(\[data-emerald-portal\]\) \{([^}]+)\}/g),
];

type Palette = Record<string, string>;

function luminance(value: string) {
  const hex = value.replace(/^#/, "");
  const full = hex.length === 3 ? [...hex].map(c => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map(i => {
    const n = parseInt(full.slice(i, i + 2), 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(first: string, second: string) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

describe("Averna study palette", () => {
  const modes = ["dark", "light", "high contrast dark", "high contrast light"] as const;
  it.each(modes.map((mode, index) => [mode, index] as const))("has readable copy and action labels in %s", (_mode, index) => {
    const palette = Object.fromEntries([...blocks[index][1].matchAll(/--emerald-([\w-]+):\s*(#[a-f\d]+);/gi)]
      .map(([, key, value]) => [key, value])) as Palette;
    for (const fill of ["canvas", "surface", "raised", "rail"]) {
      expect(ratio(palette.ink, palette[fill])).toBeGreaterThanOrEqual(7);
      expect(ratio(palette.muted, palette[fill])).toBeGreaterThanOrEqual(4.5);
      expect(ratio(palette.accent, palette[fill])).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(palette["on-accent"], palette.accent)).toBeGreaterThanOrEqual(4.5);
  });
  it("keeps lime highlighting scoped and does not add a glow to the wordmark", () => {
    expect(css).toContain("body:has([data-emerald-portal]) .emerald-wordmark");
    expect(css).toContain("text-shadow: none");
    expect(css).toContain(":not(:has(.exam-shell, .mock-cdi))");
  });
});
