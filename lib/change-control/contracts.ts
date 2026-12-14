import { z } from "zod";

export const TRANSFER = "Student group transfer";
export const REVERSE = "Student group transfer reversed";
export const RESCHEDULE = "Dated lesson rescheduled";

export const id = z.string().regex(/^[A-Za-z0-9_-]{1,96}$/);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const proposal = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("transfer"), studentId: id, fromId: id, toId: id }).strict(),
  z.object({ kind: z.literal("undo"), eventId: id }).strict(),
  z.object({ kind: z.literal("lesson"), groupId: id, day, nextDay: day, nextTime: z.string().regex(/^\d{2}:\d{2}$/) }).strict(),
]);
export const requestSchema = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("preview"), proposal }).strict(),
  z.object({ intent: z.literal("confirm"), proposal, acknowledged: z.literal(true), token: z.string().max(85) }).strict(),
]);
const groupRef = z.object({ id, name: z.string(), teacherId: id, revised: z.string().datetime() });
export const transferEvent = z.object({
  version: z.literal(1), studentId: id, before: groupRef, after: groupRef,
  beforeRevision: z.string().datetime(), afterRevision: z.string().datetime(), reversedEvent: id.nullable(),
}).strict();
export const lessonEvent = z.object({
  version: z.literal(1), groupId: id, before: z.string().datetime(), after: z.string().datetime(),
  end: z.string().datetime(), overrideId: id,
}).strict();

export type Proposal = z.infer<typeof proposal>;
export type ChangeRequest = z.infer<typeof requestSchema>;
export type Preview = {
  title: string; before: string; after: string; effect: string; blockers: string[]; token: string | null;
};
export type GroupChoice = { id: string; name: string; teacher: string; schedule: string | null };
export type StudentChoice = { id: string; name: string; groupId: string };
export type JournalEntry = {
  id: string; actor: string; action: string; date: string; summary: string; reversible: boolean;
};

export class ChangeError extends Error {
  constructor(public code: string, public status = 409) { super(code); }
}
