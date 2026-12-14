import type { ComponentPropsWithoutRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import AdmissionsInsightsPage from "@/app/admin/admissions-insights/page";
import { readAdmissionsInsights, reportLimit, summarizeAdmissions } from "@/lib/admissions-insights";
import { leadVersion, progressNote } from "@/lib/admissions-progress";
import { mutateAdminLead } from "@/lib/admin-leads";
import { trialIntro, trialPreferences, waitlistFlag } from "@/lib/trial-preferences";

const m = vi.hoisted(() => ({
  auth: vi.fn(), user: vi.fn(), rows: vi.fn(), read: vi.fn(), update: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/lib/db", () => ({ db: {
  user: { findUnique: m.user },
  financeLead: { findMany: m.rows, findUnique: m.read, updateMany: m.update },
} }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(url); } }));
vi.mock("next/link", () => ({
  default: ({ prefetch, ...props }: ComponentPropsWithoutRef<"a"> & { prefetch?: boolean }) => <a {...props} />,
}));
vi.mock("@/components/admin/admin-header", () => ({ AdminHeader: () => null }));
vi.mock("@/components/account-notice", () => ({ AccountNotice: () => <div>Denied</div> }));

const now = new Date("2027-01-01T19:01:00Z"); // 00:01 Saturday in Tashkent.
const origin = trialIntro + " · Qayerdan bildi: Instagram";
const wish = origin + " · Daraja: B1 · Qulay vaqt: kechqurun · Qulay kunlar: Du, Ch, Ju";
const request = (note: string | null, status = "NEW") => ({
  id: "private-row", createdAt: new Date("2027-01-01T04:00:00Z"), status, note, appointmentAt: null as Date | null,
});
const page = (query: Record<string, string | string[]> = {}) => AdmissionsInsightsPage({ searchParams: Promise.resolve(query) });

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.stubEnv("AVERNA_TRIAL_SECRET", "private-test-only");
  m.auth.mockResolvedValue({ user: { id: "admin", role: "ADMIN" } });
  m.user.mockResolvedValue({ role: "ADMIN", image: null });
  m.rows.mockResolvedValue([]);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllEnvs(); });

describe("schedule requests and confirmed appointments", () => {
  it("counts one combination per request, fills gaps from the chosen group and separates open waitlist", () => {
    const group = " · Tanlov: Private class, B1, Du, Ch, Ju 17:00, Private teacher";
    const result = summarizeAdmissions([
      request(wish + " · " + waitlistFlag),
      request(origin + group + " · " + waitlistFlag, "LOST"),
      request(origin + " · Qulay kunlar: Ju, Ch, Du, Sh" + group),
      request(trialIntro + " · Qulay vaqt: ertalab"),
      request("Private note · Qulay vaqt: ertalab · Qayerdan bildi: Instagram"),
      request(null),
    ], now);
    expect(result.totals).toMatchObject({ requests: 6, preferences: 4, waiting: 1, upcoming: 0 });
    expect(result.demand).toHaveLength(3);
    expect(result.demand[0]).toEqual({
      level: "B1", time: "kechqurun", days: "Du, Ch, Ju", requests: 2, chosen: 1, flagged: 2, waiting: 1,
    });
    expect(result.demand[1].days).toBe("Du, Ch, Ju, Sh");
    expect(result.channels.find(c => c.source === "unknown")?.requests).toBe(3);
    expect(JSON.stringify(result)).not.toMatch(/private|AvernaTrial|AvernaIntake/i);
  });

  it("never treats free text or duplicate answers as known fields", () => {
    expect(trialPreferences(wish + " · Qayerdan bildi: Telegram")?.source).toBe("unknown");
    expect(trialPreferences(trialIntro + " · Qayerdan bildi: ref-123 · Daraja: Private · Qulay kunlar: Du, Du\n · Qulay vaqt: ertalab"))
      .toMatchObject({ source: "unknown", level: null, time: null, days: null });
  });

  it("tracks an actual booking on Sunday morning, then a recorded visit and only then an enrollment", async () => {
    const row = request(wish + " · " + waitlistFlag);
    m.read.mockImplementation(async () => ({ ...row }));
    m.update.mockImplementation(async ({ data }) => { Object.assign(row, data); return { count: 1 }; });
    const inspect = () => summarizeAdmissions([row], new Date());
    expect(await mutateAdminLead({
      action: "CONFIRM_TRIAL", id: row.id, version: leadVersion(row),
      teacher: "Private Teacher", date: "2027-01-03", time: "00:30", duration: 60,
    })).toBe(true);
    expect(inspect().upcoming).toEqual([{ day: "Ya", period: "ertalab", bookings: 1 }]);
    expect(inspect().demand[0]).toMatchObject({ time: "kechqurun", days: "Du, Ch, Ju", waiting: 0, flagged: 1 });
    expect(inspect().totals.attended).toBe(0);
    expect(summarizeAdmissions([{ ...row, id: "different" }], now).totals.upcoming).toBe(0);
    vi.setSystemTime(new Date("2027-01-02T20:31:00Z"));
    expect(inspect().totals).toMatchObject({ attended: 0, upcoming: 0 });
    const update = (status: "TRIAL" | "ENROLLED") => mutateAdminLead({
      action: "UPDATE_LEAD", id: row.id, version: leadVersion(row), status,
    });
    expect(await update("TRIAL")).toBe(true);
    expect(inspect().totals).toMatchObject({ attended: 1, converted: 0 });
    expect(await update("ENROLLED")).toBe(true);
    expect(inspect().channels.find(c => c.source === "instagram")).toMatchObject({ requests: 1, attended: 1, converted: 1 });
  });

  it("does not invent visits for legacy, future or unverified records, or conversions for reversed dates", () => {
    const attendedAt = "2027-01-01T05:00:00Z";
    const result = summarizeAdmissions([
      request(trialIntro, "ENROLLED"), request(null, "TRIAL"),
      { ...request(null, "SCHEDULED"), appointmentAt: new Date("2027-01-03") },
      request(progressNote(null, { attendedAt }), "LOST"),
      request(progressNote(null, { attendedAt: "2027-01-04T05:00:00Z" }), "TRIAL"),
      request(progressNote(null, { attendedAt, enrolledAt: "2027-01-01T04:30:00Z" }), "ENROLLED"),
    ], now);
    expect(result.totals).toMatchObject({ requests: 6, upcoming: 0, attended: 2, converted: 0, otherEnrolled: 2 });
    expect(result.channels.find(c => c.source === "unknown")).toMatchObject({ requests: 6, attended: 2, converted: 0 });
  });
});

