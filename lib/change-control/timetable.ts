import { ChangeError, type Proposal } from "./contracts";

const DAY_NAMES = [
  ["sun", "sunday", "yak", "yakshanba", "вс", "воскресенье"],
  ["mon", "monday", "dush", "dushanba", "пн", "понедельник"],
  ["tue", "tues", "tuesday", "sesh", "seshanba", "вт", "вторник"],
  ["wed", "weds", "wednesday", "chor", "chorshanba", "ср", "среда"],
  ["thu", "thur", "thurs", "thursday", "pay", "payshanba", "чт", "четверг"],
  ["fri", "friday", "jum", "juma", "пт", "пятница"],
  ["sat", "saturday", "shan", "shanba", "сб", "суббота"],
];
const weekday = (s: string) => DAY_NAMES.findIndex(names => names.includes(s.trim().toLowerCase()));
const clock = (s: string) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s)
  ? Number(s.split(":")[0]) * 60 + Number(s.slice(-2)) : -1;
const MINUTE = 60_000;
export const DAY = 86_400_000;
export const dayKey = (at: Date) => new Date(at.getTime() + 300 * MINUTE).toISOString().slice(0, 10);
export const localTime = (at: Date) => new Date(at.getTime() + 300 * MINUTE).toISOString().slice(11, 16);
export const stamp = (at: Date) => dayKey(at) + " · " + localTime(at);
export const midnight = (key: string) => new Date(key + "T00:00:00+05:00");
export const keyWeekday = (key: string) => new Date(key + "T00:00:00Z").getUTCDay();
const atMinute = (day: string, minutes: number) => new Date(midnight(day).getTime() + minutes * MINUTE);

/** Only one unambiguous, explicit same-day range; never invent an end time. */
export function strictSchedule(value: string | null) {
  const match = value?.trim().match(/^([\p{L},./·\s]+?)\s*(\d{1,2}:\d\d)\s*[-–—]\s*(\d{1,2}:\d\d)$/u);
  if (!match) return null;
  const days = match[1].split(/[,./·\s]+/).filter(Boolean).map(weekday);
  const start = clock(match[2]), end = clock(match[3]);
  if (!days.length || new Set(days).size !== days.length || days.includes(-1) || start < 0 || end <= start) return null;
  return { days, start, end };
}

export type ScheduleGroup = { id: string; name: string; teacherId: string; schedule: string | null };
export type DatedLesson = {
  id: string; groupId: string; teacherId: string; baseSchedule: string;
  originalAt: Date; startAt: Date; endAt: Date;
};
export type TimeMove = Pick<DatedLesson, "originalAt" | "startAt" | "endAt">;
type Slot = { day: string; startTime: string; endTime: string };

export function moveTimes(group: ScheduleGroup, p: Extract<Proposal, { kind: "lesson" }>, now: Date): TimeMove {
  const schedule = strictSchedule(group.schedule);
  if (!schedule) throw new ChangeError("schedule");
  const next = clock(p.nextTime);
  if (next < 0 || next + schedule.end - schedule.start >= 1440) throw new ChangeError("time", 400);
  for (const date of [p.day, p.nextDay]) {
    const start = midnight(date);
    if (!Number.isFinite(+start) || dayKey(start) !== date) throw new ChangeError("time", 400);
  }
  if (!schedule.days.includes(keyWeekday(p.day))) throw new ChangeError("no_lesson");
  const originalAt = atMinute(p.day, schedule.start), startAt = atMinute(p.nextDay, next);
  if (+originalAt === +startAt) throw new ChangeError("same");
  if ([originalAt, startAt].some(date => +date <= +now || +date > +now + 90 * DAY)) throw new ChangeError("window");
  return { originalAt, startAt, endAt: atMinute(p.nextDay, next + schedule.end - schedule.start) };
}

export function conflicts(groupId: string, move: TimeMove, groups: ScheduleGroup[], slots: Slot[], changes: DatedLesson[]) {
  const blocked = new Set<string>();
  const target = dayKey(move.startAt), wd = keyWeekday(target);
  const overlaps = (start: Date, end: Date) => +start < +move.endAt && +move.startAt < +end;
  for (const c of changes) {
    if (c.groupId === groupId && +c.originalAt === +move.originalAt) blocked.add("Bu dars avval koʻchirilgan.");
    if (c.groupId === groupId && dayKey(c.startAt) === target) blocked.add("Bir guruh uchun bir kunda faqat bitta davomat yuritiladi.");
    if (overlaps(c.startAt, c.endAt)) blocked.add("Koʻchirilgan boshqa dars bilan vaqt toʻqnashadi.");
  }
  for (const group of groups) {
    const weekly = strictSchedule(group.schedule);
    if (!weekly) { blocked.add(group.name + ": dars vaqti yoki davomiyligi aniq emas."); continue; }
    if (!weekly.days.includes(wd)) continue;
    const start = atMinute(target, weekly.start);
    if ((group.id === groupId && +start === +move.originalAt) ||
        changes.some(c => c.groupId === group.id && +c.originalAt === +start)) continue;
    if (group.id === groupId) blocked.add("Bir guruh uchun bir kunda faqat bitta davomat yuritiladi.");
    else if (overlaps(start, atMinute(target, weekly.end))) blocked.add(group.name + ": oʻqituvchining boshqa darsi bor.");
  }
  for (const slot of slots) {
    const start = clock(slot.startTime), end = clock(slot.endTime), d = weekday(slot.day);
    if (d < 0 || start < 0 || end <= start) { blocked.add("Yakka dars jadvali aniq emas."); continue; }
    if (d === wd && overlaps(atMinute(target, start), atMinute(target, end))) blocked.add("Yakka dars bilan vaqt toʻqnashadi.");
  }
  return [...blocked];
}
