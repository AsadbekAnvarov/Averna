// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_VOICE_BYTES, speakingAnchor, writingAnchor } from "@/lib/review/voice";

const m = vi.hoisted(() => ({
  auth: vi.fn(), canReview: vi.fn(), limit: vi.fn(), find: vi.fn(),
  recording: vi.fn(), read: vi.fn(), write: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/lib/access", () => ({ canReviewStudent: m.canReview }));
vi.mock("@/lib/security/rate-limit", () => ({ reserveLimits: m.limit }));
vi.mock("@/lib/db", () => ({ db: {
  iELTSTest: { findUnique: m.find }, speakingRecording: { findFirst: m.recording },
  $queryRaw: m.read, $executeRaw: m.write,
} }));

import { GET, POST, DELETE } from "@/app/api/teacher/reviews/[testId]/voice/route";
import { cleanupReviewVoices } from "@/lib/review/voice-store";

const testId = "attempt_12345";
const noteId = "4b2eb54f-fed1-4d35-bc4a-5dadbb36c0fd";
const ctx = { params: Promise.resolve({ testId }) };
const base = "https://averna.test/api/teacher/reviews/" + testId + "/voice";
const req = (query = "", init?: RequestInit) => new Request(base + query, init);
const getAudio = () => GET(req("?id=" + noteId), ctx);
const user = (id: string, role: string) => m.auth.mockResolvedValue({ user: { id, role } });
const attempt = { module: "WRITING", answers: { essay: "Hello world" }, studentId: "s1", student: { userId: "owner" } };
const note = { id: noteId, reviewerId: "teacher", anchor: writingAnchor("Hello world", 0, 5), expiresAt: new Date(Date.now() + 100000) };
const bytes = () => new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
const post = (query = "?start=0&end=5", body = bytes()) => POST(req(query, { method: "POST", body }), ctx);
const remove = () => DELETE(req("?id=" + noteId, { method: "DELETE" }), ctx);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("REVIEW_VOICE_NOTES", "1");
  m.find.mockResolvedValue(attempt);
  m.canReview.mockResolvedValue(true);
  m.limit.mockResolvedValue({ ok: true });
  m.read.mockResolvedValue([note]);
  m.write.mockResolvedValue(1);
  user("teacher", "TEACHER");
});
afterEach(() => vi.unstubAllEnvs());

describe("Private voice corrections", () => {
  it("defaults to no metadata, media, mutations or cleanup DB access", async () => {
    vi.stubEnv("REVIEW_VOICE_NOTES", undefined);
    for (const res of await Promise.all([GET(req(), ctx), getAudio(), post(), remove()])) expect(res.status).toBe(404);
    expect(await cleanupReviewVoices()).toEqual({ removed: 0 });
    for (const fn of Object.values(m)) expect(fn).not.toHaveBeenCalled();
  });
  it("blocks anonymous users, other students, parents and teachers outside the group", async () => {
    m.auth.mockResolvedValue(null);
    expect((await getAudio()).status).toBe(401);
    user("not-owner", "STUDENT");
    expect((await getAudio()).status).toBe(404);
    user("p1", "PARENT");
    expect((await GET(req(), ctx)).status).toBe(403);
    user("someone-else", "TEACHER");
    m.canReview.mockResolvedValue(false);
    for (const res of await Promise.all([GET(req(), ctx), getAudio(), post(), remove()])) expect(res.status).toBe(404);
    expect(m.read).not.toHaveBeenCalled();
    expect(m.write).not.toHaveBeenCalled();
  });
  it("returns only owner-safe metadata; students cannot publish or remove", async () => {
    user("owner", "STUDENT");
    const response = await GET(req(), ctx);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ note: {
      id: noteId, anchor: note.anchor, expiresAt: note.expiresAt.toISOString(), canDelete: false,
    } });
    expect((await post()).status).toBe(403);
    expect((await remove()).status).toBe(403);
    expect(m.write).not.toHaveBeenCalled();
    m.read.mockResolvedValue([{ ...note, audio: bytes(), mimeType: "audio/webm" }]);
    const responseAudio = await getAudio();
    expect(responseAudio.headers.get("content-type")).toBe("audio/webm");
    expect(responseAudio.headers.get("cache-control")).toContain("private");
    expect(responseAudio.headers.get("cross-origin-resource-policy")).toBe("same-origin");
    expect((await responseAudio.arrayBuffer()).byteLength).toBe(12);
  });
  it("hides expired metadata and audio before a bounded daily cleanup", async () => {
    m.read.mockResolvedValue([{ ...note, expiresAt: new Date(0), audio: bytes(), mimeType: "audio/webm" }]);
    expect(await (await GET(req(), ctx)).json()).toEqual({ note: null });
    expect((await getAudio()).status).toBe(404);
    vi.stubEnv("REVIEW_VOICE_NOTES", "cleanup");
    expect((await getAudio()).status).toBe(404);
    expect(await cleanupReviewVoices()).toEqual({ removed: 1 });
    expect(m.write.mock.calls[0][0].join("")).toContain("LIMIT 500");
  });
  it("prevents cross-origin writes, oversized streams, invalid media, and forged offsets", async () => {
    expect((await POST(req("", { method: "POST", headers: { origin: "https://other.test" } }), ctx)).status).toBe(403);
    expect((await post("?start=2&end=999")).status).toBe(400);
    expect((await post(undefined, new Uint8Array(MAX_VOICE_BYTES + 1))).status).toBe(413);
    expect((await post(undefined, new Uint8Array(64))).status).toBe(415);
    m.limit.mockResolvedValue({ ok: false });
    expect((await post()).status).toBe(429);
    expect(m.write).not.toHaveBeenCalled();
  });
  it("derives the excerpt server-side and cannot overwrite a live correction", async () => {
    expect((await post("?start=0&end=5&quote=forged")).status).toBe(201);
    expect(m.write.mock.calls[0]).toContain(JSON.stringify(note.anchor));
    expect(m.write.mock.calls[0][0].join("")).toContain('ON CONFLICT ("testId")');
    m.write.mockResolvedValue(0);
    expect((await post()).status).toBe(409);
  });
  it("matches a live recording with this student, test and question; rejects out-of-range time", async () => {
    m.find.mockResolvedValue({ ...attempt, module: "SPEAKING", answers: { examId: "set", mockAttemptId: "mock", answers: [{ question: "Why?", questionIndex: 2 }] } });
    const rec = { question: "Why?", durationMs: 5000, audioUrl: "https://example.invalid/private", expiresAt: new Date(Date.now() + 100000) };
    m.recording.mockResolvedValue(rec);
    expect((await post("?index=3&second=1")).status).toBe(400);
    expect((await post("?index=2&second=5")).status).toBe(400);
    expect((await post("?index=2&second=4")).status).toBe(201);
    expect(m.recording).toHaveBeenCalledWith(expect.objectContaining({ where: { studentId: "s1", attemptKey: "mock-S", setId: "set", questionIndex: 2 } }));
    expect(m.write.mock.calls[0]).toContain(JSON.stringify(speakingAnchor({ ...rec, index: 2 }, 4)));
    m.recording.mockResolvedValue({ ...rec, expiresAt: new Date(0) });
    expect((await post("?index=2&second=4")).status).toBe(400);
  });
  it("binds deletion to note ID, reviewer, and student; admin can remove a note", async () => {
    user("other", "TEACHER");
    expect(await (await GET(req(), ctx)).json()).toEqual({ note: null });
    m.write.mockResolvedValueOnce(0);
    expect((await remove()).status).toBe(404);
    expect(m.write.mock.calls[0].slice(1)).toEqual([noteId, testId, "s1", false, "other"]);
    user("admin", "ADMIN");
    expect((await remove()).status).toBe(204);
    expect(m.write.mock.calls[1].slice(1)).toEqual([noteId, testId, "s1", true, "admin"]);
  });
});
