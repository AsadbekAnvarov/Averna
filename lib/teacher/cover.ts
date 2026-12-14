/**
 * Stateless, recipient-bound lesson cover. A pairing code is not a pass;
 * a preview is not a pass. Never put these codes in a URL or log.
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
const code = z.string().trim().regex(/^[A-Za-z0-9_-]{48,4096}$/);
const stamp = z.number().int().positive();
const source = z.object({
  groupId: id,
  lessonId: id,
  homeworkId: id.nullable(),
  resume: z.string().trim().min(1).max(280),
}).strict();
const duration = z.union([z.literal(1), z.literal(4), z.literal(8), z.literal(24)]);

export const coverCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("pair") }).strict(),
  source.extend({ action: z.literal("preview"), pairing: code, hours: duration }).strict(),
  z.object({ action: z.literal("issue"), confirmation: code, checked: z.literal(true) }).strict(),
  z.object({ action: z.literal("open"), pass: code }).strict(),
]);

const pair = z.object({ kind: z.literal("pair"), to: id, until: stamp }).strict();
const grant = z.object({
  kind: z.enum(["preview", "pass"]), from: id, to: id, source,
  hash: z.string().length(64), expiresAt: stamp, confirmBy: stamp,
}).strict();

export type CoverPacket = {
  group: string;
  topic: string;
  lessonDate: string;
  assignment: { title: string; due: string } | null;
  resume: string;
};
export type CoverReply = { expiresAt: number } & (
  | { kind: "pair"; code: string }
  | { kind: "preview"; recipient: string; packet: CoverPacket; confirmation: string; confirmBy: number }
  | { kind: "pass"; recipient: string; code: string }
  | { kind: "opened"; packet: CoverPacket }
);

function key() {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) throw new Error("No signing key");
  return createHmac("sha256", secret).update("averna/teacher/cover/v1").digest();
}

function seal(claim: z.infer<typeof pair> | z.infer<typeof grant>) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const text = Buffer.concat([cipher.update(JSON.stringify(claim), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), text]).toString("base64url");
}

function unseal(raw: string): unknown {
  try {
    const bytes = Buffer.from(raw, "base64url");
    if (bytes.toString("base64url") !== raw) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8"));
  } catch { return null; }
}

// No notes, submissions, assignees, marks, student names or roster fields.
// Re-read live sources for preview, confirmation and every open; a change to
// the shared text must not silently share something the owner never saw.
async function readSource(from: string, to: string, selection: z.infer<typeof source>) {
  if (from === to) return null;
  const { groupId, lessonId, homeworkId, resume } = selection;
  const [recipient, group] = await Promise.all([
    db.teacher.findFirst({
      where: { id: to, user: { role: "TEACHER" } },
      select: { user: { select: { name: true } } },
    }),
    db.group.findFirst({
      where: { id: groupId, teacherId: from, teacher: { user: { role: "TEACHER" } } },
      select: {
        name: true,
        lessonLogs: {
          where: { id: lessonId, teacherId: from, groupId },
          select: { topic: true, date: true }, take: 1,
        },
        homework: {
          where: { id: { in: homeworkId ? [homeworkId] : [] }, groupId, teacherId: from, assigneeId: null },
          select: { title: true, dueDate: true }, take: 1,
        },
      },
    }),
  ]);
  const name = recipient?.user.name?.trim();
  const lesson = group?.lessonLogs[0];
  const hw = group?.homework[0];
  if (!name || !group || !lesson || (homeworkId && !hw)) return null;

  const packet: CoverPacket = {
    group: group.name, lessonDate: lesson.date.toISOString(), topic: lesson.topic,
    assignment: homeworkId && hw ? { title: hw.title, due: hw.dueDate.toISOString() } : null,
    resume,
  };
  const hash = createHash("sha256").update(JSON.stringify([name, packet])).digest("hex");
  return { packet, name, hash };
}

export async function runCover(userId: string, command: z.infer<typeof coverCommand>): Promise<CoverReply | null> {
  const actor = await db.teacher.findFirst({
    where: { userId, user: { role: "TEACHER" } }, select: { id: true },
  });
  if (!actor) return null;

  if (command.action === "pair") {
    const expiresAt = Date.now() + 10 * 60_000;
    return { kind: "pair", expiresAt, code: seal({ kind: "pair", to: actor.id, until: expiresAt }) };
  }

  if (command.action === "preview") {
    const parsed = pair.safeParse(unseal(command.pairing));
    if (!parsed.success || parsed.data.until <= Date.now()) return null;
    const { to, until } = parsed.data;
    const { groupId, lessonId, homeworkId, resume, hours } = command;
    const selection = { groupId, lessonId, homeworkId, resume };
    const data = await readSource(actor.id, to, selection);
    if (!data || until <= Date.now()) return null;
    const expiresAt = Date.now() + hours * 3_600_000;
    const confirmation = seal({
      kind: "preview", from: actor.id, to, source: selection,
      hash: data.hash, confirmBy: until, expiresAt,
    });
    return { kind: "preview", recipient: data.name, packet: data.packet, confirmation, expiresAt, confirmBy: until };
  }

  const issue = command.action === "issue";
  const parsed = grant.safeParse(unseal(issue ? command.confirmation : command.pass));
  if (!parsed.success) return null;
  const claim = parsed.data;
  if (issue
    ? claim.kind !== "preview" || actor.id !== claim.from
    : claim.kind !== "pass" || actor.id !== claim.to) return null;
  const limit = issue ? Math.min(claim.confirmBy, claim.expiresAt) : claim.expiresAt;
  if (Date.now() >= limit) return null;
  const data = await readSource(claim.from, claim.to, claim.source);
  if (!data || data.hash !== claim.hash || Date.now() >= limit) return null;
  // Changing the claim kind cannot renew the fixed expiry.
  return issue
    ? { kind: "pass", recipient: data.name, code: seal({ ...claim, kind: "pass" }), expiresAt: claim.expiresAt }
    : { kind: "opened", packet: data.packet, expiresAt: claim.expiresAt };
}
