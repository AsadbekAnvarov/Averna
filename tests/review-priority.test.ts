import { beforeEach, describe, expect, it, vi } from "vitest";
import { comparePending, priorityStatus, priorityTotals, reviewTarget } from "@/lib/review/priority";
import { DEFAULT_FILTERS } from "@/lib/review/filters";
import { getReviewQueue, nextPendingReview, pendingNeighbours } from "@/lib/review/queue";

const db = vi.hoisted(() => ({
  iELTSTest: { findMany: vi.fn() }, homeworkSubmission: { findMany: vi.fn() },
  teacher: { findUnique: vi.fn() }, student: { findMany: vi.fn() }, group: { findMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ db }));

const base = Date.parse("2026-12-01T05:00:00.000Z");
const at = (hours: number) => new Date(base + hours * 3_600_000);

describe("Feedback targets", () => {
  it("uses 48 hours absent a real earlier deadline and never backdates late work", () => {
    for (const homeworkDueAt of [null, undefined, at(-1), at(0), at(49), new Date("invalid")]) {
      expect(reviewTarget({ completedAt: at(0), homeworkDueAt })).toEqual({ at: +at(48), homeworkFirst: false });
    }
    expect(reviewTarget({ completedAt: at(0), homeworkDueAt: at(3) })).toEqual({ at: +at(3), homeworkFirst: true });
  });
  it("distinguishes the exact overdue and six-hour boundaries", () => {
    expect(priorityStatus(+at(1), +at(1))).toBe("overdue");
    expect(priorityStatus(+at(7), +at(1))).toBe("soon");
    expect(priorityTotals([0, 6, 7].map((h) => ({ completedAt: at(h) })), +at(48))).toEqual({ overdue: 1, soon: 1, later: 1 });
  });
  it("protects old practice from starvation; ties retain source and stable id order", () => {
    const data = [
      { id: "a", completedAt: at(10), source: "practice" as const },
      { id: "b", completedAt: at(10), source: "mock" as const },
      { id: "c", completedAt: at(10), source: "homework" as const },
      { id: "d", completedAt: at(0), source: "practice" as const },
      { id: "e", completedAt: at(10), source: "homework" as const, homeworkDueAt: at(11) },
    ];
    expect(data.sort(comparePending).map((x) => x.id)).toEqual(["e", "d", "b", "c", "a"]);
  });
});

const viewer = { role: "TEACHER", id: "staff" };
const filters = { ...DEFAULT_FILTERS, days: 0 };
const attempts = ["practice", "part2", "part1"].map((id, i) => ({
  id, studentId: "student", module: "WRITING", completedAt: at(i), review: null,
  answers: i ? { examAttemptId: "sitting" } : {}, score: 6, aiAnalysis: { wordCount: 201 },
}));
beforeEach(() => {
  vi.clearAllMocks();
  db.teacher.findUnique.mockResolvedValue({ id: "teacher" });
  db.group.findMany.mockResolvedValue([{ id: "group", name: "Group 1" }]);
  db.student.findMany.mockResolvedValue([{ id: "student" }]);
  db.iELTSTest.findMany.mockImplementation(async ({ where, select }) => {
    if (where.AND) return attempts;
    if (where.answers) return [];
    if (where.OR) return attempts.slice(1);
    if (select.id) return attempts.filter((a) => where.id.in.includes(a.id));
    return [];
  });
  db.homeworkSubmission.findMany.mockResolvedValue([
    { testId: "part2", studentId: "student", homework: { title: "Paper", contentKind: "WRITING_EXAM", dueDate: at(4) } },
    { testId: "practice", studentId: "someone-else", homework: { title: "Unrelated", dueDate: at(1) } },
  ]);
});

describe("Review inbox integration", () => {
  it("prioritises both tasks of a full writing assignment before pagination and in keyboard navigation", async () => {
    const q = await getReviewQueue(viewer, filters, { pageSize: 1, countOtherTab: false });
    expect(q?.rows[0]).toMatchObject({ testId: "part2", homeworkDueAt: at(4), homeworkTitle: "Paper" });
    expect(q?.stats).toMatchObject({ practice: 1, homework: 2 });
    const second = await getReviewQueue(viewer, { ...filters, page: 2 }, { pageSize: 1, countOtherTab: false });
    expect(second?.rows[0]).toMatchObject({ testId: "part1", homeworkDueAt: at(4) });
    expect(await nextPendingReview(viewer, "part2", filters)).toBe("part1");
    expect(await pendingNeighbours(viewer, "part1", filters)).toEqual({ prev: "part2", next: "practice", position: 2, total: 3 });
    expect(db.iELTSTest.findMany.mock.calls[0][0].where.AND).toContainEqual({ studentId: { in: ["student"] } });
  });
  it("keeps filtered work isolated and drops mismatched submission ownership", async () => {
    const q = await getReviewQueue(viewer, { ...filters, source: "practice" }, { countOtherTab: false });
    expect(q?.rows).toMatchObject([{ testId: "practice", homeworkTitle: null, homeworkDueAt: null }]);
  });
  it("does not create new access for learners or teachers without groups", async () => {
    expect(await getReviewQueue({ role: "STUDENT", id: "student" }, filters)).toBeNull();
    db.student.findMany.mockResolvedValue([]);
    expect((await getReviewQueue(viewer, filters))?.rows).toEqual([]);
    expect(db.iELTSTest.findMany).not.toHaveBeenCalled();
  });
});
