import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { leadProgress } from "./admissions-progress";
import { listOwners } from "./admin-leads";
import { confirmedTrial } from "./trial-pass";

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

  if (!reminder && !lessonToday && !invalidOwner && (next !== null || (starts && !pastTrial))) return null;
  let action: string;
  if (invalidOwner) action = "Masʼulni yangilash";
  else if (reminder) action = "Qayta bogʻlanish";
  else if (row.status === "NEW") action = p.contactedAt ? "Sinov vaqtini kelishish" : "Birinchi aloqa";
  else if (row.status === "SCHEDULED") {
    action = !trial ? "Tasdiqni tekshirish" : pastTrial ? "Qatnashuvni tekshirish" : "Bugungi sinov darsi";
  } else action = p.attendedAt ? "Darsdan keyin bogʻlanish" : "Qatnashuvni tekshirish";

  return {
    id: row.id, name: row.fullName, group: row.groupName, action,
    owner: owner || (invalidOwner ? "Qayta tanlang" : "Belgilanmagan"),
    followUp: next !== null ? localTime(next) : null, late: reminder && next < now.getTime(),
    lesson: starts ? localTime(starts) : null, teacher: trial?.teacher,
    due: (reminder && next) || starts || row.createdAt.getTime(),
  };
}

export async function openTasks(now: Date, page: number) {
  const [rows, admins] = await Promise.all([
    db.financeLead.findMany({
      where: { status: { in: ["NEW", "SCHEDULED", "TRIAL"] } },
      select: { id: true, fullName: true, status: true, groupName: true, appointmentAt: true, note: true, createdAt: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip: (page - 1) * 200, take: 201,
    }),
    listOwners(),
  ]);
  const owners = new Map(admins.map(a => [a.id, a.name || a.username || "Admin"]));
  const tasks = rows.slice(0, 200).flatMap(row => {
    const task = todayTask(row, now, owners);
    return task ? [task] : [];
  });
  tasks.sort((a, b) => Number(b.late) - Number(a.late) || a.due - b.due);
  return { tasks, limited: rows.length > 200 };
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
