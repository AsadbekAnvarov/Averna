import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { leadProgress, leadVersion, progressNote } from "@/lib/admissions-progress";
import { listAdminLeads, mutateAdminLead } from "@/lib/admin-leads";
import { adminTrial, confirmedTrial, verifiedPass } from "@/lib/trial-pass";
import { pendingReviews, reviewSignal } from "@/lib/admin-attendance-review";
import { openTasks, staffingGaps, todayTask } from "@/lib/admin-operations";
import { reviewAttendance } from "@/app/admin/operations/actions";
import OperationsPage from "@/app/admin/operations/page";
import { AdmissionsLeads } from "@/components/admin/admissions-leads";
import { AdminAttentionBar } from "@/components/admin/attention-bar";
import { POST, GET } from "@/app/api/admin/leads/route";

const m = vi.hoisted(() => ({
  auth: vi.fn(), user: vi.fn(), owner: vi.fn(), admins: vi.fn(), rows: vi.fn(), read: vi.fn(),
  update: vi.fn(), history: vi.fn(), log: vi.fn(), students: vi.fn(), days: vi.fn(),
  groups: vi.fn(), count: vi.fn(), placements: vi.fn(), rewards: vi.fn(), teachers: vi.fn(), limit: vi.fn(), audit: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db: {
  user: { findUnique: m.user, findFirst: m.owner, findMany: m.admins },
  financeLead: { findMany: m.rows, count: m.count, findUnique: m.read, updateMany: m.update },
  group: { findMany: m.groups }, student: { findMany: m.students, count: m.placements }, rewardRedemption: { count: m.rewards },
  teacher: { findMany: m.teachers }, attendance: { groupBy: m.days },
  auditLog: { findMany: m.history, createMany: m.log },
} }));
vi.mock("@/lib/audit", () => ({ recordAudit: m.audit }));
vi.mock("@/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/lib/security/rate-limit", () => ({ reserveLimits: m.limit }));
vi.mock("@/components/admin/admin-header", () => ({ AdminHeader: () => null }));
vi.mock("next/navigation", () => ({
  redirect: (where: string) => { throw new Error(where); },
  notFound: () => { throw new Error("not found"); },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const viewer = { id: "staff", role: "ADMIN", name: "Admin" };
const staff = new Map([["staff", "Admin"]]);
const now = new Date("2027-02-15T08:00:00Z");
const sample = () => ({
  id: "lead", fullName: "Example", phone: "+998000000000", createdAt: now, appointmentAt: null as Date | null,
  status: "NEW", groupName: "Demo", note: "Private staff text" as string | null,
});
const post = (value: unknown) => POST(new Request("https://averna.test/api/admin/leads", {
  method: "POST", headers: { origin: "https://averna.test" }, body: JSON.stringify(value),
}));
let row: ReturnType<typeof sample>;
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("AVERNA_TRIAL_SECRET", "synthetic-operations-secret");
  row = sample();
  m.auth.mockResolvedValue({ user: viewer });
  m.user.mockResolvedValue(viewer);
  m.limit.mockResolvedValue({ ok: true });
  m.admins.mockResolvedValue([viewer]);
  m.owner.mockResolvedValue(viewer);
  m.history.mockResolvedValue([]);
  m.count.mockResolvedValue(1);
  m.placements.mockResolvedValue(0);
  m.rewards.mockResolvedValue(0);
  m.teachers.mockResolvedValue([]);
  m.log.mockResolvedValue({ count: 1 });
  m.read.mockImplementation(async () => ({ ...row }));
  m.rows.mockImplementation(async () => [{ ...row }]);
  m.update.mockImplementation(async ({ data }) => { Object.assign(row, data); return { count: 1 }; });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("admin-only operations", () => {
  it.each(["STUDENT", "TEACHER", "PARENT", "STALE", "SIGNED_OUT"])("blocks %s from reading and reviewing", async role => {
    if (role === "STALE") m.user.mockResolvedValue({ ...viewer, role: "TEACHER" });
    else m.auth.mockResolvedValue(role === "SIGNED_OUT" ? null : { user: { ...viewer, role } });
    await expect(OperationsPage({ searchParams: Promise.resolve({ lead: "lead" }) })).rejects.toThrow("/auth/signin");
    await expect(reviewAttendance(new FormData())).rejects.toThrow("/auth/signin");
    expect((await post({ action: "CONTACT_LEAD", id: row.id, version: leadVersion(row) })).status).toBe(403);
    expect((await post({ action: "SEARCH_LEADS", q: "000001", stage: "ALL" })).status).toBe(403);
    expect(m.rows).not.toHaveBeenCalled();
    expect(m.students).not.toHaveBeenCalled();
    expect(m.update).not.toHaveBeenCalled();
    expect(m.log).not.toHaveBeenCalled();
  });

  it("moves the selected UI card through real POST and GET without switching to another lead", async () => {
    vi.stubGlobal("confirm", () => true);
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (init.method === "POST") return post(JSON.parse(init.body as string));
      expect(url).toBe("/api/admin/leads?lead=lead");
      return GET(new Request("https://averna.test" + url));
    });
    render(<AdmissionsLeads initial={await listAdminLeads("lead")} />);
    expect(screen.queryByText("Yangi lid qoʻshish")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Bogʻlandim" }));
    await screen.findByText("Bogʻlanildi");
    expect(m.rows).toHaveBeenLastCalledWith(expect.objectContaining({ where: { id: row.id }, take: 1 }));
    expect(m.audit).toHaveBeenCalledWith(viewer, "Contacted admissions lead", "leadId=lead");
    expect(screen.queryByText(/AvernaIntakeV1/)).toBeNull();
    expect(screen.getByText("Private staff text")).toBeTruthy();
  });

  it("rejects unversioned, repeated, stale and out-of-order transitions without writing audit records", async () => {
    const version = leadVersion(row);
    expect((await post({ action: "CONTACT_LEAD", id: row.id })).status).toBe(400);
    for (const status of ["NEW", "SCHEDULED", "TRIAL", "ENROLLED"]) {
      expect((await post({ action: "UPDATE_LEAD", id: row.id, version, status })).status).toBe(409);
    }
    row.note = progressNote(row.note, { contactedAt: now.toISOString() });
    expect((await post({ action: "CONTACT_LEAD", id: row.id, version })).status).toBe(409);
    expect((await post({ action: "CONTACT_LEAD", id: row.id, version: leadVersion(row) })).status).toBe(409);
    expect(m.update).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("confirms and schedules independently, preserves a live pass, and waits for manual attendance after the lesson", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const base = () => ({ id: row.id, version: leadVersion(row) });
    const cmd = { action: "CONFIRM_TRIAL" as const, teacher: "Demo Teacher", date: "2027-02-15", time: "14:00", duration: 60 };
    expect(await mutateAdminLead({ ...base(), ...cmd })).toBe(true);
    const pass = adminTrial(row).pass!;
    expect(await mutateAdminLead({ ...base(), ...cmd })).toBe(false);
    expect(await mutateAdminLead({ ...base(), action: "UPDATE_LEAD", status: "TRIAL" })).toBe(false);
    const plan = { action: "PLAN_LEAD" as const, date: "2027-02-15", time: "16:00", ownerId: viewer.id };
    expect(await mutateAdminLead({ ...base(), ...plan })).toBe(true);
    expect(await mutateAdminLead({ ...base(), ...plan })).toBe(false);
    expect(await verifiedPass(pass.token)).toMatchObject({ teacher: "Demo Teacher" });
    expect(confirmedTrial(row)).toMatchObject({ starts: "2027-02-15T09:00:00.000Z" });
    expect(todayTask(row, now, staff)).toMatchObject({ followUp: "2027-02-15 16:00", teacher: "Demo Teacher" });
    vi.setSystemTime(new Date("2027-02-15T10:00:00Z"));
    expect(adminTrial(row).pass).toBeNull();
    expect(leadProgress(row.note).attendedAt).toBeNull();
    expect(await mutateAdminLead({ ...base(), action: "UPDATE_LEAD", status: "TRIAL" })).toBe(true);
    expect(await mutateAdminLead({ ...base(), action: "UPDATE_LEAD", status: "ENROLLED" })).toBe(true);
    expect(leadProgress(row.note)).toMatchObject({
      contactedAt: null, attendedAt: expect.any(String), enrolledAt: expect.any(String),
      note: "Private staff text", followUpAt: null, ownerId: viewer.id,
    });
    expect(todayTask(row, now, staff)).toBeNull();
  });

  it("does not accept non-admin owners, partial times, past dates or manual forged workflow metadata", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const plan = { action: "PLAN_LEAD", id: row.id, version: leadVersion(row), ownerId: "teacher", date: "2027-02-15", time: "13:30" };
    m.owner.mockResolvedValue(null);
    for (const bad of [plan, { ...plan, date: null }, { ...plan, time: "12:59" }, { ...plan, ownerId: null }]) {
      expect((await post(bad)).status).toBe(409);
    }
    expect(m.owner).toHaveBeenCalledWith({ where: { id: "teacher", role: "ADMIN" }, select: { id: true } });
    expect((await post({
      action: "ADD_LEAD", id: "b2b81d80-54f1-48cd-8089-c44992723611", fullName: "Demo", phone: "000000000",
      appointmentDate: "", groupName: "", note: progressNote("", { attendedAt: now.toISOString() }),
    })).status).toBe(400);
    expect(m.update).not.toHaveBeenCalled();
  });

  it("uses Tashkent boundaries and treats legacy flags as unknown, never inferred participation", () => {
    row.status = "SCHEDULED";
    row.appointmentAt = now;
    expect(todayTask(row, now, staff)).toMatchObject({ lesson: null, action: "Tasdiqni tekshirish" });
    row.status = "TRIAL";
    expect(todayTask(row, now, staff)).toMatchObject({ action: "Qatnashuvni tekshirish" });
    row.note = progressNote(row.note, { ownerId: viewer.id, followUpAt: "2027-02-15T19:00:00.000Z" });
    expect(todayTask(row, now, staff)).toBeNull();
    expect(todayTask(row, new Date("2027-02-15T19:01:00Z"), staff)).toMatchObject({ late: true, followUp: "2027-02-16 00:00" });
  });

  it("lists only real schedule/role gaps in populated groups", async () => {
    const sample = { id: "g1", name: "Group", teacher: { user: { role: "TEACHER" } } };
    m.groups.mockResolvedValue([{ ...sample, schedule: " " }, { ...sample, id: "g2", schedule: "Monday" },
      { ...sample, id: "g3", teacher: { user: { role: "STUDENT" } }, schedule: "Monday" }]);
    expect((await staffingGaps()).map(g => g.id)).toEqual(["g1", "g3"]);
    expect(m.groups.mock.calls[0][0].where.OR).toEqual([{ students: { some: {} } }, { rosterMembers: { some: {} } }]);
  });
});

const attendance = ["PRESENT", "LATE", "PRESENT", "ABSENT", "ABSENT"].map((status, i) => ({
  status, date: new Date("2027-02-0" + (i + 1) + "T00:00:00Z"), groupId: "g",
}));
const student = { id: "student", groupId: "g", group: { name: "Group" }, user: { name: "Example" }, attendances: attendance };
const days = attendance.map(mark => mark.date.toISOString().slice(0, 10));
describe("private attendance checks", () => {
  it("requires the same group's reliable preceding three sessions and two separate consecutive absence days", () => {
    const signal = reviewSignal(student, days, now)!;
    expect(signal.count).toBe(2);
    for (const marks of [
      attendance.slice(1), attendance.slice(0, -1), [...attendance.slice(0, -1), attendance[3]],
      [...attendance, { ...attendance[4], status: "PRESENT" }],
      [...attendance.slice(0, -1), { ...attendance[4], status: "EXCUSED" }],
      [...attendance.slice(0, -1), { ...attendance[4], groupId: "another" }],
    ]) expect(reviewSignal({ ...student, attendances: marks }, days, now)).toBeNull();
    expect(reviewSignal(student, days, attendance[3].date)).toBeNull();
    const day6 = { ...attendance[4], date: new Date("2027-02-06") };
    const extended = [...days, "2027-02-06"];
    expect(reviewSignal(student, extended, now)).toBeNull();
    expect(reviewSignal({ ...student, attendances: [...attendance, day6] }, extended, now)?.key).toBe(signal.key);
    expect(reviewSignal({ ...student, attendances: [...attendance, { ...day6, status: "PRESENT" }] }, extended, now)).toBeNull();
  });
  it("rechecks before storing a single pseudonymous acknowledgement and never contacts anyone", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    m.students.mockResolvedValue([student]);
    m.days.mockResolvedValue(attendance);
    const { reviews: [review] } = await pendingReviews(now);
    const form = new FormData();
    form.set("id", review.id);
    form.set("key", "a".repeat(64));
    await expect(reviewAttendance(form)).rejects.toThrow("review=stale");
    expect(m.log).not.toHaveBeenCalled();
    form.set("key", review.key);
    await expect(reviewAttendance(form)).rejects.toThrow("review=done");
    expect(m.log).toHaveBeenCalledWith({
      data: [{ id: "review-" + review.key, actorId: "staff", actorName: "Admin", role: "ADMIN", action: "Reviewed attendance change" }], skipDuplicates: true,
    });
    m.history.mockResolvedValue([{ id: "review-" + review.key }]);
    expect((await pendingReviews(now)).reviews).toEqual([]);
    await expect(reviewAttendance(form)).rejects.toThrow("review=stale");
    expect(m.log).toHaveBeenCalledTimes(1);
  });
});


type Fixture = ReturnType<typeof sample>;
function serving(fixtures: Fixture[]) {
  // Match the database seek operator and tie-breaker, not the final filter or sort.
  m.count.mockResolvedValue(fixtures.length);
  m.rows.mockImplementation(async ({ where, take, skip }: {
    where?: { id?: string; status?: string | { in: string[] }; OR?: [{ createdAt: { lt: Date } }, { createdAt: Date; id: { lt: string } }] };
    take: number; skip?: number;
  }) => fixtures.filter(r => {
    if (where?.id && r.id !== where.id) return false;
    if (typeof where?.status === "string" && r.status !== where.status) return false;
    if (typeof where?.status === "object" && !where.status.in.includes(r.status)) return false;
    if (!where?.OR) return true;
    const [, edge] = where.OR;
    return r.createdAt < where.OR[0].createdAt.lt || (r.createdAt.getTime() === edge.createdAt.getTime() && r.id < edge.id.lt);
  }).sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id)).slice(skip ?? 0, (skip ?? 0) + take));
}

