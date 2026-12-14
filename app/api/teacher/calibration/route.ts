import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { trustedMutation } from "@/lib/security/same-origin";
import { boundedJson } from "@/lib/security/json-body";
import { reserveLimits } from "@/lib/security/rate-limit";
import { parseRating, sampleById } from "@/lib/teacher/calibration";
import { calibrationKey, finishRound, pairingTarget, startRound } from "@/lib/teacher/calibration-store";

export const dynamic = "force-dynamic";

const reply = (body: unknown, status: number) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

const fields = { sampleId: z.string().max(60), rating: z.unknown() };
const submission = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), code: z.string().trim().max(240), ...fields }).strict(),
  z.object({ action: z.literal("finish"), id: z.string().regex(/^[a-f0-9]{64}$/), ...fields }).strict(),
]);

export async function POST(req: Request) {
  if (!trustedMutation(req)) return reply({ error: "Untrusted origin." }, 403);
  const key = calibrationKey();
  if (!key) return reply({ error: "Calibration is not enabled." }, 503);
  try {
    const session = await auth();
    if (!session?.user?.id) return reply({ error: "Sign in again." }, 401);
    if (session.user.role !== "TEACHER") return reply({ error: "Teachers only." }, 403);
    const teacher = await db.teacher.findFirst({
      where: { userId: session.user.id, user: { role: "TEACHER" } },
      select: { id: true },
    });
    if (!teacher) return reply({ error: "A current teacher profile is required." }, 403);
    const limit = await reserveLimits([{ key: "calibration:" + teacher.id, limit: 30, seconds: 3600 }]);
    if (!limit.ok) return reply({ error: "Please try again later." }, limit.unavailable ? 503 : 429);

    const parsed = submission.safeParse(await boundedJson(req, 4096).catch(() => null));
    if (!parsed.success) return reply({ error: "Invalid calibration request." }, 400);
    const b = parsed.data;
    const sample = sampleById(b.sampleId);
    const rating = sample && parseRating(sample, b.rating);
    if (!rating) return reply({ error: "Choose a band and a paragraph for every criterion." }, 400);
    if (b.action === "start") {
      const target = pairingTarget(b.code, key);
      if (!target || target === teacher.id) return reply({ error: "Use a fresh code from another teacher." }, 400);
      if (!(await startRound(teacher.id, target, b.sampleId, rating)))
        return reply({ error: "Check the code and your existing rounds. Each pair can mark a sample once." }, 409);
      return reply({ ok: true }, 201);
    }
    if (!(await finishRound(teacher.id, b.id, b.sampleId, rating)))
      return reply({ error: "This round is unavailable or already locked. Refresh the page." }, 409);
    return reply({ ok: true }, 200);
  } catch {
    return reply({ error: "Could not confirm your submission. Refresh your rounds before retrying." }, 503);
  }
}
