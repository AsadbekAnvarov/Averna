import { auth } from "@/lib/auth";
import { canReviewStudent } from "@/lib/access";
import { db } from "@/lib/db";
import { answersOf, recordingKeyOf, str } from "@/lib/review/answers";
import { MAX_VOICE_BYTES, VOICE_TYPES, speakingAnchor, writingAnchor } from "@/lib/review/voice";
import { deleteVoice, insertVoice, voiceAudio, voiceEnabled, voiceInfo, type VoiceAccess } from "@/lib/review/voice-store";
import { boundedBytes } from "@/lib/security/json-body";
import { reserveLimits } from "@/lib/security/rate-limit";
import { trustedMutation } from "@/lib/security/same-origin";
import { sniffAudio } from "@/lib/speaking/audio-format";
import { normQuestion } from "@/lib/speaking/shared";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ testId: string }> };
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};
const fail = (status: number) => Response.json({ ok: false }, { status, headers });
const validNote = (id: string | null): id is string => !!id && /^[a-f0-9-]{36}$/.test(id);
function integer(params: URLSearchParams, key: string) {
  const s = params.get(key);
  return s != null && /^\d{1,8}$/.test(s) ? Number(s) : -1;
}

/** Only send offsets or a question number. Never accept a client-supplied passage or recording URL. */
async function anchorFor(access: VoiceAccess, query: URLSearchParams) {
  const test = await db.iELTSTest.findUnique({
    where: { id: access.testId }, select: { studentId: true, module: true, answers: true },
  });
  if (!test || test.studentId !== access.studentId) return null;
  const a = answersOf(test.answers);
  if (test.module === "WRITING") return writingAnchor(str(a.essay), integer(query, "start"), integer(query, "end"));

  const index = integer(query, "index");
  const attemptKey = recordingKeyOf(a);
  const examId = str(a.examId);
  if (test.module !== "SPEAKING" || !attemptKey || index < 0) return null;
  const recording = await db.speakingRecording.findFirst({
    where: { studentId: access.studentId, attemptKey, questionIndex: index, ...(examId ? { setId: examId } : {}) },
    select: { question: true, durationMs: true, audioUrl: true, expiresAt: true },
  });
  if (!recording?.audioUrl?.startsWith("https://") || (recording.expiresAt && recording.expiresAt.getTime() <= Date.now())) return null;
  const target = normQuestion(recording.question);
  if (!target || !Array.isArray(a.answers) || !a.answers.slice(0, 60).some(value => {
    const answer = answersOf(value);
    return answer.typed !== true && (answer.questionIndex == null || answer.questionIndex === index)
      && normQuestion(str(answer.question)) === target;
  })) return null;
  return speakingAnchor({ index, question: recording.question, durationMs: recording.durationMs }, integer(query, "second"));
}

async function handle(request: Request, ctx: Context, method: "GET" | "POST" | "DELETE") {
  if (!voiceEnabled()) return fail(404);
  if (!trustedMutation(request)) return fail(403);
  try {
    const { testId } = await ctx.params;
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(testId)) return fail(404);
    const user = (await auth())?.user;
    if (!user?.id) return fail(401);
    const role = user.role;
    if (role !== "ADMIN" && role !== "TEACHER" && (role !== "STUDENT" || method !== "GET")) return fail(403);
    const test = await db.iELTSTest.findUnique({
      where: { id: testId }, select: { studentId: true, module: true, student: { select: { userId: true } } },
    });
    if (!test || (test.module !== "WRITING" && test.module !== "SPEAKING")) return fail(404);
    const authorized = role === "STUDENT" ? test.student.userId === user.id : await canReviewStudent(user, test.studentId);
    if (!authorized) return fail(404);
    const access: VoiceAccess = { testId, studentId: test.studentId, viewerId: user.id, role };
    const params = new URL(request.url).searchParams;
    const id = params.get("id");

    if (method === "GET") {
      if (id == null) return Response.json({ note: await voiceInfo(access) }, { headers });
      if (!validNote(id)) return fail(404);
      const note = await voiceAudio(access, id);
      if (!note) return fail(404);
      return new Response(new Uint8Array(note.audio), { headers: {
        ...headers, "Content-Type": note.mimeType, "Content-Length": String(note.audio.byteLength),
      } });
    }
    if (method === "DELETE") {
      if (!validNote(id) || !await deleteVoice(access, id)) return fail(404);
      return new Response(null, { status: 204, headers });
    }
    const limit = await reserveLimits([{ key: "review-voice:" + user.id, limit: 40, seconds: 3600 }]);
    if (!limit.ok) return fail(limit.unavailable ? 503 : 429);
    const anchor = await anchorFor(access, params);
    if (!anchor) return fail(400);
    const bytes = await boundedBytes(request, MAX_VOICE_BYTES).catch(() => null);
    if (!bytes) return fail(413);
    const format = sniffAudio(bytes);
    if (!format || !VOICE_TYPES.includes(format.mime)) return fail(415);
    if (!await insertVoice(access, anchor, bytes, format.mime)) return fail(409);
    return new Response(null, { status: 201, headers });
  } catch {
    // Never log a body, anchor, database parameters or a student's work.
    return fail(503);
  }
}

export const GET = (req: Request, ctx: Context) => handle(req, ctx, "GET");
export const POST = (req: Request, ctx: Context) => handle(req, ctx, "POST");
export const DELETE = (req: Request, ctx: Context) => handle(req, ctx, "DELETE");
