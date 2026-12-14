import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TeacherToolkit from "@/app/teacher/toolkit/page";
import AdminToolkit from "@/app/admin/toolkit/page";
import { classifyRosterAssignment } from "@/lib/admin/roster-assignment";
import { ADMIN_NAV, STUDENT_NAV, TEACHER_NAV, activeNavHref } from "@/components/layout/portal-navigation";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  redirect: vi.fn((href: string) => { throw new Error(`redirect:${href}`); }),
}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe("role-specific staff tools", () => {
  it("never allows a student to open either toolkit directly", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "fixture-student", role: "STUDENT" } });
    await expect(TeacherToolkit()).rejects.toThrow("redirect:/dashboard");
    await expect(AdminToolkit()).rejects.toThrow("redirect:/dashboard");
  });

  it("checks the correct staff role and shows no enabled link for unprovisioned teacher tools", async () => {
    vi.stubEnv("AVERNA_EXIT_TICKETS_ENABLED", "false");
    vi.stubEnv("AVERNA_TEACHER_CALIBRATION_ENABLED", "0");
    mocks.auth.mockResolvedValue({ user: { id: "fixture-teacher", role: "TEACHER" } });
    render(await TeacherToolkit());
    expect(screen.getByRole("link", { name: /open: lesson workshop/i }).getAttribute("href")).toBe("/teacher/lesson-workshop");
    expect(screen.queryByRole("link", { name: /open: blind scoring/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /open: two-minute/i })).toBeNull();
    expect(screen.getAllByText("Not yet available in this environment.")).toHaveLength(2);
    await expect(AdminToolkit()).rejects.toThrow("redirect:/teacher/dashboard");
  });

  it("lets an admin open operations without turning on optional lesson moves", async () => {
    vi.stubEnv("DATED_LESSON_OVERRIDES", "0");
    mocks.auth.mockResolvedValue({ user: { id: "fixture-admin", role: "ADMIN" } });
    render(await AdminToolkit());
    expect(screen.getByRole("link", { name: /Bugungi vazifalar va qabul/i }).getAttribute("href")).toBe("/admin/operations");
    expect(screen.getByText(/Dars vaqtini ko‘chirish hali yoqilmagan/)).toBeTruthy();
    await expect(TeacherToolkit()).rejects.toThrow("redirect:/admin/dashboard");
  });

  it("highlights new tools under one role-appropriate navigation item without adding student menu shortcuts", () => {
    expect(activeNavHref("/teacher/lesson-workshop", TEACHER_NAV.flatMap((s) => s.items))).toBe("/teacher/toolkit");
    expect(activeNavHref("/admin/change-control", ADMIN_NAV.flatMap((s) => s.items))).toBe("/admin/toolkit");
    expect(activeNavHref("/teacher/lesson-workshop", STUDENT_NAV.flatMap((s) => s.items))).toBeNull();
  });
});

describe("initial enrolment and roster transfers", () => {
  const blank = { groupId: null, level: null };
  const assigned = { groupId: "a", level: "B1" };

  it("permits an ordinary first enrolment and changing level within the same group", () => {
    expect(classifyRosterAssignment(blank, assigned)).toBe("enroll");
    expect(classifyRosterAssignment(assigned, { groupId: "a", level: "B2" })).toBe("level");
    expect(classifyRosterAssignment(assigned, assigned)).toBe("unchanged");
  });

  it("requires change control for both a group switch and unassignment", () => {
    expect(classifyRosterAssignment(assigned, { groupId: "b", level: "B1" })).toBe("transfer");
    expect(classifyRosterAssignment(assigned, blank)).toBe("transfer");
  });
});