describe("queue and archive beyond the first batch", () => {
  const future: Fixture[] = Array.from({ length: 200 }, (_, i) => ({
    ...sample(), id: "later-" + String(i).padStart(4, "0"), createdAt: new Date("2027-02-01"),
    note: progressNote(null, { ownerId: viewer.id, followUpAt: "2027-03-01T13:00:00.000Z" }),
  }));
  const urgent = () => ({
    ...sample(), id: "urgent", createdAt: new Date("2027-02-14"),
    note: progressNote(null, { ownerId: viewer.id, followUpAt: "2027-02-14T13:00:00.000Z" }),
  });

  it("shows the newest due lead through the Today route even with 200 older future tasks", async () => {
    serving([...future, urgent()]);
    vi.useFakeTimers();
    vi.setSystemTime(now);
    m.students.mockResolvedValue([]);
    m.groups.mockResolvedValue([]);
    const view = await OperationsPage({ searchParams: Promise.resolve({ scope: "overdue" }) });
    const children = view.props.children.props.children;
    const today = children[1];
    render(await today.type(today.props));
    expect(screen.getByRole("link", { name: /Example/ }).getAttribute("href")).toContain("lead=urgent");
    expect(screen.getByText(/1 ta vazifa/)).toBeTruthy();
  });

  it("seeks across equal timestamps, filters scope before paging, and keeps stable ties", async () => {
    const sameDate = new Date("2027-02-15T05:00:00Z");
    const pending = Array.from({ length: 21 }, (_, i) => ({
      ...sample(), id: "pending-" + String(i).padStart(4, "0"), createdAt: sameDate,
      note: i === 0 ? progressNote(null, { ownerId: "departed" }) : null,
    }));
    // Put the urgent lead after the first 200 rows even in the new scan order.
    serving(future.concat(pending, { ...urgent(), createdAt: new Date("2027-01-01") }));
    const all = await openTasks(now, 1);
    expect(all.tasks[0].id).toBe("urgent");
    const unassigned = await openTasks(now, 1, "unassigned", viewer.id);
    expect(unassigned).toMatchObject({ total: 21, pages: 2, page: 1 });
    expect(unassigned.tasks.map(r => r.id)).toEqual(pending.slice(0, 20).map(r => r.id));
    expect((await openTasks(now, 2, "unassigned")).tasks.map(r => r.id)).toEqual(["pending-0020"]);
    expect((await openTasks(now, 1, "mine", viewer.id)).tasks.map(r => r.id)).toEqual(["urgent"]);
    expect((await openTasks(now, 1, "overdue")).tasks.map(r => r.id)).toEqual(["urgent"]);
    expect((await openTasks(now, 1, "mine", "another")).total).toBe(0);
  });

  it("finds a formatted phone on the 201st newest lead through the real UI and API, with no URL or audit leak", async () => {
    serving([...future, {
      ...sample(), id: "old", fullName: "Old candidate", phone: "+000 (12) 345-6789", createdAt: new Date("2026-01-01"),
      note: progressNote("Historical", { contactedAt: "2027-02-15T07:00:00.000Z" }),
    }]);
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
      expect(url).toBe("/api/admin/leads");
      expect(init.method).toBe("POST");
      return post(JSON.parse(init.body as string));
    });
    render(<AdmissionsLeads initial={await listAdminLeads()} />);
    expect(screen.queryByText("Old candidate")).toBeNull();
    fireEvent.change(screen.getByRole("searchbox", { name: "Ism yoki telefon" }), { target: { value: "123456789" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Ariza bosqichi" }), { target: { value: "CONTACTED" } });
    await screen.findByText("Old candidate");
    expect(screen.getByRole("status").textContent).toContain("1 ta mos ariza");
    expect(m.rows).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ status: "NEW", OR: expect.any(Array) }) }));
    expect(m.update).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("does not hide a trial that already ended behind a later planned call", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    expect(await mutateAdminLead({ action: "CONFIRM_TRIAL", id: row.id, version: leadVersion(row), date: "2027-02-15", time: "14:00", duration: 60, teacher: "Demo Teacher" })).toBe(true);
    expect(await mutateAdminLead({ action: "PLAN_LEAD", id: row.id, version: leadVersion(row), ownerId: viewer.id, date: "2027-02-17", time: "16:00" })).toBe(true);
    expect(todayTask(row, now, staff)).not.toBeNull();
    const later = new Date("2027-02-16T08:00:00.000Z");
    expect(todayTask(row, later, staff)).toMatchObject({
      action: "Qatnashuvni tekshirish", late: true, followUpLate: false, followUp: "2027-02-17 16:00",
    });
  });

  it("shows a partial error instead of all-clear after a failed count", async () => {
    m.count.mockRejectedValue(new Error("synthetic unavailable"));
    m.rewards.mockResolvedValue(1);
    render(await AdminAttentionBar());
    expect(screen.getByRole("status").textContent).toContain("yuklanmadi");
    expect(screen.queryByText("Hammasi joyida")).toBeNull();
    expect(screen.getByText("1 ta mukofot soʻrovi")).toBeTruthy();
  });
});
