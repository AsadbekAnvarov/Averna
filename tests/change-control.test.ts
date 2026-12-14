// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  auth: vi.fn(), revalidate: vi.fn(), transaction: vi.fn(), currentUser: vi.fn(),
  readStudent: vi.fn(), update: vi.fn(), findGroup: vi.fn(), groups: vi.fn(),
  slots: vi.fn(), attendance: vi.fn(), lesson: vi.fn(), findAudit: vi.fn(), append: vi.fn(), auditRows: vi.fn(),
  query: vi.fn(), save: vi.fn(), readCalendar: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: m.auth }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidate }));
vi.mock("@/lib/db", () => ({ db: {
  $transaction: m.transaction, $queryRaw: m.query, student: { findUnique: m.readCalendar, findMany: vi.fn(async () => []) },
  homework: { findMany: vi.fn(async () => []) }, auditLog: { findMany: m.auditRows },
} }));
import { POST } from "@/app/api/admin/change-control/route";
import { GET as exportCalendar } from "@/app/api/calendar/ics/route";
import { issue, verify } from "@/lib/change-control/token";
import { labelsOn, readDates } from "@/lib/change-control/dates";
import { recentJournal } from "@/lib/change-control/journal";
import { conflicts, moveTimes, strictSchedule, type DatedLesson } from "@/lib/change-control/timetable";
import { type Proposal, REVERSE, RESCHEDULE, TRANSFER } from "@/lib/change-control/contracts";

const groupA = { id: "A", name: "First", teacherId: "t", schedule: "Dush, Chor, Jum · 18:00–20:00", updatedAt: new Date("2026-01-01"),
  teacher: { user: { name: "Teacher" } }, _count: { students: 12, rosterMembers: 1 } };
