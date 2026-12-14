// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const mock = vi.hoisted(() => ({
  auth: vi.fn(), teacher: vi.fn(), reserve: vi.fn(), read: vi.fn(), write: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: mock.auth }));
vi.mock("@/lib/security/rate-limit", () => ({ reserveLimits: mock.reserve }));
vi.mock("@/lib/db", () => ({
  db: { teacher: { findFirst: mock.teacher }, $queryRaw: mock.read, $executeRaw: mock.write },
}));

import { POST } from "@/app/api/teacher/calibration/route";
import { calibrationId, loadRounds, pairingCode, pairingTarget } from "@/lib/teacher/calibration-store";
import { compareRatings, parseRating, samples } from "@/lib/teacher/calibration";

const key = "isolated-test-secret-only";
const sampleId = samples[0].id;
const rating = {
  taskAchievement: { band: 6, paragraph: 1 },
  coherenceCohesion: { band: 6.5, paragraph: 2 },
  lexicalResource: { band: 7, paragraph: 3 },
  grammarAccuracy: { band: 7, paragraph: 4 },
};
const peer = { ...rating, taskAchievement: { band: 6.5, paragraph: 4 }, lexicalResource: { band: 5.5, paragraph: 2 } };
const start = () => ({ action: "start", sampleId, rating, code: pairingCode("peer", key) });
const finish = { action: "finish", sampleId, rating: peer, id: calibrationId("teacher", "peer", sampleId) };
function send(body: unknown, origin = "https://averna.test") {
  return POST(new Request("https://averna.test/api/teacher/calibration", {
    method: "POST", headers: { origin }, body: JSON.stringify(body),
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("AVERNA_TEACHER_CALIBRATION_ENABLED", "1");
  vi.stubEnv("NEXTAUTH_SECRET", key);
  mock.auth.mockResolvedValue({ user: { id: "user", role: "TEACHER" } });
  mock.teacher.mockResolvedValue({ id: "teacher" });
  mock.reserve.mockResolvedValue({ ok: true });
  mock.write.mockResolvedValue(1);
});
afterEach(() => vi.unstubAllEnvs());

describe("paired calibration validation", () => {
  it("uses expiring codes scoped to the same signing key", () => {
    const now = Date.now();
    const code = pairingCode("peer", key, now);
    expect(pairingTarget(code, key, now)).toBe("peer");
    expect(pairingTarget(code, "other centre", now)).toBeNull();
    expect(pairingTarget(code.slice(0, -2) + "++", key, now)).toBeNull();
    expect(pairingTarget(code, key, now + 2 * 60 * 60 * 1000)).toBeNull();
    expect(calibrationId("a", "b", sampleId)).toEqual(calibrationId("b", "a", sampleId));
    expect(calibrationId("a", "b", sampleId)).not.toEqual(calibrationId("b", "a", samples[1].id));
  });
  it("accepts only well-formed criterion bands and pointers to real sample paragraphs", () => {
    expect(parseRating(samples[0], rating)).toEqual(rating);
    for (const item of [
      null, { ...rating, essay: "no extra content" }, { ...rating, taskAchievement: { band: 6, paragraph: 5 } },
      { ...rating, taskAchievement: { band: 6.7, paragraph: 1 } },
      { ...rating, taskAchievement: { band: 10, paragraph: 1 } },
      { ...rating, taskAchievement: { band: 6, paragraph: 1, note: "essay" } },
    ]) expect(parseRating(samples[0], item)).toBeNull();
  });
  it("compares actual bands rather than declaring one reader right", () => {
    const rows = compareRatings(samples[0], rating, peer);
    expect(rows[0]).toMatchObject({ label: "Lexical Resource", gap: 1.5, discuss: true });
    expect(rows[1]).toMatchObject({ label: "Task Achievement", gap: 0.5, discuss: false });
    expect(rows.filter((r) => r.discuss)).toHaveLength(1);
    expect(compareRatings(samples[1], rating, peer)[1].label).toBe("Task Response");
  });
});

describe("teacher-only calibration boundaries", () => {
  it("is opt-in and fails closed without a usable secret", async () => {
    vi.stubEnv("AVERNA_TEACHER_CALIBRATION_ENABLED", "");
    expect((await send(start())).status).toBe(503);
    vi.stubEnv("AVERNA_TEACHER_CALIBRATION_ENABLED", "1");
    vi.stubEnv("NEXTAUTH_SECRET", "tiny");
    expect((await send(start())).status).toBe(503);
    expect(mock.teacher).not.toHaveBeenCalled();
    expect(mock.write).not.toHaveBeenCalled();
  });
  it("rejects cross-site requests, anonymous or non-teacher users and missing profiles", async () => {
    expect((await send(start(), "https://elsewhere.test")).status).toBe(403);
    mock.auth.mockResolvedValueOnce(null);
    expect((await send(start())).status).toBe(401);
    for (const role of ["ADMIN", "PARENT", "STUDENT"]) {
      mock.auth.mockResolvedValueOnce({ user: { id: "user", role } });
      expect((await send(start())).status).toBe(403);
    }
    mock.teacher.mockResolvedValueOnce(null);
    expect((await send(start())).status).toBe(403);
    expect(mock.write).not.toHaveBeenCalled();
  });
  it("denies self-pairing, forged fields, unknown samples, excessive payloads and rate exhaustion", async () => {
    for (const body of [
      { ...start(), code: pairingCode("teacher", key) },
      { ...start(), code: "peer" },
      { ...start(), firstTeacherId: "other" },
      { ...finish, secondTeacherId: "other" },
      { ...start(), sampleId: "live-submission" },
      { ...start(), code: "a".repeat(8192) },
    ]) expect((await send(body)).status).toBe(400);
    mock.reserve.mockResolvedValueOnce({ ok: false });
    expect((await send(start())).status).toBe(429);
    expect(mock.write).not.toHaveBeenCalled();
  });
  it("commits only the caller's signed pair and immutable synthetic sample; no partner rating returned", async () => {
    const response = await send(start());
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(mock.teacher).toHaveBeenCalledWith({ where: { userId: "user", user: { role: "TEACHER" } }, select: { id: true } });
    const query = Prisma.sql(mock.write.mock.calls[0][0], ...mock.write.mock.calls[0].slice(1));
    expect(query.values).toEqual([finish.id, sampleId, JSON.stringify(rating), "teacher", "peer"]);
    expect(query.sql).toContain('ON CONFLICT ("id") DO NOTHING');
    expect(query.sql.match(/'TEACHER'/g)).toHaveLength(2);
    mock.write.mockResolvedValueOnce(0);
    expect((await send(start())).status).toBe(409);
    expect(mock.read).not.toHaveBeenCalled();
  });
  it("atomically locks only the authenticated invited teacher's still-open sample; cannot rescore", async () => {
    mock.teacher.mockResolvedValue({ id: "peer" });
    expect((await send(finish)).status).toBe(200);
    const query = Prisma.sql(mock.write.mock.calls[0][0], ...mock.write.mock.calls[0].slice(1));
    expect(query.values).toEqual([JSON.stringify(peer), finish.id, sampleId, "peer"]);
    expect(query.sql).toContain('r."secondTeacherId" = b."id"');
    expect(query.sql).toContain('b."id" = ?');
    expect(query.sql).toContain('r."secondRating" IS NULL AND r."completedAt" IS NULL');
    expect(query.sql).not.toContain("firstRating");
    mock.write.mockResolvedValueOnce(0);
    expect((await send(finish)).status).toBe(409);
    expect(mock.read).not.toHaveBeenCalled();
  });
  it("redacts at SQL and DTO boundaries and reveals the caller's own side only after both locks", async () => {
    const r = {
      id: finish.id, sampleId, createdAt: new Date(), completedAt: null, isFirst: false,
      firstRating: rating, secondRating: peer, unexpectedField: "never expose",
    };
    mock.read.mockResolvedValueOnce([r, { ...r, isFirst: true }]);
    const result = await loadRounds("peer", 0);
    const query = Prisma.sql(mock.read.mock.calls[0][0], ...mock.read.mock.calls[0].slice(1));
    expect(query.sql).toContain('(r."firstTeacherId" = ? OR r."secondTeacherId" = ?)');
    expect(query.sql.match(/CASE WHEN r\."completedAt" IS NOT NULL/g)).toHaveLength(2);
    expect(query.values.slice(0, 4)).toEqual(["peer", "peer", "peer", "peer"]);
    expect(result.rounds.map((item) => item.state)).toEqual(["invited", "waiting"]);
    expect(JSON.stringify(result)).not.toMatch(/band|paragraph|unexpectedField|peer|firstRating|secondRating/);
    mock.read.mockResolvedValueOnce([{ ...r, completedAt: new Date() }, { ...r, completedAt: new Date(), secondRating: null }]);
    const done = await loadRounds("peer", 0);
    expect(done.rounds).toHaveLength(1);
    expect(done.rounds[0]).toMatchObject({ state: "completed", mine: peer, peer: rating });
  });
});
