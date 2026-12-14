import type { TimedWord } from "./metrics";

export type Cue = { startMs: number; endMs: number };
export type TimedToken = Cue & { text: string; gap: string };
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Store real word times only. Never infer an even distribution from duration or word count. */
export function makeAlignment(text: string, words: TimedWord[], durationMs: number): Cue[] | null {
  if (!Number.isSafeInteger(durationMs) || durationMs <= 0) return null;
  const tokens = text.match(/\S+/gu) ?? [];
  if (!tokens.length || words.length !== tokens.length || tokens.length > 700) return null;
  const result: Cue[] = [];
  for (const [i, token] of tokens.entries()) {
    const word = words[i];
    if (!word || typeof word.word !== "string" || !key(token) || key(token) !== key(word.word)) return null;
    if (!Number.isFinite(word.start) || !Number.isFinite(word.end) || word.start < 0) return null;
    const startMs = Math.round(word.start * 1000);
    const endMs = Math.min(durationMs, Math.round(word.end * 1000));
    if (!Number.isSafeInteger(startMs) || !Number.isSafeInteger(endMs) || startMs < 0 ||
        startMs < (result[i - 1]?.endMs ?? 0) || endMs <= startMs) return null;
    result.push({ startMs, endMs });
  }
  return result;
}

/** A retake or an edited transcript invalidates the alignment. Legacy recordings remain playable. */
export function alignedTokens(text: string, recording?: { transcript: string; metrics: unknown; durationMs: number }): TimedToken[] {
  if (!recording || !Number.isSafeInteger(recording.durationMs) || recording.durationMs <= 0 ||
      recording.transcript.trim() !== text || !recording.metrics || typeof recording.metrics !== "object") return [];
  const cues: unknown = (recording.metrics as { wordTimes?: unknown }).wordTimes;
  if (!Array.isArray(cues) || !cues.length || cues.length > 700) return [];
  const tokens = [...text.matchAll(/(\S+)(\s*)/gu)];
  if (tokens.length !== cues.length) return [];
  const out: TimedToken[] = [];
  for (const [index, m] of tokens.entries()) {
    const point = cues[index];
    if (!point || !Number.isSafeInteger(point.startMs) || !Number.isSafeInteger(point.endMs) ||
      point.startMs < (out[index - 1]?.endMs ?? 0) || point.endMs <= point.startMs || point.endMs > recording.durationMs) return [];
    out.push({ text: m[1], gap: m[2], startMs: point.startMs, endMs: point.endMs });
  }
  return out;
}

export function timeLabel(sec: number) {
  const s = Math.floor(Math.max(0, sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
