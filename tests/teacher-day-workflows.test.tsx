import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import TeacherAttendancePage from "@/app/teacher/attendance/page";
import LessonLogPage from "@/app/teacher/lessons/page";
import { fillUnmarkedPresent, saveAttendance } from "@/app/teacher/attendance/actions";
import { TodayPanel } from "@/components/teacher/today-panel";
import { TeacherAttentionBar } from "@/components/teacher/attention-bar";
import { PendingReviewsCard } from "@/components/review/pending-reviews-card";
import { lessonDate, schoolToday } from "@/lib/teacher/lesson-context";

const m = vi.hoisted(() => ({
  auth: vi.fn(), teacher: vi.fn(), groups: vi.fn(), findGroup: vi.fn(), dates: vi.fn(), logs: vi.fn(), read: vi.fn(),
  create: vi.fn(), update: vi.fn(), unread: vi.fn(), transaction: vi.fn(), revalidate: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  db: {
    teacher: { findUnique: m.teacher }, group: { findMany: m.groups },
    lessonLog: { findMany: m.logs }, attendance: { findMany: m.read }, message: { count: m.unread }, $transaction: m.transaction,
  },
}));
vi.mock("@/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/lib/change-control/dates", () => ({ lessonsEnabled: () => true, calendarDates: m.dates }));
vi.mock("@/components/teacher/teacher-header", () => ({ TeacherHeader: () => null }));
vi.mock("@/components/qr-checkin", () => ({ QrCheckin: () => <div>QR fixture</div> }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidate }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(path); } }));

