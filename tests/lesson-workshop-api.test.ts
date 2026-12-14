import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { GET as getTeacher, POST as launch } from "@/app/api/teacher/lesson-workshop/route";
import { GET as getStudent, POST as vote } from "@/app/api/study/exit-ticket/route";
import { loadPatterns } from "@/lib/lesson-workshop/load-patterns";
import { createPlan, groupPatterns, homeworkDraft, MANUAL, type Pattern } from "@/lib/lesson-workshop/plans";
import { ticketSummary, validQuestion } from "@/lib/lesson-workshop/exit-ticket";

const { auth, query, transaction } = vi.hoisted(() => ({
  auth: vi.fn(), query: vi.fn(), transaction: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth }));
vi.mock("@/lib/db", () => ({ db: { $queryRaw: query, $transaction: transaction } }));

const flag = "AVERNA_EXIT_TICKETS_ENABLED";
const teacher = { user: { role: "TEACHER", id: "teacher-user" } };
const student = { user: { role: "STUDENT", id: "student-user" } };
const id = "7d3540e2-0b4f-4d53-8b2d-f5908749ba9c";
const question = { prompt: "Which time?", options: ["7 am", "9 am", "Noon"], correctIndex: 1 };
const open = { ...question, id, groupId: "class1", approve: true };
const report = { ...question, id, openedAt: new Date().toISOString(), remainingMs: 90000, counts: [0, 0, 0] };
const origin = "https://example.test";
const get = () => new Request(origin + "/ticket?group=class1");
const submit = (body: unknown, source = origin) => new Request(origin + "/ticket", {
  method: "POST", body: JSON.stringify(body), headers: { origin: source, "Content-Type": "application/json" },
});
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv(flag, "true");
  auth.mockResolvedValue(teacher);
  transaction.mockImplementation((run) => run({ $queryRaw: query }));
});
afterEach(() => { vi.unstubAllEnvs(); });

describe("Group lesson construction", () => {
  it("requires a repeated group signal, not a single student's misses", () => {
    const p: Pattern = { skill: "READING", kind: "tfng", attempts: 20, missed: 7, learners: 4 };
    expect(groupPatterns([{ ...p, learners: 1 }, { ...p, missed: 3, attempts: 3, learners: 2 }])).toEqual([]);
    const second: Pattern = { ...p, kind: "gap", learners: 3, missed: 14 };
    expect(groupPatterns([second, p])).toEqual([p, second]);
  });

  it("loads only the chosen teacher's current group, without projecting student answers", async () => {
    query.mockResolvedValue([]);
    expect(await loadPatterns("teacher-1", "group-1")).toEqual([]);
    const [sql, ...args] = query.mock.calls[0];
    const text = sql.join("?");
    expect(text).toContain('g."teacherId" = ? AND g."id" = ?');
    expect(text).toContain('s."groupId" = g."id"');
    expect(text).not.toContain('"answers"');
    expect(args).toEqual(["teacher-1", "group-1"]);
  });

  it("generates usable editable lessons, and hands off only neutral instructions sharing one objective", () => {
    for (const f of MANUAL) {
      const plan = createPlan(f);
      expect(validQuestion(plan.exit)).toBe(true);
      expect([plan.goal, plan.warmup, plan.first, plan.second, plan.key].every(Boolean)).toBe(true);
      expect(new Set(plan.versions).size).toBe(3);
      plan.key = "PRIVATE KEY";
      plan.goal = "Updated objective";
      for (let i = 0; i < 3; i++) {
        const draft = homeworkDraft(f, plan, i);
        expect(Object.keys(draft).sort()).toEqual(["description", "module", "title"]);
        expect(draft.description).toBe(plan.goal + "\n\n" + plan.versions[i]);
        expect(JSON.stringify(draft)).not.toMatch(/PRIVATE KEY|scaffold|standard|stretch/i);
      }
    }
  });

  it("does not infer performance from missing or too few responses; calls out meaningful distractors", () => {
    expect(ticketSummary(report).next).toContain("No responses");
    expect(ticketSummary({ ...report, counts: [1, 0, 1] }).next).toContain("Too few");
    expect(ticketSummary({ ...report, counts: [4, 2, 0] }).next).toContain("Compare A with B");
    expect(ticketSummary({ ...report, counts: [1, 9, 0] }).next).toContain("Move on");
    expect(ticketSummary({ ...report, counts: [0, 5, 0] }).correct).toBe(5);
  });
});

