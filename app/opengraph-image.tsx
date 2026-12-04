import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * Share card for averna.uz (and every page without its own): the gold Averna
 * mark, the name and the promise, on the app's deep night background.
 * Built once at build time.
 */
export const alt = "Averna Learning Centre — IELTS preparation in Fergana";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public", "logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "radial-gradient(circle at 85% 15%, #0f3d2e 0%, #04070d 55%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={96} height={96} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: -1 }}>Averna</div>
            <div style={{ fontSize: 26, color: "#d4af37" }}>Learning Centre · Fergana</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 980 }}>
            Reach your target IELTS band
          </div>
          <div style={{ fontSize: 30, color: "#cbd5e1", maxWidth: 980 }}>
            Band 8.0+ teachers · AI-checked Writing & Speaking · Real CD-style mock tests
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 28 }}>
          <div style={{ display: "flex", padding: "12px 28px", borderRadius: 999, background: "#10b981", color: "#04120c", fontWeight: 700 }}>
            First lesson is free
          </div>
          <div style={{ color: "#94a3b8" }}>averna.uz</div>
        </div>
      </div>
    ),
    size
  );
}
