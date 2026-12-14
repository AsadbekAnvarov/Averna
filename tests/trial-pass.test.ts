// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adminTrial, confirmTrial, confirmTrialCommand, verifiedPass } from "@/lib/trial-pass";
import { trialCalendar, trialMap } from "@/lib/trial-calendar";
import { publicTrialGroups } from "@/lib/trial-groups";
import { matchesTrialGroup } from "@/lib/trial-options";
import { POST } from "@/app/api/public/trial/pass/route";
import { createTrialLead, validateTrialRequest } from "@/lib/trial-lead";
import { leadVersion } from "@/lib/admissions-progress";
import { mutateAdminLead } from "@/lib/admin-leads";

const m = vi.hoisted(() => ({
  read: vi.fn(), update: vi.fn(), group: vi.fn(), create: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db: {
  financeLead: { findUnique: m.read, updateMany: m.update, create: m.create, findFirst: async () => null },
  group: { findMany: m.group }, user: { findMany: async () => [] },
} }));
vi.mock("@/lib/notifications", () => ({ notifyUsers: async () => {} }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-01T06:00:00Z"));
  vi.stubEnv("AVERNA_TRIAL_SECRET", "synthetic-tests-only-averna");
  vi.stubEnv("AVERNA_PUBLIC_TRIAL_GROUPS", "");
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

const testGroup = { groupId: "private-id", code: "code", name: "Synthetic group", teacher: "Demo Teacher", level: "B1", days: [1,3,5], time: "17:00", through: "2027-01-08", availability: "waitlist" };
describe("public group finder", () => {
  it("withholds all groups by default and excludes invalid, expired and removed publications", async () => {
    expect(await publicTrialGroups()).toEqual([]);
    expect(m.group).not.toHaveBeenCalled();
    vi.stubEnv("AVERNA_PUBLIC_TRIAL_GROUPS", JSON.stringify([{ ...testGroup, through: "2026-12-31" }]));
    expect(await publicTrialGroups()).toEqual([]);
    vi.stubEnv("AVERNA_PUBLIC_TRIAL_GROUPS", JSON.stringify([testGroup]));
    m.group.mockResolvedValue([]);
    expect(await publicTrialGroups()).toEqual([]);
  });
  it("shows only the approved description; checks all teaching days and the time of day", async () => {
    vi.stubEnv("AVERNA_PUBLIC_TRIAL_GROUPS", JSON.stringify([testGroup]));
    m.group.mockResolvedValue([{ id: "private-id" }]);
    const [g] = await publicTrialGroups();
    expect(g).not.toHaveProperty("groupId");
    expect(m.group.mock.calls[0][0].select).toEqual({ id: true });
    expect(matchesTrialGroup(g, "B1", [1,3,5,7], "evening")).toBe(true);
    expect(matchesTrialGroup(g, "B1", [1,3], "evening")).toBe(false);
    expect(matchesTrialGroup(g, "B2")).toBe(false);
    expect(matchesTrialGroup(g, "B1", [], "morning")).toBe(false);
    await createTrialLead({ name: "Demo", phone: "+998000000000", days: [1,3,5], level: "B1", groupCode: "code" });
    expect(m.create.mock.calls[0][0].data.note).toContain("Kutish roʻyxati");
    expect(m.create.mock.calls[0][0].data.groupName).toBe("Synthetic group");
  });
  it("validates choices and treats a removed offer as a request, not a reservation", async () => {
    expect(validateTrialRequest({ name: "Test", phone: "901234567", days: [0, 8] }).ok).toBe(false);
    await createTrialLead({ name: "Test", phone: "+998000000000", days: [2,4], groupCode: "unknown" });
    const data = m.create.mock.calls[0][0].data;
    expect(data.note).toContain("Se, Pa");
    expect(data.note).toContain("Kutish roʻyxati");
    expect(data.groupName).toBeUndefined();
    expect(data.appointmentAt).toBeUndefined();
  });
});

const command = {
  action: "CONFIRM_TRIAL" as const, id: "lead-secret", teacher: "Demo Teacher", date: "2027-01-02", time: "09:15", duration: 90,
};
function setup() {
  const row = { id: command.id, note: "Private staff note", status: "NEW", appointmentAt: null as Date | null };
  m.read.mockImplementation(async () => ({ ...row }));
  m.update.mockImplementation(async ({ data }) => { Object.assign(row, data); return { count: 1 }; });
  return row;
}
function openPass(token: string) {
  return POST(new Request("https://averna.test/api/public/trial/pass", {
    method: "POST", headers: { origin: "https://averna.test" }, body: JSON.stringify({ token }),
  }));
}
describe("confirmed lesson passes", () => {
  it("cannot convert a mere lead, status flag, invalid date or past time to a pass", async () => {
    const row = setup();
    expect(adminTrial(row).pass).toBeNull();
    expect(adminTrial({ ...row, status: "SCHEDULED", appointmentAt: new Date("2027-02-01") }).pass).toBeNull();
    expect(confirmTrialCommand.safeParse({ ...command, date: "2027-02-30" }).success).toBe(false);
    expect(confirmTrialCommand.safeParse({ ...command, time: "25:00" }).success).toBe(false);
    expect(await confirmTrial({ ...command, date: "2026-12-29" })).toBe(false);
    expect(m.update).not.toHaveBeenCalled();
  });
  it("exposes only the confirmed appointment; UTC and iCalendar folding are correct", async () => {
    const row = setup();
    expect(await confirmTrial(command)).toBe(true);
    const { pass, note } = adminTrial(row);
    expect(note).toBe("Private staff note");
    expect(pass?.token).not.toContain(command.id);
    const response = await openPass(pass!.token);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const data = await response.json();
    expect(data).toEqual({ uid: expect.any(String), starts: "2027-01-02T04:15:00.000Z", teacher: "Demo Teacher", duration: 90 });
    const file = trialCalendar(data, "Первый урок".repeat(8));
    expect(file).toContain("DTSTART:20270102T041500Z");
    expect(file).toContain("DTEND:20270102T054500Z");
    expect(file).toContain(trialMap);
    expect(file).not.toContain(pass!.token);
    expect(file.split("\r\n").every(line => Buffer.byteLength(line) <= 75)).toBe(true);
  });
  it("rejects tampering, changed dates, cancellation, reactivation and expiry", async () => {
    const row = setup();
    await confirmTrial(command);
    const token = adminTrial(row).pass!.token;
    expect((await openPass("broken")).status).toBe(404);
    expect(await verifiedPass(token + "x")).toBeNull();
    await confirmTrial({ ...command, time: "10:00" });
    expect(await verifiedPass(token)).toBeNull();
    const second = adminTrial(row).pass!.token;
    await mutateAdminLead({ action: "UPDATE_LEAD", id: row.id, status: "LOST", version: leadVersion(row) });
    expect(await verifiedPass(second)).toBeNull();
    expect(await mutateAdminLead({ action: "UPDATE_LEAD", id: row.id, status: "SCHEDULED", version: leadVersion(row) })).toBe(false);
    expect(await mutateAdminLead({ action: "UPDATE_LEAD", id: row.id, status: "NEW", version: leadVersion(row) })).toBe(true);
    expect(await verifiedPass(second)).toBeNull();
    await confirmTrial(command);
    const third = adminTrial(row).pass!.token;
    vi.setSystemTime(new Date("2027-01-02T05:45:00Z"));
    expect(await verifiedPass(third)).toBeNull();
  });
});
