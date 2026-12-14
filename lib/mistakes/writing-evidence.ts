import { answersOf, asRec, str, taskTypeOf } from "@/lib/review/answers";
import { criteriaFor, isHalfBand, readCriteria, type WritingTask } from "@/lib/review/scoring";

type Review = { band: number; aiBand: number | null; comment: string | null; criteria: unknown };
type Submission = { id: string; completedAt: Date; answers: unknown; review: { criteria: unknown } | null };

/** The old aiBand field can contain a heuristic. Require the recorded source
 * and matching original number before associating AI notes with this review. */
export function comparison(ai: unknown, review: Review | null, task: WritingTask | null) {
  const analysis = asRec(ai);
  if (!review || analysis?.source !== "ai" || !isHalfBand(review.aiBand) ||
      !isHalfBand(review.band) || review.aiBand !== analysis.overallBand) return null;
  const teacher = readCriteria("WRITING", review.criteria);
  const rows = criteriaFor("WRITING", task).flatMap(({ key, label }) => {
    const initial = analysis[key];
    const reviewed = teacher[key];
    return typeof initial === "number" && Number.isFinite(initial) && initial >= 0 && initial <= 9 && isHalfBand(reviewed)
      ? [{ key, label, initial, reviewed }] : [];
  });
  const aiNote = str(analysis.detailedFeedback).trim();
  const teacherNote = str(review.comment).trim();
  return {
    rows,
    automatic: review.aiBand,
    reviewed: review.band,
    aiNote,
    teacherNote,
    differs: review.band !== review.aiBand,
  };
}

const CUES = {
  task1: /\b(?:compared (?:with|to)|whereas|in contrast|higher than|lower than|overtook|surpassed|rose|increased|decreased|fell|declined|remained stable)\b/i,
  task2: /\b(?:for example|for instance|such as|to illustrate|one example|an example of)\b/i,
};

function evidence(row: Submission, task: WritingTask) {
  const answer = answersOf(row.answers);
  const text = str(answer.essay).trim();
  if (taskTypeOf(answer) !== task || !text) return null;
  const hit = CUES[task].exec(text);
  const index = hit?.index ?? 0;
  const from = Math.max(0, index - 85);
  const to = Math.min(text.length, from + 220);
  const rated = readCriteria("WRITING", row.review?.criteria).taskAchievement;
  return {
    id: row.id,
    date: row.completedAt,
    criterion: isHalfBand(rated) ? rated : null,
    left: (from > 0 ? "…" : "") + text.slice(from, index),
    marker: hit?.[0] ?? "",
    right: text.slice(index + (hit?.[0].length ?? 0), to) + (to < text.length ? "…" : ""),
  };
}

/** Compare the same task and the same lens. Language cues are pointers into
 * actual submissions; their presence/absence is not a judgement of quality. */
export function beforeAfter(first: Submission | null, last: Submission | null, task: WritingTask) {
  if (!first || !last || first.id === last.id || first.completedAt > last.completedAt) return null;
  const before = evidence(first, task);
  const after = evidence(last, task);
  if (!before || !after) return null;
  const one = task === "task1";
  return {
    before,
    after,
    title: one ? "Task 1 · Describing trends and comparisons" : "Task 2 · Introducing examples",
    question: one ? "Which sentence helps a reader see the main change or difference?" : "Which example best supports your argument, and why?",
    criterion: one ? "Task Achievement" : "Task Response",
  };
}

/** Recover a real excerpt around the selected phrase, never an AI paraphrase. */
export function sourceSentence(essay: unknown, issue: string) {
  if (typeof essay !== "string" || !issue.trim() || issue.length > 2000) return null;
  const match = essay.indexOf(issue);
  if (match < 0) return null;
  const end = match + issue.length;
  const left = essay.slice(0, match).split(/(?<=[.!?])\s+|\n/).pop() ?? "";
  const right = /[.!?]$/.test(issue) ? "" : essay.slice(end).split(/(?<=[.!?])\s+|\n/)[0];
  const sentence = (left + issue + right).trim();
  return sentence.length <= 600 ? sentence : issue.trim();
}