describe("Exit ticket roles and server-authoritative writes", () => {
  it("fails closed when the opt-in flag is absent, with no ticket queries", async () => {
    vi.stubEnv(flag, undefined);
    expect((await getTeacher(get())).status).toBe(404);
    expect((await launch(submit(open))).status).toBe(404);
    expect((await getStudent(get())).status).toBe(404);
    expect((await vote(submit({ id, choice: 0 }))).status).toBe(404);
    expect(query).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it("denies signed out, wrong roles and cross-origin writes", async () => {
    auth.mockResolvedValueOnce(null);
    expect((await getTeacher(get())).status).toBe(401);
    expect((await getStudent(get())).status).toBe(403);
    expect((await launch(submit(open, "https://other.test"))).status).toBe(403);
    auth.mockResolvedValue(student);
    expect((await getTeacher(get())).status).toBe(403);
    expect((await launch(submit(open))).status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  it("rejects missing approval, repeated options and forged answer identities", async () => {
    expect((await launch(submit({ ...open, approve: false }))).status).toBe(400);
    expect((await launch(submit({ ...open, options: ["X", " x", "Y"] }))).status).toBe(400);
    auth.mockResolvedValue(student);
    expect((await vote(submit({ id, choice: 1, studentId: "forged" }))).status).toBe(400);
    expect((await vote(submit({ id, choice: 3 }))).status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  it("checks group ownership under lock, and will not start a second concurrent ticket", async () => {
    query.mockResolvedValueOnce([]);
    expect((await launch(submit(open))).status).toBe(403);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, ...args] = query.mock.calls[0];
    expect(sql.join("?")).toContain('g."id" = ? AND u."id" = ? FOR UPDATE OF g');
    expect(args).toEqual([open.groupId, teacher.user.id]);
    query.mockResolvedValueOnce([{ teacherId: "owner" }]).mockResolvedValueOnce([]);
    expect((await launch(submit(open))).status).toBe(409);
    query.mockResolvedValueOnce([{ teacherId: "owner" }]).mockResolvedValueOnce([{ id }]);
    const response = await launch(submit(open));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ opened: id });
    expect(query.mock.calls.at(-1)![0].join("?")).toContain("INTERVAL '2 minutes'");
  });

  it("returns only current-group fields without leaking the key through student reads", async () => {
    auth.mockResolvedValue(student);
    const publicTicket = { id, options: question.options, prompt: question.prompt, remainingMs: 110000, answered: false };
    query.mockResolvedValueOnce([publicTicket]);
    const response = await getStudent(get());
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ ticket: publicTicket });
    const [sql, userId] = query.mock.calls[0];
    expect(userId).toBe(student.user.id);
    expect(sql.join("?")).not.toContain("correctIndex");
    expect(sql.join("?")).toContain('x."teacherId" = g."teacherId"');
    expect(sql.join("?")).toContain('x."groupId" = g."id"');
  });

  it("uses one timed membership-checked insert; closed, moved and repeated votes are never acknowledged", async () => {
    auth.mockResolvedValue(student);
    query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ ticketId: id }]);
    expect((await vote(submit({ id, choice: 0 }))).status).toBe(409);
    const response = await vote(submit({ id, choice: 1 }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ recorded: id });
    const [sql, ...args] = query.mock.calls[1];
    expect(args).toEqual([1, student.user.id, id]);
    expect(sql.join("?")).toContain('ON CONFLICT ("ticketId", "studentId") DO NOTHING');
    expect(sql.join("?")).toContain('x."closesAt" > statement_timestamp()');
    expect(sql.join("?")).toContain('g."id" = s."groupId"');
  });

  it("restricts aggregate counts to the current group and its teacher, fails closed on missing tables", async () => {
    query.mockResolvedValueOnce([{ ...report, openedAt: new Date(report.openedAt) }]);
    expect(await (await getTeacher(get())).json()).toEqual({ reports: [report] });
    const [sql, ...args] = query.mock.calls[0];
    expect(args).toEqual([teacher.user.id, "class1"]);
    expect(sql.join("?")).toContain('s."groupId" = x."groupId"');
    expect(sql.join("?")).toContain('g."teacherId" = x."teacherId"');
    query.mockRejectedValueOnce(new Error("private database detail"));
    const unavailable = await getTeacher(get());
    expect(unavailable.status).toBe(503);
    expect(await unavailable.text()).not.toContain("private database");
  });
});
