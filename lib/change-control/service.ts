import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ChangeError, TRANSFER, REVERSE, RESCHEDULE, transferEvent, type ChangeRequest, type Preview, type Proposal } from "./contracts";
import { issue, verify } from "./token";
import { DAY, conflicts, midnight, moveTimes, stamp, localTime } from "./timetable";
import { lessonsEnabled, readDates } from "./dates";

type Tx = Prisma.TransactionClient;
type Admin = { id: string; name: string | null; role: string };
type Plan = {
  card: Omit<Preview, "token">; state: unknown;
  apply: () => Promise<{ action: string; detail: unknown }>;
};
const groupSelect = { id: true, teacherId: true, name: true, schedule: true, updatedAt: true,
  teacher: { select: { user: { select: { name: true } } } }, _count: { select: { students: true, rosterMembers: true } },
} as const;
type Group = Prisma.GroupGetPayload<{ select: typeof groupSelect }>;
const ref = (g: Group) => ({ id: g.id, name: g.name, teacherId: g.teacherId, revised: g.updatedAt.toISOString() });
const describe = (g: Group) => [g.name, g.teacher.user.name, g.schedule].filter(Boolean).join(" · ");

export async function activeAdmin(tx: Pick<Tx, "user">, userId: string) {
  const admin = await tx.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true } });
  if (!admin || admin.role !== "ADMIN") throw new ChangeError("forbidden", 403);
  return admin;
}

async function originalEvent(tx: Tx, eventId: string) {
  const row = await tx.auditLog.findUnique({ where: { id: eventId }, select: { action: true, detail: true, role: true } });
  if (row?.action !== TRANSFER || row.role !== "ADMIN" || !row.detail) throw new ChangeError("stale");
  try {
    const parsed = transferEvent.parse(JSON.parse(row.detail));
    if (parsed.reversedEvent !== null) throw new ChangeError("stale");
    return parsed;
  } catch { throw new ChangeError("stale"); }
}

async function transferPlan(tx: Tx, p: Exclude<Proposal, { kind: "lesson" }>): Promise<Plan> {
  const event = p.kind === "undo" ? await originalEvent(tx, p.eventId) : null;
  const studentId = p.kind === "transfer" ? p.studentId : event!.studentId;
  const destination = p.kind === "transfer" ? p.toId : event!.before.id;
  const s = await tx.student.findUnique({
    where: { id: studentId },
    select: { id: true, userId: true, user: { select: { name: true, role: true } }, groupId: true, updatedAt: true, blacklisted: true },
  });
  if (!s?.groupId || s.blacklisted || s.user.role !== "STUDENT") throw new ChangeError("inactive");
  if (p.kind === "transfer" && p.fromId !== s.groupId) throw new ChangeError("stale");
  if (s.groupId === destination) throw new ChangeError("same");
  const [from, to] = await Promise.all([s.groupId, destination].map(id => tx.group.findUnique({ where: { id }, select: groupSelect })));
  if (!from || !to) throw new ChangeError("stale");
  if (event && (s.groupId !== event.after.id || s.updatedAt.toISOString() !== event.afterRevision ||
      from.teacherId !== event.after.teacherId || to.teacherId !== event.before.teacherId ||
      from.updatedAt.toISOString() !== event.after.revised || to.updatedAt.toISOString() !== event.before.revised)) {
    throw new ChangeError("stale");
  }
  return {
    card: {
      title: (event ? "Oʻtkazishni bekor qilish: " : "Guruhni almashtirish: ") + (s.user.name || s.id),
      before: describe(from), after: describe(to), blockers: [],
      effect: "1 oʻquvchi. Yangi guruh darslari va vazifalariga kirish oʻzgaradi. Avvalgi baholar va davomat oʻchmaydi.",
    },
    state: { s, from, to },
    apply: async () => {
      // Monotonic revision prevents same-millisecond ABA and reusing a confirmation after undo.
      const revision = new Date(Math.max(Date.now(), +s.updatedAt + 1));
      const changed = await tx.student.updateMany({
        where: { id: s.id, groupId: from.id, updatedAt: s.updatedAt, blacklisted: false },
        data: { groupId: to.id, updatedAt: revision },
      });
      if (changed.count !== 1) throw new ChangeError("stale");
      return { action: event ? REVERSE : TRANSFER, detail: {
        version: 1, studentId: s.id, before: ref(from), after: ref(to), beforeRevision: s.updatedAt.toISOString(),
        afterRevision: revision.toISOString(), reversedEvent: p.kind === "undo" ? p.eventId : null,
      } };
    },
  };
}

