import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ferganaMinutes, formatLobbyWait, lobbyState } from "@/lib/speaking/lobby";

// Fergana is UTC+5 all year: 19:00 local = 14:00 UTC.
const at = (utcH: number, utcM = 0) => new Date(Date.UTC(2026, 11, 17, utcH, utcM));

describe("Daily Speaking Lobby (19:00–21:00 Fergana)", () => {
  it.each([
    [13, 59, false, 1],
    [14, 0, true, 120],
    [15, 30, true, 30],
    [15, 59, true, 1],
    [16, 0, false, 22 * 60],
    [0, 0, false, 14 * 60],
  ])("at %i:%i UTC open=%s, %i min to the next change", (h, m, open, minutes) => {
    expect(lobbyState(at(h, m))).toEqual({ open, minutes });
  });

  it("always counts between 1 minute and a day to the next change", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 24 * 60 - 1 }), (min) => {
        const s = lobbyState(at(0, min));
        expect(s.minutes).toBeGreaterThanOrEqual(1);
        expect(s.minutes).toBeLessThanOrEqual(24 * 60);
        expect(ferganaMinutes(at(0, min))).toBe((min + 300) % 1440);
      })
    );
  });

  it("formats the wait", () => {
    expect(formatLobbyWait(45)).toBe("45m");
    expect(formatLobbyWait(125)).toBe("2h 05m");
  });
});