describe("staff-only reporting page", () => {
  it("denies absent, non-admin and stale admin sessions before reading any applications", async () => {
    m.auth.mockResolvedValueOnce(null);
    await expect(page()).rejects.toThrow("/auth/signin");
    m.auth.mockResolvedValueOnce({ user: { id: "teacher", role: "TEACHER" } });
    expect(render(await page()).container.textContent).toBe("Denied");
    expect(m.user).not.toHaveBeenCalled();
    m.user.mockResolvedValueOnce({ role: "TEACHER" });
    expect(render(await page()).container.textContent).toBe("Denied");
    expect(m.rows).not.toHaveBeenCalled();
  });

  it("limits by Tashkent creation days, never retrieves contact fields and flags incomplete results", async () => {
    m.rows.mockResolvedValue(Array.from({ length: reportLimit + 1 }, () => request(null)));
    const report = await readAdmissionsInsights(7, now);
    expect(m.rows).toHaveBeenCalledWith({
      where: { createdAt: { gte: new Date("2026-12-26T19:00:00Z"), lte: now } },
      select: { id: true, status: true, appointmentAt: true, note: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: reportLimit + 1,
    });
    expect(report.limited).toBe(true);
    expect(report.totals.requests).toBe(reportLimit);
  });

  it("renders only aggregate labels and counts, preserving period across waitlist filters", async () => {
    const note = progressNote(wish + " · " + waitlistFlag + "\nPrivate 900000000", { ownerId: "private-owner" });
    m.rows.mockResolvedValue([request(note), request(trialIntro + " · Daraja: C2"), request(null, "ENROLLED")]);
    const { container } = render(await page({ days: "7", waiting: "1" }));
    expect(container.textContent).toContain("Instagram");
    expect(container.textContent).toContain("Nomaʼlum");
    expect(container.textContent).toContain("Du, Ch, Ju");
    expect(container.textContent).not.toContain("C2");
    expect(container.innerHTML).not.toMatch(/private|900000000|AvernaIntake|NaN|Infinity/i);
    expect(screen.getByRole("link", { name: "Barcha jadvallar" }).getAttribute("href")).toBe("/admin/admissions-insights?days=7#demand");
    expect(screen.getByRole("link", { name: "90 kun" }).getAttribute("href")).toContain("?days=90&waiting=1");
  });

  it("defaults invalid periods, and distinguishes empty results from a failed read", async () => {
    const empty = render(await page({ days: ["7", "90"] }));
    expect(screen.getByRole("link", { name: "30 kun" }).getAttribute("aria-current")).toBe("page");
    expect(empty.container.textContent).toContain("arizalar yoʻq");
    empty.unmount();
    m.rows.mockRejectedValueOnce(new Error("Private backend error"));
    render(await page());
    expect(screen.getByRole("alert").textContent).not.toMatch(/private|arizalar yoʻq/i);
  });
});
