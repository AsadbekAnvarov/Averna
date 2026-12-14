import { describe, expect, it } from "vitest";
import { alignedTokens, makeAlignment, timeLabel } from "@/lib/speaking/playback";

const transcript = "Hello,   world!";
const words = [{ word: " hello", start: 0.25, end: 0.8 }, { word: "world", start: 1.4, end: 2.3 }];
const durationMs = 2400;
const recording = { transcript, durationMs, metrics: { wordTimes: makeAlignment(transcript, words, durationMs) } };

describe("Speaking playback", () => {
  it("keeps genuine timing, gaps, punctuation, and pauses", () => {
    expect(alignedTokens(transcript, recording)).toEqual([
      { text: "Hello,", gap: "   ", startMs: 250, endMs: 800 },
      { text: "world!", gap: "", startMs: 1400, endMs: 2300 },
    ]);
    expect(timeLabel(62.4)).toBe("1:02");
  });
  it("does not synthesize timestamps for edited, typed, or older answers", () => {
    expect(alignedTokens(transcript)).toEqual([]);
    expect(alignedTokens(transcript, { ...recording, metrics: {} })).toEqual([]);
    expect(alignedTokens("Changed answer", recording)).toEqual([]);
    expect(makeAlignment("Other words", words, durationMs)).toBeNull();
    expect(makeAlignment(transcript, [], durationMs)).toBeNull();
  });
  it("drops malformed or overlapping alignment rather than shifting words", () => {
    expect(makeAlignment(transcript, [words[0], { ...words[1], start: 0.6 }], durationMs)).toBeNull();
    expect(makeAlignment(transcript, [words[0], { ...words[1], end: NaN }], durationMs)).toBeNull();
    expect(alignedTokens(transcript, { ...recording, durationMs: 2000 })).toEqual([]);
    expect(alignedTokens(transcript, { ...recording, metrics: { wordTimes: [null, {}] } })).toEqual([]);
  });
});
