import { parseSchedule } from "@/lib/utils";

const SCHOOL_OFFSET_MS = 5 * 60 * 60_000; // Fergana is UTC+5 year-round.
export const SCHOOL_DAY_MS = 86_400_000;
export const schoolToday = (now = new Date()) => new Date(+now + SCHOOL_OFFSET_MS).toISOString().slice(0, 10);
export const schoolDayStart = (date: string) => new Date(date + "T00:00:00+05:00");

const UZBEK_DAYS = [
  /^(yak|yakshanba)$/i, /^(dush|dushanba)$/i, /^(sesh|seshanba)$/i,
  /^(chor|chorshanba)$/i, /^(pay|paysh|payshanba)$/i,
  /^(jum|juma)$/i, /^(shan|shanba)$/i,
];

/** The groups form suggests Uzbek weekday abbreviations; also accept legacy English labels. */
export function schoolSchedule(value: string | null) {
  const { days, time } = parseSchedule(value);
  const resolved = new Set(days);
  for (const item of (value ?? "").split(/[^\p{L}]+/u)) {
    const day = UZBEK_DAYS.findIndex(pattern => pattern.test(item));
    if (day >= 0) resolved.add(day);
  }
  return { days: [...resolved], time: time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : null };
}

export function lessonDate(raw: unknown): string | null {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || raw.startsWith("0000-")) return null;
  const at = new Date(raw + "T00:00:00.000Z");
  return Number.isFinite(+at) && at.toISOString().slice(0, 10) === raw ? raw : null;
}

export function lessonHref(page: "attendance" | "lessons", group: string, date: string, extra: { outcome?: string; saved?: string } = {}) {
  return `/teacher/${page}?${new URLSearchParams({ group, date, ...extra })}`;
}

// Attendance stores date-only values at UTC midnight, not the local midnight instant.
export function attendanceDay(date: string) {
  const gte = new Date(date + "T00:00:00.000Z");
  return { gte, lt: new Date(+gte + SCHOOL_DAY_MS) };
}

export function lessonGroup<T extends { id: string }>(groups: T[], id: unknown) {
  return id === undefined ? groups[0] : groups.find(g => g.id === id);
}
