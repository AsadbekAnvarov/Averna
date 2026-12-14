import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ChangeError } from "./contracts";
import { dayKey, midnight, localTime, strictSchedule, type DatedLesson, type ScheduleGroup } from "./timetable";

export function lessonsEnabled() { return process.env.DATED_LESSON_OVERRIDES === "1"; }
type Queries = Pick<Prisma.TransactionClient, "$queryRaw">;

/** Groups are always loaded by a server-authorized account. Never pass arbitrary IDs from a browser. */
export async function readDates(tx: Queries, groups: ScheduleGroup[], start: Date, end: Date) {
  if (!lessonsEnabled() || !groups.length) return [];
  if (groups.length > 200) throw new ChangeError("limit");
  const rows = await tx.$queryRaw<DatedLesson[]>`
    SELECT "id","groupId","teacherId","baseSchedule","originalAt","startAt","endAt" FROM "lesson_overrides"
    WHERE "groupId" IN (${Prisma.join(groups.map(g => g.id))})
      AND (("originalAt" >= ${start} AND "originalAt" < ${end}) OR ("startAt" >= ${start} AND "startAt" < ${end}))
    ORDER BY "originalAt", "id" LIMIT 501`;
  if (rows.length > 500) throw new ChangeError("limit");
  const owners = new Map(groups.map(g => [g.id, g]));
  for (const row of rows) {
    const g = owners.get(row.groupId);
    if (!g || g.teacherId !== row.teacherId || g.schedule !== row.baseSchedule || !strictSchedule(row.baseSchedule)) {
      throw new ChangeError("outdated_schedule");
    }
  }
  return rows;
}

export async function calendarDates(groups: ScheduleGroup[], start: Date, end: Date) {
  try { return { rows: await readDates(db, groups, start, end), unavailable: false }; }
  catch { return { rows: [] as DatedLesson[], unavailable: true }; }
}

export function monthKey(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

export async function calendarMonth(groups: ScheduleGroup[], year: number, month: number) {
  return calendarDates(groups, midnight(monthKey(year, month, 1)), midnight(monthKey(year, month + 1, 1)));
}

/** Replace only this group's dated occurrence. A class can move across a month boundary. */
export function labelsOn(group: ScheduleGroup, date: string, rows: DatedLesson[], weekly: boolean) {
  const own = rows.filter(row => row.groupId === group.id);
  const original = own.some(row => dayKey(row.originalAt) === date);
  const moved = own.filter(row => dayKey(row.startAt) === date)
    .map(row => localTime(row.startAt) + " · " + group.name + " (moved)");
  return weekly && !original ? [...moved, group.name] : moved;
}

export function weeklyDays(schedule: string | null, fallback: number[]) {
  return lessonsEnabled() ? strictSchedule(schedule)?.days ?? fallback : fallback;
}
