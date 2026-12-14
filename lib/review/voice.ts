/** Private feedback is opt-in and independent of the band, AI assessment and notifications. */
export const MAX_VOICE_BYTES = 256 * 1024;
export const MAX_EXCERPT = 240;
export const VOICE_TYPES = ["audio/webm", "audio/mp4", "audio/ogg"];

export type VoiceAnchor =
  | { kind: "writing"; start: number; end: number; quote: string }
  | { kind: "speaking"; index: number; question: string; second: number };
export type VoiceInfo = { id: string; anchor: VoiceAnchor; expiresAt: string; canDelete: boolean };
export type VoiceQuestion = { index: number; question: string; durationMs: number };
export type VoiceProps = { testId: string; staff?: boolean; essay?: string; questions?: VoiceQuestion[] };

export function writingAnchor(essay: string, start: number, end: number): VoiceAnchor | null {
  // HTMLTextAreaElement selectionStart is measured in UTF-16 units after newline normalization.
  const text = essay.replace(/\r\n?/g, "\n");
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end <= start || end > text.length || end - start > MAX_EXCERPT) return null;
  const quote = text.slice(start, end).trim();
  if (!quote || /[\uD800-\uDFFF]/u.test(quote)) return null;
  return { kind: "writing", start, end, quote };
}

export function speakingAnchor(q: VoiceQuestion, second: number): VoiceAnchor | null {
  if (!Number.isSafeInteger(q.index) || q.index < 0 || !Number.isSafeInteger(q.durationMs) ||
      !Number.isSafeInteger(second) || second < 0 || second * 1000 >= q.durationMs) return null;
  return { kind: "speaking", index: q.index, question: q.question.slice(0, 240), second };
}