const groupB = { ...groupA, id: "B", name: "Second", schedule: "Tuesday / Thursday 15:00–17:00" };
const initial = { id: "s1", userId: "u1", user: { role: "STUDENT", name: "Test" }, blacklisted: false, groupId: "A", updatedAt: new Date("2026-10-01") };
const move: Proposal = { kind: "transfer", studentId: "s1", fromId: "A", toId: "B" };
const undo: Proposal = { kind: "undo", eventId: "event1" };
const lesson: Proposal = { kind: "lesson", groupId: "A", day: "2027-01-04", nextDay: "2027-01-05", nextTime: "17:00" };
const now = new Date("2027-01-03T08:00:00Z");
type Entry = { id: string; action: string; role: string; detail: string; actorName: string; createdAt: Date };
let current = { ...initial };
let history: Entry[] = [];
let rows: DatedLesson[] = [];
const tx = {
  attendance: { findFirst: m.attendance }, lessonLog: { findFirst: m.lesson },
  user: { findUnique: m.currentUser }, student: { findUnique: m.readStudent, updateMany: m.update },
  group: { findUnique: m.findGroup, findMany: m.groups }, tutorSlot: { findMany: m.slots },
  auditLog: { create: m.append, findUnique: m.findAudit }, $queryRaw: m.query, $executeRaw: m.save,
};
const send = (payload: unknown, origin = "https://averna.test") => POST(new Request("https://averna.test/api/admin/change-control", {
  method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(payload),
}));
const preview = async (proposal: Proposal) => (await (await send({ intent: "preview", proposal })).json()).preview;
const confirm = (proposal: Proposal, token: string, acknowledged = true) => send({ intent: "confirm", proposal, token, acknowledged });

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.stubEnv("AUTH_SECRET", "synthetic-local-test-key");
  vi.stubEnv("DATED_LESSON_OVERRIDES", "1");
  current = { ...initial }; history = []; rows = [];
  const actor = { id: "admin1", role: "ADMIN", name: "Admin" };
  m.auth.mockResolvedValue({ user: actor });
  m.currentUser.mockResolvedValue(actor);
  m.readStudent.mockImplementation(async () => current);
  m.update.mockImplementation(async ({ where, data }) => {
    if (current.groupId !== where.groupId || +current.updatedAt !== +where.updatedAt) return { count: 0 };
    current = { ...current, ...data }; return { count: 1 };
  });
  m.findGroup.mockImplementation(async ({ where }) => [groupA, groupB].find(g => g.id === where.id));
  m.groups.mockResolvedValue([groupA, groupB]);
  m.slots.mockResolvedValue([]);
  m.findAudit.mockImplementation(async ({ where }) => history.find(row => row.id === where.id));
  m.append.mockImplementation(async ({ data }) => history.push({ ...data, id: "event" + (history.length + 1), createdAt: now }));
  m.query.mockImplementation(async () => rows);
  m.save.mockImplementation(async (_sql, id, groupId, teacherId, baseSchedule, originalAt, startAt, endAt) => {
    rows.push({ id, groupId, teacherId, baseSchedule, originalAt, startAt, endAt }); return 1;
  });
  m.transaction.mockImplementation(async fn => {
    const before = { ...current }, events = history.slice(), changes = rows.slice();
    try { return await fn(tx); } catch (e) { current = before; history = events; rows = changes; throw e; }
  });
  m.readCalendar.mockResolvedValue({ groupId: "A", group: groupA, id: "s1" });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe("Admin-only, two-step changes", () => {
  it("checks origin, session role and live database role; no writes from an old session", async () => {
    expect((await send({ intent: "preview", proposal: move }, "https://foreign.test")).status).toBe(403);
    for (const role of ["STUDENT", "PARENT", "TEACHER"]) {
      m.auth.mockResolvedValueOnce({ user: { id: "a", role } });
      expect((await send({ intent: "preview", proposal: move })).status).toBe(403);
    }
    expect(m.transaction).not.toHaveBeenCalled();
    m.currentUser.mockResolvedValueOnce({ id: "admin1", role: "TEACHER" });
    expect((await send({ intent: "preview", proposal: move })).status).toBe(403);
    expect(m.readStudent).not.toHaveBeenCalled();
  });
  it("binds a signed preview to the actor, payload and exact five-minute window", () => {
    const token = issue("a", move, +now);
    expect(() => verify("a", move, token, +now + 299999)).not.toThrow();
    for (const check of [
      () => verify("b", move, token, +now), () => verify("a", lesson, token, +now),
      () => verify("a", move, token + "x", +now), () => verify("a", move, token, +now + 300000),
    ]) expect(check).toThrow("stale");
  });
  it("requires explicit confirmation; no-op, wrong source, changed state and CAS races fail closed", async () => {
    const card = await preview(move);
    expect(m.update).not.toHaveBeenCalled();
    expect(m.append).not.toHaveBeenCalled();
    expect(m.revalidate).not.toHaveBeenCalled();
    expect((await confirm(move, card.token, false)).status).toBe(400);
    expect((await send({ intent: "preview", proposal: { ...move, toId: "A" } })).status).toBe(409);
    expect((await send({ intent: "preview", proposal: { ...move, fromId: "B" } })).status).toBe(409);
    current.updatedAt = new Date(+current.updatedAt + 1);
    expect((await confirm(move, card.token)).status).toBe(409);
    m.update.mockResolvedValueOnce({ count: 0 });
    expect((await confirm(move, (await preview(move)).token)).status).toBe(409);
    expect(history).toHaveLength(0);
  });
  it("writes before/after, revalidates only after commit, and appends a one-shot reversal", async () => {
    const card = await preview(move);
    expect((await confirm(move, card.token)).status).toBe(200);
    expect(current.groupId).toBe("B");
    expect(m.transaction.mock.calls[1][1]).toEqual({ isolationLevel: "Serializable" });
    expect(m.revalidate).toHaveBeenCalledWith("/admin/dashboard");
    expect(history[0].action).toBe(TRANSFER);
    expect(JSON.parse(history[0].detail)).toMatchObject({ studentId: "s1", before: { id: "A" }, after: { id: "B" } });
    expect((await confirm(move, card.token)).status).toBe(409);
    const reversal = await preview(undo);
    expect((await confirm(undo, reversal.token)).status).toBe(200);
    expect(current.groupId).toBe("A");
    expect(history.map(h => h.action)).toEqual([TRANSFER, REVERSE]);
    expect(JSON.parse(history[1].detail)).toMatchObject({ reversedEvent: "event1", before: { id: "B" }, after: { id: "A" } });
    expect((await confirm(undo, reversal.token)).status).toBe(409);
    expect((await confirm(move, card.token)).status).toBe(409);
    expect(history).toHaveLength(2);
  });
  it("does not undo after student edits or source/destination changes", async () => {
    await confirm(move, (await preview(move)).token);
    const reversal = await preview(undo);
    current.updatedAt = new Date(+current.updatedAt + 20);
    expect((await confirm(undo, reversal.token)).status).toBe(409);
    expect(history).toHaveLength(1);
    expect(current.groupId).toBe("B");
  });
  it("rolls back a transfer and an override if the mandatory audit fails", async () => {
    m.append.mockRejectedValue(new Error("mock failure"));
    for (const p of [move, lesson]) expect((await confirm(p, (await preview(p)).token)).status).toBe(503);
    expect(current.groupId).toBe("A");
    expect(rows).toHaveLength(0);
    expect(history).toHaveLength(0);
    expect(m.revalidate).not.toHaveBeenCalled();
  });
  it("never forwards raw lead notes or fake audit details to the journal", async () => {
    m.auditRows.mockResolvedValue([
      { id: "x", action: "Updated admissions lead", actorName: "Admin", createdAt: now, detail: "leadId=abc123" },
      { id: "y", action: TRANSFER, actorName: "Admin", createdAt: now, detail: "sensitive unverified payload" },
    ]);
    const log = await recentJournal();
    expect(log[0].summary).toContain("abc123");
    expect(log[1].reversible).toBe(false);
    expect(JSON.stringify(log)).not.toContain("sensitive");
  });
});

