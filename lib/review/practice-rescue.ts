import type { GradeItem, ListeningPart, ListeningPartAudio, ReadingPart } from "@/lib/ielts/types";
import { quotedSegments, sentences, type EvidenceSpan } from "./evidence";

/** Post-submission practice only. Nothing here writes back to the attempt. */
export function canPractiseReview(owner: boolean, attempt: { mock: boolean; mockAttemptId: string | null }) {
  return owner && !attempt.mock && !attempt.mockAttemptId;
}

export type ClipBounds = { startMs: number; endMs: number };
export type DecoderCue = {
  clip: (ClipBounds & { source: "window" | "line" }) | null;
  transcript: string;
  speaker: string;
  correction: { first: string; signal: string; final: string } | null;
};

const fold = (text: string) => text.toLowerCase().trim().replace(/\s+/g, " ").replace(/[‘’]/g, "'");
const word = (text: string) => /[\p{L}\p{N}]/u.test(text);

function position(text: string, phrase: string): number {
  const source = fold(text);
  const needle = fold(phrase);
  if (!needle) return -1;
  let at = source.indexOf(needle);
  while (at !== -1) {
    if (!word(source[at - 1] ?? "") && !word(source[at + needle.length] ?? "")) return at;
    at = source.indexOf(needle, at + 1);
  }
  return -1;
}

function validClip(range: ClipBounds | undefined, duration: number): range is ClipBounds {
  return !!range && Number.isFinite(duration) && Number.isFinite(range.startMs) && Number.isFinite(range.endMs)
    && range.startMs >= 0 && range.endMs > range.startMs && range.endMs <= duration;
}

/** A source answer window takes precedence. Never estimate timings from a character offset. */
export function decoderCue(
  part: ListeningPart,
  item: GradeItem,
  evidence: EvidenceSpan | undefined,
  audio?: ListeningPartAudio,
  windows?: Record<string, ClipBounds>,
): DecoderCue {
  const line = evidence ? part.script[evidence.paragraphIndex] : undefined;
  const text = line && fold(line.speaker ?? "") !== "narrator" ? line.text ?? "" : "";
  const marked = !!line?.marks?.some((m) => m.n.includes(item.n) && m.start >= 0 && m.end > m.start && m.end <= text.length);
  const answer = item.kind === "gap" ? item.accepted.find((s) => position(text, s) !== -1) : undefined;
  const quoted = quotedSegments(item.explanation).some((q) => {
    const quote = q.replace(/[.,!?;:]+$/, "");
    return quote.split(/\s+/).length >= 3 && position(text, quote) !== -1;
  });
  const uniqueAnswer = !!answer && part.script.filter((l) => position(l.text ?? "", answer) !== -1).length === 1;
  const grounded = !!text && (marked || quoted || uniqueAnswer);
  let clip: DecoderCue["clip"] = null;
  if (audio?.url) {
    // A whole test and a separate part have different time origins. Never mix them.
    const range = windows ? windows[String(item.n)]
      : grounded && evidence ? audio.timeline.find((r) => r.i === evidence.paragraphIndex) : undefined;
    if (validClip(range, audio.durationMs)) {
      clip = { startMs: range.startMs, endMs: range.endMs, source: windows ? "window" : "line" };
    }
  }
  // Never infer a change of mind from two different answer strings alone.
  let correction: DecoderCue["correction"] = null;
  if (grounded && answer && !item.correct && item.given.trim()) {
    const first = position(text, item.given);
    const last = position(text, answer);
    if (first >= 0 && last > first) {
      const between = fold(text).slice(first + fold(item.given).length, last);
      const signal = between.match(/\b(wait|sorry|actually|instead|rather|i mean|on second thought|no|let me correct that)\b/i);
      if (signal) correction = { first: item.given.trim(), signal: signal[0], final: answer };
    }
  }
  return { clip, correction, transcript: grounded ? text : "", speaker: grounded ? line?.speaker ?? "" : "" };
}

export interface ProofLine { id: string; text: string }
export interface ProofQuestion {
  n: number;
  statement: string;
  kind: "tfng" | "ynng";
  expected: string;
  anchors: string[];
  explanation: string;
}
export interface ProofExercise {
  paragraphs: { label: string; lines: ProofLine[] }[];
  questions: ProofQuestion[];
}

/** Only direct, unambiguous citations from the matching answer key can verify a selection.
 * The broader, fuzzy "Show in text" search is useful for hints, never for this check. */
export function readingExercise(part: ReadingPart, items: Map<number, GradeItem>): ProofExercise | null {
  if (!part.groups.some((g) => g.kind === "tfng" || g.kind === "ynng")) return null;
  const paragraphs = part.paragraphs.map((p, i) => ({
    label: p.label || String(i + 1),
    lines: sentences(p.text).map(({ start, end }) => ({ id: i + ":" + start, text: p.text.slice(start, end) })),
  })).filter((p) => p.lines.length);
  if (!paragraphs.length) return null;
  const all = paragraphs.flatMap((p) => p.lines);
  const questions: ProofQuestion[] = [];
  for (const group of part.groups) {
    if (group.kind !== "tfng" && group.kind !== "ynng") continue;
    const allowed = group.kind === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : ["YES", "NO", "NOT GIVEN"];
    for (const q of group.questions) {
      const item = items.get(q.n);
      const expected = q.answer?.[0]?.trim().toUpperCase();
      if (!q.text?.trim() || !item || item.kind !== group.kind || !allowed.includes(expected)
          || item.expected.trim().toUpperCase() !== expected) continue;
      const explanation = q.explanation?.trim() || item.explanation?.trim() || "";
      const anchors = new Set<string>();
      if (expected !== "NOT GIVEN") {
        for (const quote of quotedSegments(explanation)) {
          if (quote.split(/\s+/).length < 3) continue;
          const matches = all.filter((line) => position(line.text, quote) !== -1);
          if (matches.length === 1) anchors.add(matches[0].id);
        }
      }
      questions.push({ n: q.n, statement: q.text, kind: group.kind, expected, anchors: [...anchors], explanation });
    }
  }
  questions.sort((a, b) => Number(items.get(a.n)?.correct) - Number(items.get(b.n)?.correct));
  return questions.length ? { paragraphs, questions } : null;
}

export function proofFeedback(q: ProofQuestion, verdict: string, choice: string) {
  if (choice === "guess") return { status: "Guess", detail: "You marked this as a guess. Compare the statement with the passage before trying again." };
  if (verdict !== q.expected) return { status: "Wrong answer", detail: "Your choice differs from the answer key. Look for a contradiction or a detail that is missing." };
  if (q.expected === "NOT GIVEN") {
    return choice === "missing"
      ? { status: "Not Given", detail: "This matches the key. A missing fact cannot be proved by one sentence." }
      : { status: "Unsupported", detail: "The answer is Not Given. A related sentence is not proof of the missing fact." };
  }
  if (choice === "missing") return { status: "Missing evidence", detail: "The answer matches, but no sentence was selected." };
  if (!q.anchors.length) return { status: "Self-check", detail: "No unique source quote is available. Your answer matches, but this sentence has not been verified." };
  return q.anchors.includes(choice)
    ? { status: "Supported", detail: "Your answer matches the key and this sentence contains its exact citation." }
    : { status: "Unsupported by the cited text", detail: "The answer matches, but the key cites a different sentence. Check the wording again." };
}
