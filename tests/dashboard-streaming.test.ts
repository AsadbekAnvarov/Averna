// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  student: { findUnique: vi.fn() },
  activityLog: { findMany: vi.fn() },
  reviewItem: { count: vi.fn() },
  homework: { findFirst: vi.fn(), findMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({ user: { id: "synthetic-user", role: "STUDENT" } }),
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  cache: (fn: unknown) => fn, // React's request cache isn't active outside the server renderer.
}));
vi.mock("@/lib/engine/progression/service", () => ({
  loadSessions: async () => [],
  contentHints: async () => ({}),
}));

import { getDashboardHomework, getPriorityHomework } from "@/lib/dashboard/data";
import { getDailySessionData } from "@/lib/session/load";
import { buildDailyPlan } from "@/lib/session/daily-plan";
import { GET } from "@/app/api/session/today/route";

const now = new Date("2026-12-14T06:00:00Z");
const task = { id: "hw1", title: "Revision", dueDate: new Date("2026-12-13T06:00:00Z") };

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  db.student.findUnique.mockResolvedValue({
    id: "s1", groupId: "g1", user: { name: "Test" }, currentStreak: 0, lastActiveDate: now,
  });
  db.activityLog.findMany.mockResolvedValue([{ action: "WARMUP_COMPLETED" }]);
  db.reviewItem.count.mockResolvedValue(0);
  db.homework.findFirst.mockResolvedValue(task);
});
afterEach(() => { vi.useRealTimers(); });

describe("Today dashboard streaming", () => {
  it("can open the real overdue task while the full homework list is still pending", async () => {
    let finish!: (rows: typeof task[]) => void;
    db.homework.findMany.mockReturnValueOnce(new Promise<typeof task[]>((resolve) => { finish = resolve; }));
    // A second list read would be a regression even if the mock resolved immediately.
    const pendingList = getDashboardHomework("s1", "g1");
    const session = await getDailySessionData("s1");
    if (!session) throw new Error("Expected a student session");
    const plan = buildDailyPlan({ ...session.facts, minutes: 10 });
    expect(plan.homeworkDue).toMatchObject({ id: "hw1", title: "Revision", overdue: true, duration: null });
    expect(plan.next?.kind).toBe("focus");
    expect(db.homework.findMany).toHaveBeenCalledTimes(1);
    expect(db.homework.findFirst).toHaveBeenCalledTimes(1);
    finish([task]);
    expect((await pendingList).counts).toEqual({ upcoming: 0, overdue: 1 });
  });

  it("uses identical group, audience, submission, cutoff and tie-breaking rules for both reads", async () => {
    db.homework.findMany.mockResolvedValue([]);
    await Promise.all([getPriorityHomework("s1", "g1"), getDashboardHomework("s1", "g1")]);
    const first = db.homework.findFirst.mock.calls[0][0];
    const cards = db.homework.findMany.mock.calls[0][0];
    expect(first.where).toEqual(cards.where);
    expect(first.where).toMatchObject({
      groupId: "g1",
      OR: [{ assigneeId: null }, { assigneeId: "s1" }],
      submissions: { none: { studentId: "s1" } },
      dueDate: { gte: new Date("2026-11-14T06:00:00Z") },
    });
    expect(first.orderBy).toEqual(cards.orderBy);
    expect(first.orderBy).toEqual([{ dueDate: "asc" }, { id: "asc" }]);
    expect(first.select).toEqual({
      id: true, title: true, dueDate: true, contentKind: true, contentId: true, contentPart: true,
    });
  });

  it("refreshes from the real API and advances to the next urgent pending assignment after submission", async () => {
    const request = new Request("http://localhost/api/session/today?minutes=5");
    const first = await GET(request);
    expect(first.headers.get("cache-control")).toContain("no-store");
    expect((await first.json()).plan.homeworkDue.id).toBe("hw1");

    db.homework.findFirst.mockResolvedValue({
      id: "urgent", title: "Full Writing test", dueDate: new Date(+now + 3_600_000),
      contentKind: "WRITING_EXAM", contentId: "prompt1|prompt2", contentPart: null,
    });
    db.activityLog.findMany.mockResolvedValue([
      { action: "WARMUP_COMPLETED" },
      { action: "IELTS_TEST_COMPLETED", details: { module: "SPEAKING", score: 6 } },
      { action: "HOMEWORK_SUBMITTED", details: { homeworkId: "hw1" } },
    ]);
    const response = await GET(request);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.plan.next).toBeNull(); // practice is done; the deadline still needs action
    expect(data.plan.homeworkDue).toMatchObject({
      id: "urgent", href: "/homework/urgent", overdue: false, duration: "60 min",
    });
    expect(data.facts.homework.id).toBe("urgent");
    expect(db.homework.findMany).not.toHaveBeenCalled();
  });

  it("never converts a failed priority read to a false empty plan", async () => {
    db.homework.findFirst.mockRejectedValue(new Error("Read unavailable"));
    await expect(getDailySessionData("s1")).rejects.toThrow("Read unavailable");
  });

  it("skips homework queries for an unassigned student", async () => {
    expect(await getPriorityHomework("s1", null)).toBeNull();
    expect(await getDashboardHomework("s1", null)).toEqual({ shown: [], counts: { overdue: 0, upcoming: 0 } });
    expect(db.homework.findFirst).not.toHaveBeenCalled();
    expect(db.homework.findMany).not.toHaveBeenCalled();
  });
});