describe("Dated overrides, not changes to recurring schedules or lesson notes", () => {
  it("uses explicit Tashkent intervals and excludes malformed, ambiguous, or absent lessons", () => {
    expect(strictSchedule(groupA.schedule)).toEqual({ days: [1, 3, 5], start: 1080, end: 1200 });
    for (const bad of ["Mon 18:00", "Mon 9:00-8:30", "Mon–Fri 09:00-11:00", "Tue 25:00–26:00", "Mon 10:30-12:00 Wed 11:00-12:00"]) {
      expect(strictSchedule(bad)).toBeNull();
    }
    const times = moveTimes(groupA, lesson, now);
    expect(times.originalAt.toISOString()).toBe("2027-01-04T13:00:00.000Z");
    expect(times.endAt.toISOString()).toBe("2027-01-05T14:00:00.000Z");
    expect(() => moveTimes(groupA, { ...lesson, day: "2027-02-30" }, now)).toThrow("time");
    expect(() => moveTimes(groupA, { ...lesson, day: "2027-01-05" }, now)).toThrow("no_lesson");
    expect(() => moveTimes(groupA, { ...lesson, nextDay: lesson.day, nextTime: "18:00" }, now)).toThrow("same");
    expect(() => moveTimes(groupA, { ...lesson, nextTime: "23:00" }, now)).toThrow("time");
    expect(() => moveTimes(groupA, lesson, new Date("2027-01-06"))).toThrow("window");
    expect(conflicts("A", times, [groupA, groupB], [], [])).toEqual([]);
    expect(conflicts("A", times, [groupA, { ...groupB, schedule: null }], [], [])).toHaveLength(1);
  });
  it("suppresses saves and avoids the optional table while off", async () => {
    vi.stubEnv("DATED_LESSON_OVERRIDES", undefined);
    expect((await preview(lesson)).token).toBeNull();
    expect((await confirm(lesson, "fake")).status).toBe(409);
    expect(m.query).not.toHaveBeenCalled();
    expect(m.save).not.toHaveBeenCalled();
  });
  it("protects recorded attendance, lesson notes and the single daily group register", async () => {
    expect((await preview({ ...lesson, nextDay: "2027-01-06", nextTime: "10:00" })).token).toBeNull();
    const sameDay = await preview({ ...lesson, nextDay: lesson.day, nextTime: "17:30" });
    expect(sameDay.token).toBeTruthy();
    const clear = await preview(lesson);
    m.attendance.mockResolvedValueOnce({ id: "already-graded" });
    expect((await confirm(lesson, clear.token)).status).toBe(409);
    m.lesson.mockResolvedValueOnce({ id: "already-logged" });
    expect((await preview(lesson)).token).toBeNull();
    expect(m.save).not.toHaveBeenCalled();
  });
  it("detects weekly/tutor collisions including ones added after preview", async () => {
    expect((await preview({ ...lesson, nextTime: "16:59" })).token).toBeNull();
    const before = await preview(lesson);
    m.slots.mockResolvedValue([{ day: "Tuesday", startTime: "18:30", endTime: "19:30" }]);
    expect((await preview(lesson)).token).toBeNull();
    expect((await confirm(lesson, before.token)).status).toBe(409);
    expect(rows).toHaveLength(0);
  });
  it("saves one dated override, rejects replay or clashes and exports a matching EXDATE plus replacement", async () => {
    const before = await preview(lesson);
    expect(rows).toHaveLength(0);
    expect((await confirm(lesson, before.token)).status).toBe(200);
    expect(history[0].action).toBe(RESCHEDULE);
    expect(rows).toHaveLength(1);
    expect((await confirm(lesson, before.token)).status).toBe(409);
    expect((await preview({ ...lesson, day: "2027-01-06" })).token).toBeNull();
    expect(labelsOn(groupA, lesson.day, rows, true)).toEqual([]);
    expect(labelsOn(groupA, lesson.nextDay, rows, false)).toEqual(["17:00 · First (moved)"]);
    expect(labelsOn(groupB, lesson.day, rows, true)).toEqual(["Second"]);
    m.auth.mockResolvedValue({ user: { id: "u1", role: "STUDENT" } });
    const ics = await (await exportCalendar()).text();
    expect(ics).toContain("EXDATE:20270104T130000Z");
    expect(ics).toContain("DTSTART:20270105T120000Z");
    expect(ics).toContain("DTEND:20270105T140000Z");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR");
    await expect(readDates(tx, [{ ...groupA, teacherId: "different" }], now, new Date("2027-01-10"))).rejects.toThrow("outdated_schedule");
  });
});