async function lessonPlan(tx: Tx, p: Extract<Proposal, { kind: "lesson" }>, now: Date): Promise<Plan> {
  const group = await tx.group.findUnique({ where: { id: p.groupId }, select: groupSelect });
  if (!group) throw new ChangeError("stale");
  const times = moveTimes(group, p, now);
  const start = midnight(p.day < p.nextDay ? p.day : p.nextDay);
  const end = new Date(+midnight(p.day > p.nextDay ? p.day : p.nextDay) + DAY);
  const teacherId = group.teacherId;
  // The existing attendance form replaces the entire day's register for a group.
  // Never move a class with recorded attendance/lesson notes or onto a day that already has them.
  const dateWhere = {
    groupId: group.id,
    OR: [...new Set([p.day, p.nextDay])].map(day => ({ date: { gte: midnight(day), lt: new Date(+midnight(day) + DAY) } })),
  };
  const [groups, slots, attendance, log] = await Promise.all([
    tx.group.findMany({ where: { teacherId }, orderBy: { id: "asc" }, take: 201,
      select: { id: true, name: true, teacherId: true, schedule: true, updatedAt: true } }),
    tx.tutorSlot.findMany({ where: { teacherId }, orderBy: { id: "asc" }, take: 501,
      select: { day: true, startTime: true, endTime: true } }),
    tx.attendance.findFirst({ where: dateWhere, select: { id: true } }),
    tx.lessonLog.findFirst({ where: dateWhere, select: { id: true } }),
  ]);
  if (groups.length > 200 || slots.length > 500 || !groups.some(g => g.id === group.id)) throw new ChangeError("limit");
  const changes = await readDates(tx, groups, start, end);
  const blockers = conflicts(group.id, times, groups, slots, changes);
  if (attendance || log) blockers.push("Bu sanalardan birida davomat yoki dars yozuvi mavjud.");
  if (!lessonsEnabled()) blockers.push("Faqat tekshiruv. Bir martalik koʻchirish saqlash xizmati yoqilmagan.");
  const count = group._count.students + group._count.rosterMembers;
  const range = localTime(new Date(+times.originalAt + (+times.endAt - +times.startAt)));
  return {
    card: {
      title: group.name + " · " + (group.teacher.user.name || "Oʻqituvchi"),
      before: stamp(times.originalAt) + "–" + range, after: stamp(times.startAt) + "–" + localTime(times.endAt), blockers,
      effect: "1 dars · " + count + " oʻquvchi. Haftalik jadval saqlanadi. Xona tekshirilmaydi: tizimda xonalar reyestri yoʻq.",
    },
    state: { group, groups, slots, changes, times },
    apply: async () => {
      if (!lessonsEnabled()) throw new ChangeError("unavailable", 503);
      const overrideId = randomUUID();
      const inserted = await tx.$executeRaw`
        INSERT INTO "lesson_overrides" ("id","groupId","teacherId","baseSchedule","originalAt","startAt","endAt")
        VALUES (${overrideId}, ${group.id}, ${teacherId}, ${group.schedule}, ${times.originalAt}, ${times.startAt}, ${times.endAt})
        ON CONFLICT ("groupId", "originalAt") DO NOTHING`;
      if (inserted !== 1) throw new ChangeError("stale");
      return { action: RESCHEDULE, detail: {
        version: 1, groupId: group.id, overrideId, before: times.originalAt.toISOString(),
        after: times.startAt.toISOString(), end: times.endAt.toISOString(),
      } };
    },
  };
}

export async function executeChange(actorId: string, request: ChangeRequest) {
  return db.$transaction(async tx => {
    const admin: Admin = await activeAdmin(tx, actorId);
    const p = request.proposal;
    const plan = p.kind === "lesson" ? await lessonPlan(tx, p, new Date()) : await transferPlan(tx, p);
    const binding = { p, card: plan.card, state: plan.state };
    if (request.intent === "preview") {
      const token = plan.card.blockers.length ? null : issue(actorId, binding, Date.now());
      return { preview: { ...plan.card, token } };
    }
    if (!request.acknowledged || plan.card.blockers.length) throw new ChangeError("stale");
    verify(actorId, binding, request.token, Date.now());
    const result = await plan.apply();
    // Audit is mandatory: any failure rolls the change back. Never update or erase a previous event.
    await tx.auditLog.create({ data: {
      actorId: admin.id, actorName: admin.name || "Admin", role: "ADMIN",
      action: result.action, detail: JSON.stringify(result.detail),
    } });
    return { saved: true as const };
  }, { isolationLevel: "Serializable" });
}
