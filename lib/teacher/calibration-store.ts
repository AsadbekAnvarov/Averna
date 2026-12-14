import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { parseRating, sampleById, type CalibrationRating, type CalibrationRound } from "./calibration";

// The current app is a single centre per deployment/database. Both sides
// must be current teachers here; there is no cross-centre directory lookup.
export function calibrationKey() {
  if (process.env.AVERNA_TEACHER_CALIBRATION_ENABLED !== "1") return null;
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "";
  return secret.length >= 16 ? secret : null;
}

const PAIR_LIFETIME = 2 * 60 * 60 * 1000;
const sign = (body: string, key: string) =>
  createHmac("sha256", key).update("averna:teacher-calibration:v1:" + body).digest("base64url");

// A code lets a signed-in colleague address a round, never read one.
export function pairingCode(teacherId: string, key: string, now = Date.now()) {
  const body = Buffer.from(teacherId).toString("base64url") + "." + (now + PAIR_LIFETIME);
  return body + "." + sign(body, key);
}

export function pairingTarget(code: string, key: string, now = Date.now()) {
  const parts = /^([\w-]{1,160})\.(\d{13})\.([\w-]{43})$/.exec(code);
  if (!parts || Number(parts[2]) <= now || Number(parts[2]) > now + PAIR_LIFETIME) return null;
  const expected = sign(parts[1] + "." + parts[2], key);
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(parts[3]))) return null;
  return Buffer.from(parts[1], "base64url").toString("utf8");
}

// One round per unordered pair and text: racing starts or reversed roles
// cannot reveal a previous rating on a pending copy of the same exercise.
export function calibrationId(a: string, b: string, sampleId: string) {
  return createHash("sha256").update(JSON.stringify([[a, b].sort(), sampleId])).digest("hex");
}

const participants = Prisma.sql`
  "teachers" a JOIN "users" u ON u."id" = a."userId" AND u."role" = 'TEACHER'
  CROSS JOIN "teachers" b JOIN "users" v ON v."id" = b."userId" AND v."role" = 'TEACHER'
`;

export async function startRound(first: string, second: string, sampleId: string, rating: CalibrationRating) {
  if (first === second) return false;
  const id = calibrationId(first, second, sampleId);
  const count = await db.$executeRaw`
    INSERT INTO "teacher_calibrations" ("id", "firstTeacherId", "secondTeacherId", "sampleId", "firstRating")
    SELECT ${id}, a."id", b."id", ${sampleId}, ${JSON.stringify(rating)}::jsonb
    FROM ${participants}
    WHERE a."id" = ${first} AND b."id" = ${second} AND a."id" <> b."id"
    ON CONFLICT ("id") DO NOTHING`;
  return count === 1;
}

export async function finishRound(second: string, id: string, sampleId: string, rating: CalibrationRating) {
  // Compare and set: impossible to change a rating after seeing a peer's.
  const count = await db.$executeRaw`
    UPDATE "teacher_calibrations" r
    SET "secondRating" = ${JSON.stringify(rating)}::jsonb, "completedAt" = CURRENT_TIMESTAMP
    FROM ${participants}
    WHERE r."id" = ${id} AND r."sampleId" = ${sampleId}
      AND r."firstTeacherId" = a."id" AND r."secondTeacherId" = b."id"
      AND b."id" = ${second} AND a."id" <> b."id"
      AND r."secondRating" IS NULL AND r."completedAt" IS NULL`;
  return count === 1;
}

type StoredView = {
  id: string; sampleId: string; createdAt: Date; completedAt: Date | null;
  isFirst: boolean; firstRating: unknown; secondRating: unknown;
};

const PAGE_SIZE = 12;
export async function loadRounds(teacherId: string, page: number) {
  // Redact inside the query AND whitelist the shape sent to the client.
  const rows = await db.$queryRaw<StoredView[]>`
    SELECT r."id", r."sampleId", r."createdAt", r."completedAt",
      (a."id" = ${teacherId}) AS "isFirst",
      CASE WHEN r."completedAt" IS NOT NULL THEN r."firstRating" END AS "firstRating",
      CASE WHEN r."completedAt" IS NOT NULL THEN r."secondRating" END AS "secondRating"
    FROM "teacher_calibrations" r, ${participants}
    WHERE a."id" = r."firstTeacherId" AND b."id" = r."secondTeacherId"
      AND (r."firstTeacherId" = ${teacherId} OR r."secondTeacherId" = ${teacherId})
      AND a."id" <> b."id"
    ORDER BY (r."secondTeacherId" = ${teacherId} AND r."completedAt" IS NULL) DESC,
      COALESCE(r."completedAt", r."createdAt") DESC, r."id" DESC
    LIMIT ${PAGE_SIZE + 1} OFFSET ${page * PAGE_SIZE}`;
  const rounds: CalibrationRound[] = [];
  for (const r of rows.slice(0, PAGE_SIZE)) {
    const sample = sampleById(r.sampleId);
    if (!sample) continue;
    const base = { id: r.id, sampleId: r.sampleId, createdAt: r.createdAt.toISOString() };
    if (!r.completedAt) {
      rounds.push({ ...base, state: r.isFirst ? "waiting" : "invited" });
      continue;
    }
    const a = parseRating(sample, r.firstRating);
    const b = parseRating(sample, r.secondRating);
    if (!a || !b) continue;
    rounds.push({ ...base, state: "completed", mine: r.isFirst ? a : b, peer: r.isFirst ? b : a });
  }
  return { rounds, hasNext: rows.length > PAGE_SIZE };
}
