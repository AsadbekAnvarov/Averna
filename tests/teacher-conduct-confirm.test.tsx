import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BlacklistConfirm } from "@/components/teacher/blacklist-confirm";
import { confirmStudentBlacklist } from "@/app/teacher/students/blacklist-action";

const m = vi.hoisted(() => ({
  auth: vi.fn(), teacher: vi.fn(), findStudent: vi.fn(), update: vi.fn(),
  notify: vi.fn(), audit: vi.fn(), transaction: vi.fn(), invalidate: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/lib/db", () => ({
  db: { teacher: { findUnique: m.teacher }, $transaction: m.transaction },
}));
vi.mock("next/cache", () => ({ revalidatePath: m.invalidate }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(url); } }));

const input = (reason: string, confirm = "notify") => {
  const data = new FormData();
  data.set("studentId", "student-id");
  data.set("reason", reason);
  data.set("confirm", confirm);
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  m.auth.mockResolvedValue({ user: { id: "teacher-user", role: "TEACHER" } });
  m.teacher.mockResolvedValue({ id: "teacher" });
  m.findStudent.mockResolvedValue({ userId: "synthetic-user" });
  m.update.mockResolvedValue({ count: 1 });
  m.transaction.mockImplementation(fn => fn({
    student: { findFirst: m.findStudent, updateMany: m.update },
    notification: { create: m.notify },
    auditLog: { create: m.audit },
  }));
});

afterEach(cleanup);

describe("teacher conduct flag", () => {
  it("opens a secondary control, previews the exact notice, and resets confirmation when the reason changes", async () => {
    render(<BlacklistConfirm studentId="student-id" name="Synthetic Learner" action={confirmStudentBlacklist} />);
    const options = screen.getByText("Conduct options");
    expect(options.closest("details")?.open).toBe(false);
    fireEvent.click(options);
    const save = screen.getByRole("button", { name: "Add conduct flag and notify" }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    const reason = screen.getByLabelText("Reason for the flag");
    fireEvent.change(reason, { target: { value: "  Documented classroom incident.  " } });
    expect(screen.getByText("In-app message to Synthetic Learner:")).toBeTruthy();
    expect(screen.getByText("Reason: Documented classroom incident. Please speak to your teacher.")).toBeTruthy();
    const confirm = screen.getByRole("checkbox");
    fireEvent.click(confirm);
    expect(save.disabled).toBe(false);
    fireEvent.change(reason, { target: { value: "Documented classroom incident" } });
    expect(save.disabled).toBe(true);
    fireEvent.click(confirm);
    await confirmStudentBlacklist(new FormData(save.form!));
    expect(m.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: "student-id", group: { teacherId: "teacher" }, blacklisted: false },
      data: { blacklisted: true, blacklistReason: "Documented classroom incident" },
    });
    expect(m.notify).toHaveBeenCalledExactlyOnceWith({ data: {
      userId: "synthetic-user", type: "system", title: "Your teacher added a conduct flag",
      message: "Reason: Documented classroom incident. Please speak to your teacher.", link: "/dashboard",
    } });
    expect(m.audit).toHaveBeenCalledExactlyOnceWith({ data: {
      actorId: "teacher-user", actorName: "Teacher", role: "TEACHER", action: "Added conduct flag", detail: "studentId=student-id",
    } });
    expect(m.invalidate).toHaveBeenCalledWith("/teacher/students");
  });

  it("refuses blank or oversized reasons, absent confirmation, and a non-teacher", async () => {
    await confirmStudentBlacklist(input(" "));
    await confirmStudentBlacklist(input("a".repeat(501)));
    await confirmStudentBlacklist(input("Reason", ""));
    m.auth.mockResolvedValueOnce({ user: { id: "student-user", role: "STUDENT" } });
    await confirmStudentBlacklist(input("Reason"));
    expect(m.transaction).not.toHaveBeenCalled();
    expect(m.notify).not.toHaveBeenCalled();
  });

  it("never notifies if the student was transferred or the flag already exists", async () => {
    m.findStudent.mockResolvedValueOnce(null);
    await confirmStudentBlacklist(input("Factual reason"));
    expect(m.update).not.toHaveBeenCalled();
    m.update.mockResolvedValueOnce({ count: 0 });
    await confirmStudentBlacklist(input("Factual reason"));
    expect(m.notify).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.invalidate).not.toHaveBeenCalled();
  });
});
