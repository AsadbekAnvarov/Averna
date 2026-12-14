import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { leadProgress } from "./admissions-progress";
import { listOwners } from "./admin-leads";
import { confirmedTrial } from "./trial-pass";
import { leadBatches, leadPageSize, newestLeadOrder } from "./admin-lead-scan";

export async function operationsAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") return null;
  const admin = await db.user.findUnique({
    where: { id: session.user.id }, select: { id: true, name: true, role: true, email: true, image: true },
  });
  return admin?.role === "ADMIN" ? admin : null;
}

export const localTime = (stamp: number) => new Date(stamp + 5 * 3600_000).toISOString().slice(0,16).replace("T", " ");
type Lead = {
  id: string; note: string | null; status: string; appointmentAt: Date | null;
  createdAt: Date; fullName: string; groupName: string | null;
};

export function todayTask(row: Lead, now: Date, owners: Map<string, string>) {
  if (!["NEW", "SCHEDULED", "TRIAL"].includes(row.status)) return null;
  const today = localTime(now.getTime()).slice(0, 10);
  const p = leadProgress(row.note);
  const next = p.followUpAt ? Date.parse(p.followUpAt) : null;
  const trial = confirmedTrial(row);
  const starts = trial ? Date.parse(trial.starts) : null;
  const ends = starts && trial ? starts + trial.duration * 60_000 : null;
  const reminder = next !== null && localTime(next).slice(0, 10) <= today;
  const lessonToday = starts !== null && localTime(starts).slice(0, 10) === today;
  const pastTrial = ends !== null && ends <= now.getTime();
  const invalidOwner = !!p.ownerId && !owners.has(p.ownerId);
  const owner = p.ownerId ? owners.get(p.ownerId) : null;

  if (!reminder && !lessonToday && !invalidOwner && !pastTrial && (next !== null || starts !== null)) return null;
  const followUpLate = reminder && next < now.getTime();
  const late = followUpLate || pastTrial;
  let action: string;
  if (invalidOwner) action = "Masʼulni yangilash";
  else if (pastTrial) action = "Qatnashuvni tekshirish";
  else if (followUpLate || (reminder && !lessonToday)) action = "Qayta bogʻlanish";
  else if (row.status === "NEW") action = p.contactedAt ? "Sinov vaqtini kelishish" : "Birinchi aloqa";
  else if (row.status === "SCHEDULED") action = trial ? "Bugungi sinov darsi" : "Tasdiqni tekshirish";
  else action = p.attendedAt ? "Darsdan keyin bogʻlanish" : "Qatnashuvni tekshirish";

  const deadlines = [reminder ? next : null, pastTrial ? ends : lessonToday ? starts : null]
    .filter((value): value is number => value !== null);
  return {
    id: row.id, name: row.fullName, group: row.groupName, action,
    owner: owner || (invalidOwner ? "Qayta tanlang" : "Belgilanmagan"),
    activeOwnerId: owner ? p.ownerId : null,
    followUp: next !== null ? localTime(next) : null, followUpLate, late,
    lesson: starts !== null ? localTime(starts) : null, teacher: trial?.teacher,
    priority: late ? 0 : deadlines.length ? 1 : 2,
    due: deadlines.length ? Math.min(...deadlines) : row.createdAt.getTime(),
  };
}

export const taskScopes = ["all", "mine", "unassigned", "overdue"] as const;
export type TaskScope = typeof taskScopes[number];

export async function openTasks(now: Date, requestedPage: number, scope: TaskScope = "all", adminId?: string) {
  const admins = await listOwners();
  const owners = new Map(admins.map(a => [a.id, a.name || a.username || "Admin"]));
  const tasks: NonNullable<ReturnType<typeof todayTask>>[] = [];
  for await (const batch of leadBatches((seek, take) => db.financeLead.findMany({
    where: { ...seek, status: { in: ["NEW", "SCHEDULED", "TRIAL"] } },
    select: { id: true, fullName: true, status: true, groupName: true, appointmentAt: true, note: true, createdAt: true },
    orderBy: newestLeadOrder, take,
  }))) {
    for (const row of batch) {
      const task = todayTask(row, now, owners);
      if (!task || (scope === "mine" && task.activeOwnerId !== adminId) ||
          (scope === "unassigned" && task.activeOwnerId !== null) ||
          (scope === "overdue" && !task.late)) continue;
      tasks.push(task);
    }
  }
  tasks.sort((a, b) => a.priority - b.priority || a.due - b.due || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const total = tasks.length;
  const pages = Math.max(1, Math.ceil(total / leadPageSize));
  const page = Math.min(requestedPage, pages);
  return { tasks: tasks.slice((page - 1) * leadPageSize, page * leadPageSize), total, pages, page };
}

export async function staffingGaps() {
  const groups = await db.group.findMany({
    where: { OR: [{ students: { some: {} } }, { rosterMembers: { some: {} } }] },
    select: { id: true, name: true, schedule: true, teacher: { select: { user: { select: { role: true } } } } },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  return groups.flatMap(g => {
    const reasons: string[] = [];
    if (!g.schedule?.trim()) reasons.push("Jadval kiritilmagan");
    if (g.teacher.user.role !== "TEACHER") reasons.push("Oʻqituvchi rolini tekshiring");
    return reasons.length ? [{ id: g.id, name: g.name, reasons }] : [];
  });
}
