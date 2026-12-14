import { parseObjectiveAttempt } from "@/components/exam/results/attempt";
import { examResultHref } from "@/lib/homework/library-shared";
import { answersOf, asRec, attemptTitle, excerpt, num, str, taskTypeOf } from "@/lib/review/answers";

export interface HistoryAttempt {
  id: string;
  module: string;
  score: number;
  completedAt: Date;
  answers: unknown;
  aiAnalysis: unknown;
  review: { band: number } | null;
}

const WRITING_SCORES = ["overallBand", "taskAchievement", "coherenceCohesion", "lexicalResource", "grammarAccuracy"];
const WRITING_LISTS = ["strengths", "weaknesses", "recommendations"];

/** Use the result route only for a format it supports. Never link legacy Listening to a redirect. */
export function recentTestFeedback(row: HistoryAttempt): {
  href: string | null;
  title: string | null;
  status: string;
  band: number;
} {
  const a = answersOf(row.answers);
  const ai = asRec(row.aiAnalysis);
  const band = num(row.review?.band) ?? row.score;
  const fallback = { href: null, title: null, status: "Detailed result not stored for this practice.", band };
  const label = (href: string, title: string | null, status: string) => ({ href, title, status, band });
  if (row.module === "READING" || row.module === "LISTENING") {
    const attempt = parseObjectiveAttempt(row);
    const legacyReading = row.module === "READING" && a.format !== "exam-v2" && str(a.testId) &&
      [ai?.correctCount, ai?.totalQuestions, ai?.percentage].every(v => num(v) !== null);
    if (!attempt && !legacyReading) return fallback;
    return label(examResultHref(row.module, row.id), excerpt(attempt?.title ?? str(a.title), 110) || null, "Marked by answer key");
  }
  if (row.module === "WRITING") {
    // The feedback page consumes all five numeric bands and these arrays.
    if (!ai || !str(a.essay).trim() || !WRITING_SCORES.every(key => num(ai[key]) !== null) ||
      !WRITING_LISTS.every(key => {
        const list = ai[key];
        return Array.isArray(list) && list.every(v => typeof v === "string");
      })) return fallback;
    return label(
      examResultHref(taskTypeOf(a) === "task1" ? "WRITING_TASK1" : "WRITING_TASK2", row.id),
      excerpt(attemptTitle("WRITING", a), 110),
      row.review ? "Teacher-reviewed band" : "Estimated band",
    );
  }
  if (row.module === "SPEAKING") {
    const hasAnswer = str(a.transcript).trim() || (Array.isArray(a.answers) && a.answers.some(v => str(asRec(v)?.transcript).trim()));
    if (!hasAnswer) return fallback;
    return label(examResultHref("SPEAKING", row.id), excerpt(attemptTitle("SPEAKING", a), 110), row.review ? "Teacher-reviewed band" : "Estimated band");
  }
  return fallback;
}
