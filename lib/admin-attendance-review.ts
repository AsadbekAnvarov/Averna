import { createHash } from "node:crypto";
import { db } from "@/lib/db";

const pageSize = 100;
const localDay = (date: Date) => new Date(date.getTime() + 5 * 3600_000).toISOString().slice(0, 10);
type Mark = { groupId: string; date: Date; status: string };
type Candidate = { id: string; groupId: string | null; attendances: Mark[] };

/** Only a current streak in the same group's actual register. Missing,
 * conflicting and excused marks are not absence. Duplicates count once. */
export function reviewSignal(student: Candidate, groupDays: string[], now: Date) {
  if (!student.groupId) return null;
  const today = localDay(now);
  const days = Array.from(new Set(groupDays.filter(d => d <= today))).sort().reverse();
  const marks = new Map<string, string>();
  for (const mark of student.attendances) {
    if (mark.groupId !== student.groupId || mark.date > now) continue;
    const day = localDay(mark.date);
    const previous = marks.get(day);
    marks.set(day, previous && previous !== mark.status ? "CONFLICT" : mark.status);
  }
  let count = 0;
  while (count < days.length && marks.get(days[count]) === "ABSENT") count++;
  if (count < 2 || days.length < count + 3) return null;
  const previous = days.slice(count, count + 3);
  if (!previous.every(day => ["PRESENT", "LATE"].includes(marks.get(day) ?? ""))) return null;
  // Stable over a continuing streak; a return followed by a new pair is new.
  const key = createHash("sha256").update(JSON.stringify([
    student.groupId, student.id, days[count - 1], days[count - 2],
  ])).digest("hex");
  return { key, count, first: days[count - 1], latest: days[0], previous };
}

export async function pendingReviews(now: Date, page = 1, onlyId?: string) {
  const date = { gte: new Date(now.getTime() - 90 * 86400_000), lte: now };
  const students = await db.student.findMany({
    where: {
      ...(onlyId ? { id: onlyId } : {}), groupId: { not: null }, user: { role: "STUDENT" },
      attendances: { some: { date, status: "ABSENT" } },
    },
    select: {
      id: true, groupId: true, user: { select: { name: true } }, group: { select: { name: true } },
      attendances: { where: { date }, select: { date: true, status: true, groupId: true } },
    },
    orderBy: { id: "asc" }, take: onlyId ? 1 : pageSize + 1, skip: onlyId ? 0 : (page - 1) * pageSize,
  });
  const limited = students.length > pageSize;
  const batch = students.slice(0, pageSize);
  const groups = Array.from(new Set(batch.flatMap(s => s.groupId ? [s.groupId] : [])));
  if (!groups.length) return { reviews: [], limited };
  // Group-level register days prevent an unmarked lesson between two absences
  // from being silently skipped.
  const calendar = await db.attendance.groupBy({
    by: ["groupId", "date"], where: { groupId: { in: groups }, date },
  });
  const days = new Map<string, string[]>();
  for (const row of calendar) {
    const list = days.get(row.groupId) ?? [];
    list.push(localDay(row.date));
    days.set(row.groupId, list);
  }
  const signals = batch.flatMap(s => {
    const signal = s.groupId && s.group && reviewSignal(s, days.get(s.groupId) ?? [], now);
    return signal ? [{ ...signal, id: s.id, student: s.user.name || "Oʻquvchi", group: s.group!.name }] : [];
  });
  if (!signals.length) return { reviews: [], limited };
  const marked = await db.auditLog.findMany({
    where: { id: { in: signals.map(s => "review-" + s.key) } }, select: { id: true },
  });
  const visited = new Set(marked.map(row => row.id));
  return { reviews: signals.filter(s => !visited.has("review-" + s.key)), limited };
}