const students = [
  { id: "s1", user: { name: "Synthetic absent" } },
  { id: "s2", user: { name: "Synthetic late" } },
  { id: "s3", user: { name: "Synthetic excused" } },
  { id: "s4", user: { name: "Synthetic unmarked" } },
];
const groupA = { id: "a", name: "First A", schedule: "Chor · 16:00–17:00", teacherId: "teacher", students };
const groupB = { id: "b", name: "Next B", schedule: "Sesh · 18:00–19:00", teacherId: "teacher", students };
const existing = [
  { id: "entry1", studentId: "s1", status: "ABSENT" },
  { id: "entry2", studentId: "s2", status: "LATE" },
  { id: "entry3", studentId: "s3", status: "EXCUSED" },
];
const scope = { group: "b", date: "2026-12-14" };
const formData = (values: Record<string, string> = {}) => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ groupId: "b", date: "2026-12-14", ...values })) data.set(key, value);
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-13T22:30:00Z")); // Monday in Fergana, Sunday UTC.
  m.auth.mockResolvedValue({ user: { id: "teacher-user", name: "Teacher", role: "TEACHER" } });
  m.teacher.mockResolvedValue({ id: "teacher", groups: [groupA, groupB] });
  m.groups.mockResolvedValue([groupA, groupB]);
  m.findGroup.mockResolvedValue(groupB);
  m.dates.mockResolvedValue({ rows: [], unavailable: false });
  m.read.mockResolvedValue(existing);
  m.logs.mockResolvedValue([]);
  m.unread.mockResolvedValue(0);
  m.transaction.mockImplementation(async fn => fn({
    group: { findFirst: m.findGroup },
    attendance: { findMany: m.read, createMany: m.create, update: m.update },
  }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("teacher lesson context", () => {
  it("uses the Fergana day and rejects impossible dates", () => {
    expect(schoolToday()).toBe("2026-12-14");
    expect(lessonDate("2026-02-30")).toBeNull();
    expect(lessonDate(["2026-12-14"])).toBeNull();
    expect(lessonDate("2028-02-29")).toBe("2028-02-29");
  });

  it("opens tomorrow's non-first group and exact date from Today in both routes, with no early write", async () => {
    render(await TodayPanel({ teacherId: "teacher" }));
    expect(screen.getByText("Next B")).toBeTruthy();
    expect(screen.getByText("Tomorrow · 18:00")).toBeTruthy();
    const attendanceHref = screen.getByRole("link", { name: "View roll call" }).getAttribute("href")!;
    const lessonHref = screen.getByRole("link", { name: "View log" }).getAttribute("href")!;
    expect(attendanceHref).toBe("/teacher/attendance?group=b&date=2026-12-15");
    expect(lessonHref).toBe("/teacher/lessons?group=b&date=2026-12-15");
    cleanup();
    const params = new URLSearchParams(attendanceHref.split("?")[1]);
    render(await TeacherAttendancePage({ searchParams: Promise.resolve(Object.fromEntries(params)) }));
    expect(screen.getByText("Next B — Roll Call")).toBeTruthy();
    expect(screen.getByLabelText("Date:")).toHaveProperty("value", "2026-12-15");
    expect(screen.queryByText("QR fixture")).toBeNull();
    expect(screen.queryByRole("button", { name: /Save Attendance/ })).toBeNull();
    expect(m.read).toHaveBeenCalledWith(expect.objectContaining({
      where: { groupId: "b", date: { gte: new Date("2026-12-15Z"), lt: new Date("2026-12-16Z") } },
    }));
    cleanup();
    render(await LessonLogPage({ searchParams: Promise.resolve({ group: "b", date: "2026-12-15" }) }));
    expect(screen.getByText("Next B · 2026-12-15")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save Lesson" })).toBeNull();
  });

  it("uses the actual moved date and a date-bound lesson form, never falling back from a foreign group", async () => {
    m.dates.mockResolvedValue({
      rows: [{ groupId: "b", originalAt: new Date("2026-12-15T13:00:00Z"), startAt: new Date("2026-12-14T11:00:00Z") }],
      unavailable: false,
    });
    render(await TodayPanel({ teacherId: "teacher" }));
    expect(screen.getByRole("link", { name: "Log lesson" }).getAttribute("href")).toBe("/teacher/lessons?group=b&date=2026-12-14");
    cleanup();
    render(await LessonLogPage({ searchParams: Promise.resolve(scope) }));
    expect(screen.getByLabelText("Date")).toHaveProperty("value", "2026-12-14");
    expect(screen.getByText("Next B · 2026-12-14")).toBeTruthy();
    cleanup();
    render(await TeacherAttendancePage({ searchParams: Promise.resolve({ ...scope, group: "foreign" }) }));
    expect(screen.getByRole("alert").textContent).toContain("unavailable");
    expect(screen.queryByRole("button", { name: /Save Attendance/ })).toBeNull();
    expect(m.read).not.toHaveBeenCalled();
  });
});

describe("attendance writes", () => {
  it("loads the explicit day and fills only unmarked after confirmation, not changing existing exceptions or notes", async () => {
    render(await TeacherAttendancePage({ searchParams: Promise.resolve(scope) }));
    const unmarked = screen.getByRole("group", { name: "Attendance for Synthetic unmarked" });
    expect(within(unmarked).getByRole("radio", { name: "Present" })).toHaveProperty("checked", false);
    expect(screen.getByRole("radio", { name: "Late", checked: true })).toBeTruthy();
    expect(screen.getByText("Fill unmarked as present").closest("details")?.open).toBe(false);
    const summary = screen.getByText("Fill unmarked as present");
    fireEvent.click(summary);
    expect(summary.closest("details")?.open).toBe(true);
    const button = screen.getByRole("button", { name: "Confirm fill" }) as HTMLButtonElement;
    await fillUnmarkedPresent(new FormData(button.form!));
    expect(m.transaction).not.toHaveBeenCalled();
    await expect(fillUnmarkedPresent(new FormData(button.form!, button))).rejects.toThrow("group=b&date=2026-12-14&outcome=saved");
    expect(m.transaction.mock.calls[0][1]).toEqual({ isolationLevel: "Serializable" });
    expect(m.create).toHaveBeenCalledExactlyOnceWith({
      data: [{ studentId: "s4", status: "PRESENT", date: new Date("2026-12-14Z"), groupId: "b", teacherId: "teacher" }],
    });
    expect(m.update).not.toHaveBeenCalled();
  });

  it("does not fill anything for a non-teacher, an unowned group, a malformed date, or a future day", async () => {
    await fillUnmarkedPresent(formData({ date: "2026-02-30", confirm: "yes" }));
    await fillUnmarkedPresent(formData({ date: "2026-12-15", confirm: "yes" }));
    m.auth.mockResolvedValueOnce({ user: { id: "student", role: "STUDENT" } });
    await fillUnmarkedPresent(formData({ confirm: "yes" }));
    expect(m.transaction).not.toHaveBeenCalled();
    m.findGroup.mockResolvedValueOnce(null);
    await fillUnmarkedPresent(formData({ groupId: "foreign", confirm: "yes" }));
    expect(m.findGroup).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "foreign", teacherId: "teacher" } }));
    expect(m.read).not.toHaveBeenCalled();
    expect(m.create).not.toHaveBeenCalled();
  });

  it("changes only deliberate manual edits and stops if another person changed the same mark", async () => {
    render(await TeacherAttendancePage({ searchParams: Promise.resolve(scope) }));
    fireEvent.click(within(screen.getByRole("group", { name: "Attendance for Synthetic absent" })).getByRole("radio", { name: "Present" }));
    const btn = screen.getByRole("button", { name: /Save Attendance/ }) as HTMLButtonElement;
    const data = new FormData(btn.form!);
    await expect(saveAttendance(data)).rejects.toThrow("outcome=saved");
    expect(m.update).toHaveBeenCalledExactlyOnceWith({ where: { id: "entry1" }, data: { status: "PRESENT" } });
    expect(m.create).not.toHaveBeenCalled();
    m.update.mockClear();
    m.read.mockResolvedValue([{ ...existing[0], status: "LATE" }, ...existing.slice(1)]);
    await expect(saveAttendance(data)).rejects.toThrow("outcome=changed");
    expect(m.update).not.toHaveBeenCalled();
    expect(m.create).not.toHaveBeenCalled();
  });
});

describe("teacher review status", () => {
  it("does not show zero when there are no classic homework submissions but 3 exam reviews", async () => {
    const reviews = Promise.resolve({
      total: 3, noTeacherProfile: false, truncated: false, top: [],
      stats: { writing: 2, speaking: 1, homework: 0, mock: 0, practice: 3 },
    });
    render(<>{await TeacherAttentionBar({ toGrade: 0, userId: "teacher-user", reviews })}{await PendingReviewsCard({ summary: reviews })}</>);
    expect(screen.getByRole("link", { name: "3 Writing / Speaking to review" }).getAttribute("href")).toBe("/teacher/reviews");
    expect(screen.queryByText(/No pending homework/)).toBeNull();
    expect(screen.getByText("2 Writing · 1 Speaking — last 30 days")).toBeTruthy();
  });

  it("does not turn failed reads into the green empty state", async () => {
    const reviews = Promise.resolve(null);
    render(<>{await TeacherAttentionBar({ toGrade: 0, userId: "teacher-user", reviews })}{await PendingReviewsCard({ summary: reviews })}</>);
    expect(screen.queryByText(/No pending homework/)).toBeNull();
    expect(screen.getByText("The review count is unavailable.")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Some counts are unavailable.");
  });
});
