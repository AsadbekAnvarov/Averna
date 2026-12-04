import { ImageResponse } from "next/og";

export const runtime = "edge";

/**
 * Generates a branded, shareable Averna Band / Achievement card using Next's
 * built-in OG image renderer (zero external deps):
 * - Default (1200x630): landscape card for link previews & saving
 * - ?format=story (1080x1920): vertical 9:16 "Averna Band Card" for Instagram Stories & Telegram
 *
 * Example: /api/og/achievement?name=Ali&level=6&title=Expert&points=2450&streak=12&band=7.5&format=story
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clean = (v: string | null, fallback: string, max = 40) =>
    (v ?? fallback).slice(0, max);

  const name = clean(searchParams.get("name"), "Averna Student", 28);
  const level = clean(searchParams.get("level"), "1", 3);
  const title = clean(searchParams.get("title"), "Rookie", 20);
  const points = clean(searchParams.get("points"), "0", 12);
  const streak = clean(searchParams.get("streak"), "0", 6);
  const band = clean(searchParams.get("band"), "", 10);
  const isStory = searchParams.get("format") === "story";

  if (isStory) {
    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            background: "linear-gradient(160deg, #04070d 0%, #071915 50%, #050a14 100%)",
            color: "white",
            padding: "110px 76px",
            fontFamily: "sans-serif",
          }}
        >
          {/* Top Brand */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "14px 32px",
                borderRadius: 999,
                border: "2px solid rgba(250, 204, 21, 0.45)",
                background: "rgba(250, 204, 21, 0.1)",
                color: "#facc15",
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: 5,
              }}
            >
              AVERNA · IELTS
            </div>
          </div>

          {/* Center Hero */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
            {/* Medallion */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: 360,
                height: 360,
                borderRadius: 360,
                border: "14px solid rgba(16, 185, 129, 0.7)",
                background: "rgba(16, 185, 129, 0.08)",
              }}
            >
              <div style={{ display: "flex", fontSize: 156, fontWeight: 800, color: "#34d399", lineHeight: 1 }}>
                {band || level}
              </div>
              <div style={{ display: "flex", fontSize: 30, color: "#facc15", marginTop: 12, letterSpacing: 5, fontWeight: 700 }}>
                {band ? "TARGET BAND" : "LEVEL"}
              </div>
            </div>

            <div style={{ display: "flex", fontSize: 38, color: "#9fb3c8", marginTop: 48 }}>{title}</div>
            <div style={{ display: "flex", fontSize: 78, fontWeight: 800, marginTop: 10, textAlign: "center" }}>{name}</div>

            {/* Stats grid */}
            <div style={{ display: "flex", width: "100%", justifyContent: "center", marginTop: 64, gap: 28 }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  flex: 1,
                  padding: "32px 24px",
                  borderRadius: 32,
                  border: "2px solid rgba(255,255,255,0.1)",
                  background: "rgba(255,255,255,0.04)",
                }}
              >
                <div style={{ display: "flex", fontSize: 64, fontWeight: 800, color: "#34d399" }}>{points}</div>
                <div style={{ display: "flex", fontSize: 26, color: "#9fb3c8", marginTop: 6 }}>POINTS</div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  flex: 1,
                  padding: "32px 24px",
                  borderRadius: 32,
                  border: "2px solid rgba(255,255,255,0.1)",
                  background: "rgba(255,255,255,0.04)",
                }}
              >
                <div style={{ display: "flex", fontSize: 64, fontWeight: 800, color: "#facc15" }}>{streak}d</div>
                <div style={{ display: "flex", fontSize: 26, color: "#9fb3c8", marginTop: 6 }}>STREAK</div>
              </div>
              {band && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    flex: 1,
                    padding: "32px 24px",
                    borderRadius: 32,
                    border: "2px solid rgba(255,255,255,0.1)",
                    background: "rgba(255,255,255,0.04)",
                  }}
                >
                  <div style={{ display: "flex", fontSize: 64, fontWeight: 800, color: "#5eead4" }}>L{level}</div>
                  <div style={{ display: "flex", fontSize: 26, color: "#9fb3c8", marginTop: 6 }}>LEVEL</div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: "#34d399", letterSpacing: 2 }}>
              averna.uz
            </div>
            <div style={{ display: "flex", fontSize: 24, color: "#8a9bb0", marginTop: 8 }}>
              Averna Learning Centre · Fergana
            </div>
          </div>
        </div>
      ),
      { width: 1080, height: 1920 }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #04070d 0%, #08131a 55%, #0a0f1e 100%)",
          color: "white",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              width: 52,
              height: 52,
              borderRadius: 14,
              background: "#34d399",
              color: "#04070d",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 18,
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            A
          </div>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: 3 }}>AVERNA</div>
        </div>

        {/* Center */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: 260,
              height: 260,
              borderRadius: 260,
              border: "12px solid rgba(52, 211, 153, 0.55)",
              background: "rgba(52, 211, 153, 0.08)",
              marginRight: 56,
            }}
          >
            <div style={{ display: "flex", fontSize: 128, fontWeight: 800, color: "#34d399", lineHeight: 1 }}>
              {level}
            </div>
            <div style={{ display: "flex", fontSize: 26, color: "#facc15", marginTop: 6, letterSpacing: 4 }}>LEVEL</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 36, color: "#9fb3c8" }}>{title}</div>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 800, marginTop: 2 }}>{name}</div>
            <div style={{ display: "flex", marginTop: 30 }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "16px 30px",
                  borderRadius: 22,
                  background: "rgba(255,255,255,0.06)",
                  marginRight: 22,
                }}
              >
                <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#34d399" }}>{points}</div>
                <div style={{ display: "flex", fontSize: 22, color: "#9fb3c8" }}>points</div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "16px 30px",
                  borderRadius: 22,
                  background: "rgba(255,255,255,0.06)",
                }}
              >
                <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#facc15" }}>{streak}</div>
                <div style={{ display: "flex", fontSize: 22, color: "#9fb3c8" }}>day streak</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", fontSize: 26, color: "#7a8ba0" }}>
          My IELTS journey on Averna Learning Centre · averna.uz
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
