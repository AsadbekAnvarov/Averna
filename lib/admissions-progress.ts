import { createHash } from "node:crypto";
import { z } from "zod";

// Private workflow state, never returned by a public route. Keep the encrypted
// invitation last so v2 and v3 can both read and revoke it without migrations.
export const trialMarker = /(?:^|\n)\[AvernaTrialV1:([a-zA-Z0-9_-]{48,1400})\]$/;
const progressMarker = /(?:^|\n)\[AvernaIntakeV1:([a-zA-Z0-9_-]{1,1800})\]$/;
const stamp = z.string().datetime().nullable().default(null);
const schema = z.object({
  ownerId: z.string().min(1).max(80).nullable().default(null),
  contactedAt: stamp, confirmedAt: stamp, attendedAt: stamp, enrolledAt: stamp, followUpAt: stamp,
}).strict();
export type Progress = z.infer<typeof schema>;

export function leadProgress(raw: string | null) {
  const note = raw?.replace(trialMarker, "") || null;
  const match = note?.match(progressMarker);
  if (match) {
    try {
      const progress = schema.parse(JSON.parse(Buffer.from(match[1], "base64url").toString("utf8")));
      return { note: note!.replace(progressMarker, "") || null, ...progress };
    } catch { /* keep unrecognised staff text; never infer history from it */ }
  }
  return { note, ...schema.parse({}) };
}

export function progressNote(raw: string | null, changes: Partial<Progress>, keepPass = true) {
  const { note, ...current } = leadProgress(raw);
  const record = schema.parse({ ...current, ...changes });
  const marker = "[AvernaIntakeV1:" + Buffer.from(JSON.stringify(record)).toString("base64url") + "]";
  const pass = keepPass ? raw?.match(trialMarker)?.[1] : null;
  return [note, marker, pass ? "[AvernaTrialV1:" + pass + "]" : null].filter(Boolean).join("\n");
}

export function leadVersion(row: { id: string; note: string | null; status: string; appointmentAt: Date | null }) {
  return createHash("sha256").update(JSON.stringify([row.id, row.note, row.status, row.appointmentAt])).digest("hex");
}
