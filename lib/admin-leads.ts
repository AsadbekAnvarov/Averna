import { z } from "zod";
import { db } from "@/lib/db";
import { adminTrial, confirmTrial, confirmedTrial, confirmTrialCommand } from "./trial-pass";
import { leadProgress, leadVersion, progressNote, type Progress } from "./admissions-progress";

const select = { id: true, fullName: true, phone: true, groupName: true, status: true, appointmentAt: true, note: true, createdAt: true } as const;
const version = z.string().regex(/^[a-f0-9]{64}$/);
export const leadId = z.string().regex(/^[\w-]{1,80}$/);
const change = { id: leadId, version };
export const leadStates = ["NEW", "SCHEDULED", "TRIAL", "ENROLLED", "LOST"] as const;
export const leadCommand = z.discriminatedUnion("action", [
  confirmTrialCommand.extend(change),
  z.object({
    action: z.literal("ADD_LEAD"), id: z.string().uuid(), fullName: z.string().trim().min(1).max(250),
    phone: z.string().trim().min(3).max(80), groupName: z.string().trim().max(250),
    appointmentDate: z.union([z.literal(""), z.string().date()]),
    note: z.string().trim().max(2000).refine(text => !/\[Averna(?:Trial|Intake)V1:/.test(text)),
  }).strict(),
  z.object({ action: z.literal("CONTACT_LEAD"), ...change }).strict(),
  z.object({
    action: z.literal("PLAN_LEAD"), ...change, ownerId: leadId.nullable(),
    date: z.string().date().nullable(), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  }).strict(),
  z.object({ action: z.literal("UPDATE_LEAD"), ...change, status: z.enum(leadStates) }).strict(),
]);
type Command = z.infer<typeof leadCommand>;

export function leadAuditAction(c: Command) {
  if (c.action === "ADD_LEAD") return "Added admissions lead";
  if (c.action === "CONTACT_LEAD") return "Contacted admissions lead";
  if (c.action === "PLAN_LEAD") return "Assigned admissions follow-up";
  if (c.action === "CONFIRM_TRIAL") return "Confirmed trial lesson";
  return ({
    TRIAL: "Recorded trial attendance", ENROLLED: "Enrolled admissions lead",
    LOST: "Closed admissions lead", NEW: "Reopened admissions lead", SCHEDULED: "Updated admissions lead",
  })[c.status];
}

export async function listAdminLeads(focus?: string) {
  const [rows, owners] = await Promise.all([
    db.financeLead.findMany({
      select, ...(focus ? { where: { id: focus } } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: focus ? 1 : 201,
    }),
    listOwners(),
  ]);
  return {
    limited: rows.length > 200, owners, focus,
    leads: rows.slice(0, 200).map(r => {
      const { note, ...progress } = leadProgress(r.note);
      const trial = confirmedTrial(r);
      const end = trial ? Date.parse(trial.starts) + trial.duration * 60_000 : null;
      return {
        ...r, note, progress, version: leadVersion(r), pass: adminTrial(r).pass,
        trialEnd: end === null ? null : new Date(end).toISOString(),
        canAttend: (r.status === "TRIAL" && !progress.attendedAt && (!r.appointmentAt || r.appointmentAt.getTime() <= Date.now())) ||
          (r.status === "SCHEDULED" && end !== null && end <= Date.now()),
        appointmentAt: r.appointmentAt?.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }) ?? null,
        createdAt: r.createdAt.toISOString(),
      };
    }),
  };
}
export function listOwners() {
  return db.user.findMany({
    where: { role: "ADMIN" }, select: { id: true, name: true, username: true }, orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}
export type AdminLeads = Awaited<ReturnType<typeof listAdminLeads>>;

export async function mutateAdminLead(c: Command) {
  if (c.action === "CONFIRM_TRIAL") return confirmTrial(c);
  if (c.action === "ADD_LEAD") {
    const result = await db.financeLead.createMany({
      data: [{
        id: c.id, fullName: c.fullName, phone: c.phone, groupName: c.groupName || null,
        appointmentAt: c.appointmentDate ? new Date(c.appointmentDate + "T00:00:00+05:00") : null, note: c.note || null,
      }],
      skipDuplicates: true,
    });
    return result.count === 1 ? true : null; // Retried create: success without a second audit event.
  }
  const row = await db.financeLead.findUnique({
    where: { id: c.id }, select: { id: true, status: true, appointmentAt: true, note: true },
  });
  if (!row || leadVersion(row) !== c.version) return false;
  const progress = leadProgress(row.note);
  const now = new Date();
  const open = ["NEW", "SCHEDULED", "TRIAL"].includes(row.status);
  const change: Partial<Progress> = {};
  let status = row.status;
  if (c.action === "CONTACT_LEAD") {
    if (status !== "NEW" || progress.contactedAt) return false;
    change.contactedAt = now.toISOString();
  } else if (c.action === "PLAN_LEAD") {
    if (!open || !!c.date !== !!c.time || (c.date && !c.ownerId)) return false;
    const next = c.date ? new Date(c.date + "T" + c.time + ":00+05:00") : null;
    if (next && (next <= now || next.getTime() > now.getTime() + 366 * 86400_000)) return false;
    change.followUpAt = next?.toISOString() ?? null;
    change.ownerId = c.ownerId;
    if (change.followUpAt === progress.followUpAt && c.ownerId === progress.ownerId) return false;
    if (c.ownerId && !await db.user.findFirst({ where: { id: c.ownerId, role: "ADMIN" }, select: { id: true } })) return false;
  } else {
    status = c.status;
    switch (status) {
      case "SCHEDULED":
        return false; // Only a signed, explicit CONFIRM_TRIAL can create this state.
      case "TRIAL": {
        const appointment = confirmedTrial(row);
        const ended = appointment && Date.parse(appointment.starts) + appointment.duration * 60_000 <= now.getTime();
        const legacy = row.status === "TRIAL" && (!row.appointmentAt || row.appointmentAt <= now);
        if (progress.attendedAt || (!ended && !legacy)) return false;
        change.attendedAt = now.toISOString(); // admin's acknowledgement, never an inferred visit
        break;
      }
      case "ENROLLED":
        if (row.status !== "TRIAL" || !progress.attendedAt || progress.enrolledAt) return false;
        change.enrolledAt = now.toISOString();
        change.followUpAt = null;
        break;
      case "LOST":
        if (!open) return false;
        change.followUpAt = null;
        break;
      case "NEW":
        if (row.status !== "LOST") return false;
        change.contactedAt = change.confirmedAt = change.attendedAt = change.enrolledAt = null;
        break;
    }
  }
  const result = await db.financeLead.updateMany({
    where: { id: c.id, status: row.status, appointmentAt: row.appointmentAt, note: row.note },
    data: {
      status, note: progressNote(row.note, change, status === "SCHEDULED"),
      ...(row.status === "LOST" && status === "NEW" ? { appointmentAt: null } : {}),
    },
  });
  return result.count === 1;
}
