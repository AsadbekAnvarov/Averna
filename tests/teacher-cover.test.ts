import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/teacher/cover/route";
import type { CoverReply } from "@/lib/teacher/cover";

const m = vi.hoisted(() => ({
  auth: vi.fn(), teacher: { findFirst: vi.fn() }, group: { findFirst: vi.fn() },
}));
vi.mock("@/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/lib/db", () => ({ db: { teacher: m.teacher, group: m.group } }));

const course = {
  name: "B2", lessonLogs: [{ date: new Date("2026-11-30"), topic: "Linking words", notes: "Private note" }],
  homework: [{ title: "Rewrite paragraph 2", dueDate: new Date("2026-12-02"), grades: [8] }],
  students: ["Private name"],
};
const rehearse = (pairing: string) => ({
  action: "preview", groupId: "group", lessonId: "lesson", homeworkId: "task",
  pairing, hours: 1, resume: "Continue at page 3",
});
function send(id: string, command: unknown, role = "TEACHER", origin = "https://averna.test") {
  m.auth.mockResolvedValue({ user: { id, role } });
  return POST(new Request("https://averna.test/api/teacher/cover", {
    method: "POST", headers: { "Content-Type": "application/json", origin }, body: JSON.stringify(command),
  }));
}
async function expectKind<K extends CoverReply["kind"]>(id: string, command: unknown, kind: K) {
  const response = await send(id, command);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  const data = await response.json();
  expect(data.kind).toBe(kind);
  return data as Extract<CoverReply, { kind: K }>;
}
async function prepare() {
  const pair = await expectKind("sub", { action: "pair" }, "pair");
  const preview = await expectKind("owner", rehearse(pair.code), "preview");
  const issue = { action: "issue", confirmation: preview.confirmation, checked: true };
  const grant = await expectKind("owner", issue, "pass");
  return { pair, preview, issue, grant, open: { action: "open", pass: grant.code } };
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-01T09:00:00Z"));
  vi.stubEnv("NEXTAUTH_SECRET", "random-unit-test-only-secret");
  m.teacher.findFirst.mockImplementation(async ({ where }) => {
    if (where.user.role !== "TEACHER") return null;
    if (where.userId) return where.userId === "former" ? null : { id: where.userId };
    return where.id === "sub" ? { user: { name: "Cover teacher" } } : null;
  });
  m.group.findFirst.mockImplementation(async ({ where, select }) => {
    const log = select.lessonLogs.where;
    const hw = select.homework.where;
    if (where.id !== "group" || where.teacherId !== "owner" || where.teacher.user.role !== "TEACHER") return null;
    if (log.groupId !== "group" || log.teacherId !== "owner" || log.id !== "lesson") return null;
    if (hw.groupId !== "group" || hw.teacherId !== "owner" || hw.assigneeId !== null) return null;
    return { ...course, homework: hw.id.in.includes("task") ? course.homework : [] };
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

describe("Teacher-authorized cover", () => {
  it("shows exactly the approved lesson, one group assignment and resume point, not student data", async () => {
    const { open, preview, grant } = await prepare();
    const result = await expectKind("sub", open, "opened");
    expect(result.packet).toEqual({
      group: "B2", topic: "Linking words", lessonDate: course.lessonLogs[0].date.toISOString(),
      assignment: { title: "Rewrite paragraph 2", due: course.homework[0].dueDate.toISOString() },
      resume: "Continue at page 3",
    });
    expect(result.packet).toEqual(preview.packet);
    expect(JSON.stringify(result)).not.toContain("Private");
    expect(grant.code).not.toContain("Continue at page");
    expect(result.expiresAt - Date.now()).toBe(3_600_000);
    const select = m.group.findFirst.mock.calls[0][0].select;
    expect(Object.keys(select)).toEqual(["name", "lessonLogs", "homework"]);
    expect(select.lessonLogs.select).toEqual({ topic: true, date: true });
    expect(select.homework.select).toEqual({ title: true, dueDate: true });
  });
  it("excludes homework unless the owner chooses it", async () => {
    const pair = await expectKind("sub", { action: "pair" }, "pair");
    const preview = await expectKind("owner", { ...rehearse(pair.code), homeworkId: null }, "preview");
    expect(preview.packet.assignment).toBeNull();
  });
  it("denies other groups, assignments, individual tasks, unrelated lessons, self-pair and unknown fields", async () => {
    const pair = await expectKind("sub", { action: "pair" }, "pair");
    const draft = rehearse(pair.code);
    for (const patch of [{ groupId: "foreign" }, { lessonId: "other" }, { homeworkId: "individual" }]) {
      expect((await send("owner", { ...draft, ...patch })).status).toBe(403);
    }
    expect((await send("sub", draft)).status).toBe(403);
    for (const patch of [{ hours: 48 }, { notes: "private" }, { resume: " " }]) {
      expect((await send("owner", { ...draft, ...patch })).status).toBe(400);
    }
  });
  it("requires a real teacher, same-origin request and confirmation; rejects code swapping and tampering", async () => {
    const { open, pair, preview, issue } = await prepare();
    for (const id of ["owner", "unrelated", "former"]) expect((await send(id, open)).status).toBe(403);
    for (const role of ["STUDENT", "ADMIN", "PARENT"]) expect((await send("sub", open, role)).status).toBe(403);
    expect((await send("sub", open, "TEACHER", "https://elsewhere.test")).status).toBe(403);
    expect((await send("owner", { ...issue, checked: false })).status).toBe(400);
    expect((await send("unrelated", issue)).status).toBe(403);
    for (const pass of [pair.code, preview.confirmation, open.pass.slice(0, -4) + "xxxx"]) {
      expect((await send("sub", { action: "open", pass })).status).toBe(403);
    }
  });
  it("revalidates source and teacher every time, failing closed on ownership/content/role changes", async () => {
    const { open, issue } = await prepare();
    m.group.findFirst.mockResolvedValueOnce(null);
    expect((await send("sub", open)).status).toBe(403);
    m.group.findFirst.mockResolvedValueOnce({ ...course, name: "Changed" });
    expect((await send("sub", open)).status).toBe(403);
    m.group.findFirst.mockResolvedValueOnce({ ...course, homework: [] });
    expect((await send("owner", issue)).status).toBe(403);
    m.teacher.findFirst.mockResolvedValueOnce({ id: "owner" }).mockResolvedValueOnce(null);
    expect((await send("owner", issue)).status).toBe(403);
  });
  it("expires pairing after 10 minutes and access at the original preview boundary", async () => {
    const { open, pair, issue } = await prepare();
    vi.advanceTimersByTime(600_000);
    expect((await send("owner", rehearse(pair.code))).status).toBe(403);
    expect((await send("owner", issue)).status).toBe(403);
    expect((await send("sub", open)).status).toBe(200);
    vi.advanceTimersByTime(3_000_000);
    expect((await send("sub", open)).status).toBe(403);
  });
  it("fails closed when no key is configured", async () => {
    vi.stubEnv("NEXTAUTH_SECRET", "");
    vi.stubEnv("AUTH_SECRET", "");
    expect((await send("sub", { action: "pair" })).status).toBe(503);
  });
});
