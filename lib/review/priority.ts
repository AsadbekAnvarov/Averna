import type { ReviewSource } from "./filters";

const HOUR = 3_600_000;
export const FEEDBACK_HOURS = 48;
export const SOON_HOURS = 6;

type Submission = { completedAt: Date; homeworkDueAt?: Date | null };
type Pending = Submission & { source: ReviewSource; id: string };

/**
 * A queue target, NOT a promise to a student or a claimed exam date.
 * Late work never starts the review clock before it was submitted.
 */
export function reviewTarget({ completedAt, homeworkDueAt }: Submission) {
  const start = completedAt.getTime();
  const waitBy = start + FEEDBACK_HOURS * HOUR;
  const due = homeworkDueAt?.getTime() ?? NaN;
  const homeworkFirst = due > start && due < waitBy;
  return { at: homeworkFirst ? due : waitBy, homeworkFirst };
}

export function priorityStatus(at: number, now: number) {
  if (at <= now) return "overdue";
  return at <= now + SOON_HOURS * HOUR ? "soon" : "later";
}

/** Same order for pagination, the dashboard, Start, and keyboard navigation. */
export function comparePending(a: Pending, b: Pending) {
  return reviewTarget(a).at - reviewTarget(b).at
    || Number(a.source === "practice") - Number(b.source === "practice")
    || a.completedAt.getTime() - b.completedAt.getTime()
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function priorityTotals(list: Submission[], now: number) {
  const totals = { overdue: 0, soon: 0, later: 0 };
  for (const row of list) totals[priorityStatus(reviewTarget(row).at, now)]++;
  return totals;
}
