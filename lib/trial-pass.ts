import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { leadProgress, leadVersion, progressNote, trialMarker as marker } from "./admissions-progress";

const minute = 60_000;
const id = z.string().min(1).max(80);
const teacher = z.string().trim().min(2).max(70).regex(/^[\p{L}][\p{L}\p{M} .ʻʼ\u2019'\-]+$/u);
const duration = z.number().int().min(15).max(240);
const ref = z.string().regex(/^[a-f0-9]{32}$/);
const passData = z.object({ id, teacher, duration, ref, starts: z.string().datetime() });
const ticket = z.object({ id, ref });
export const confirmTrialCommand = z.object({
  action: z.literal("CONFIRM_TRIAL"),
  id, teacher, duration, version: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  date: z.string().date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
}).strict();

// Separate keys: an internal CRM record is NOT a usable visitor token.
function key(scope: "record" | "link") {
  const secret = process.env.AVERNA_TRIAL_SECRET || process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) throw new Error("A trial signing key is required");
  return createHmac("sha256", secret).update("averna/trial/v1/" + scope).digest();
}
function seal(value: object, scope: "record" | "link") {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(scope), iv);
  const content = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), content]).toString("base64url");
}
function open(raw: string, scope: "record" | "link"): unknown {
  if (!/^[a-zA-Z0-9_-]{48,1400}$/.test(raw)) return null;
  try {
    const bytes = Buffer.from(raw, "base64url");
    if (bytes.toString("base64url") !== raw) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(scope), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8"));
  } catch { return null; }
}

// One versioned, authenticated line in the existing text note. Preserve staff
// notes verbatim; no migration, participant names, phone numbers or API URLs.
type Row = { id: string; status: string; appointmentAt: Date | null; note: string | null };

function readRecord(row: Row, allowExpired = false) {
  const raw = row.note?.match(marker)?.[1];
  if (!raw || !row.appointmentAt || row.status !== "SCHEDULED") return null;
  const data = passData.safeParse(open(raw, "record"));
  if (!data.success || row.id !== data.data.id || row.appointmentAt.toISOString() !== data.data.starts) return null;
  if (!allowExpired && Date.now() >= row.appointmentAt.getTime() + data.data.duration * minute) return null;
  return data.data;
}

export function confirmedTrial(row: Row) {
  const data = readRecord(row, true);
  return data ? { starts: data.starts, duration: data.duration, teacher: data.teacher } : null;
}

export function adminTrial(row: Row) {
  const data = readRecord(row);
  return {
    note: leadProgress(row.note).note,
    pass: data ? {
      starts: data.starts, teacher: data.teacher, duration: data.duration,
      token: seal({ id: row.id, ref: data.ref }, "link"),
    } : null,
  };
}

export async function confirmTrial(cmd: z.infer<typeof confirmTrialCommand>) {
  const appointmentAt = new Date(cmd.date + "T" + cmd.time + ":00+05:00");
  const now = Date.now();
  if (appointmentAt.getTime() <= now || appointmentAt.getTime() > now + 366 * 86400_000) return false;
  const current = await db.financeLead.findUnique({
    where: { id: cmd.id }, select: { note: true, status: true, appointmentAt: true },
  });
  if (!current || !["NEW", "SCHEDULED"].includes(current.status)) return false;
  const row = { ...current, id: cmd.id };
  if (cmd.version && leadVersion(row) !== cmd.version) return false;
  const existing = confirmedTrial(row);
  if (existing && existing.starts === appointmentAt.toISOString() &&
      existing.teacher === cmd.teacher && existing.duration === cmd.duration) return false;
  const issued = seal({
    id: cmd.id, teacher: cmd.teacher, starts: appointmentAt.toISOString(), duration: cmd.duration,
    ref: randomBytes(16).toString("hex"),
  }, "record");
  const note = progressNote(current.note, {
    confirmedAt: new Date(now).toISOString(), attendedAt: null, enrolledAt: null,
  }, false) + "\n[AvernaTrialV1:" + issued + "]";
  const update = await db.financeLead.updateMany({
    where: { id: cmd.id, status: current.status, note: current.note, appointmentAt: current.appointmentAt },
    data: { status: "SCHEDULED", appointmentAt, note },
  });
  return update.count === 1;
}

/** Check the current appointment on every open, never rely on a cached schedule. */
export async function verifiedPass(token: string) {
  const t = ticket.safeParse(open(token, "link"));
  if (!t.success) return null;
  const row = await db.financeLead.findUnique({
    where: { id: t.data.id }, select: { id: true, status: true, appointmentAt: true, note: true },
  });
  const data = row && readRecord(row);
  if (!data || data.ref !== t.data.ref) return null;
  return { starts: data.starts, duration: data.duration, teacher: data.teacher, uid: data.ref };
}
