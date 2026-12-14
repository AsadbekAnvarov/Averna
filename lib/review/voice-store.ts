import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { VOICE_TYPES, type VoiceAnchor, type VoiceInfo } from "./voice";

export function voiceEnabled() { return process.env.REVIEW_VOICE_NOTES === "1"; }
export function cleanupEnabled() { return voiceEnabled() || process.env.REVIEW_VOICE_NOTES === "cleanup"; }

export type VoiceAccess = {
  testId: string;
  studentId: string;
  viewerId: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
};

type NoteRow = { id: string; anchor: VoiceAnchor; expiresAt: Date; reviewerId: string };
type StoredAudio = { audio: Uint8Array; mimeType: string; expiresAt: Date };

export async function voiceInfo(access: VoiceAccess): Promise<VoiceInfo | null> {
  const { testId, studentId, viewerId, role } = access;
  const [note] = await db.$queryRaw<NoteRow[]>`
    SELECT "id", "anchor", "expiresAt", "reviewerId" FROM "review_voice_notes"
    WHERE "testId" = ${testId} AND "studentId" = ${studentId} AND "expiresAt" > CURRENT_TIMESTAMP
      AND (${role !== "TEACHER"} OR "reviewerId" = ${viewerId})`;
  if (!note || note.expiresAt.getTime() <= Date.now() || (role === "TEACHER" && note.reviewerId !== viewerId)) return null;
  return {
    id: note.id, anchor: note.anchor, expiresAt: note.expiresAt.toISOString(),
    canDelete: role === "ADMIN" || (role === "TEACHER" && note.reviewerId === viewerId),
  };
}

export async function voiceAudio(access: VoiceAccess, id: string) {
  const { testId, studentId, viewerId, role } = access;
  const [row] = await db.$queryRaw<StoredAudio[]>`
    SELECT "audio", "mimeType", "expiresAt" FROM "review_voice_notes"
    WHERE "id" = ${id} AND "testId" = ${testId} AND "studentId" = ${studentId}
      AND "expiresAt" > CURRENT_TIMESTAMP AND (${role !== "TEACHER"} OR "reviewerId" = ${viewerId})`;
  return row && row.expiresAt.getTime() > Date.now() && VOICE_TYPES.includes(row.mimeType) ? row : null;
}

/** Atomic one-slot cap. An expired row can be replaced even when the cleanup job hasn't run yet. */
export async function insertVoice(access: VoiceAccess, anchor: VoiceAnchor, bytes: Uint8Array, mime: string) {
  const { testId, studentId, viewerId, role } = access;
  if (role === "STUDENT") return false;
  const inserted = await db.$executeRaw`
    INSERT INTO "review_voice_notes" ("id","testId","studentId","reviewerId","anchor","audio","mimeType","expiresAt")
    VALUES (${randomUUID()}, ${testId}, ${studentId}, ${viewerId}, ${JSON.stringify(anchor)}::jsonb,
      ${Buffer.from(bytes)}, ${mime}, CURRENT_TIMESTAMP + INTERVAL '30 days')
    ON CONFLICT ("testId") DO UPDATE SET
      "id" = EXCLUDED."id", "studentId" = EXCLUDED."studentId", "reviewerId" = EXCLUDED."reviewerId",
      "anchor" = EXCLUDED."anchor", "audio" = EXCLUDED."audio", "mimeType" = EXCLUDED."mimeType",
      "createdAt" = EXCLUDED."createdAt", "expiresAt" = EXCLUDED."expiresAt"
    WHERE "review_voice_notes"."expiresAt" <= CURRENT_TIMESTAMP`;
  return inserted === 1;
}

/** Include the note ID; a stale tab must never delete a newer replacement. */
export async function deleteVoice(access: VoiceAccess, id: string) {
  const { testId, studentId, viewerId, role } = access;
  if (role === "STUDENT") return false;
  const removed = await db.$executeRaw`
    DELETE FROM "review_voice_notes" WHERE "id" = ${id} AND "testId" = ${testId}
      AND "studentId" = ${studentId} AND (${role === "ADMIN"} OR "reviewerId" = ${viewerId})`;
  return removed === 1;
}

export async function cleanupReviewVoices() {
  if (!cleanupEnabled()) return { removed: 0 };
  const removed = await db.$executeRaw`
    DELETE FROM "review_voice_notes" WHERE "expiresAt" <= CURRENT_TIMESTAMP AND "id" IN (
      SELECT "id" FROM "review_voice_notes" WHERE "expiresAt" <= CURRENT_TIMESTAMP
      ORDER BY "expiresAt" LIMIT 500
    )`;
  return { removed };
}
