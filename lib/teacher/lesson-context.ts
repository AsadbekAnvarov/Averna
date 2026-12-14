import { dayKey } from "@/lib/change-control/timetable";

export const schoolToday = (now = new Date()) => dayKey(now);

export function lessonDate(raw: unknown): string | null {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || raw.startsWith("0000-")) return null;
  const at = new Date(raw + "T00:00:00.000Z");
  return Number.isFinite(+at) && at.toISOString().slice(0, 10) === raw ? raw : null;
}

export function lessonHref(page: "attendance" | "lessons", group: string, date: string, extra = {}) {
  return `/teacher/${page}?${new URLSearchParams({ group, date, ...extra })}`;
}

// Attendance stores date-only values at UTC midnight, not the local midnight instant.
export function attendanceDay(date: string) {
  const gte = new Date(date + "T00:00:00.000Z");
  return { gte, lt: new Date(+gte + 86_400_000) };
}

export function lessonGroup<T extends { id: string }>(groups: T[], id: unknown) {
  return id === undefined ? groups[0] : groups.find(g => g.id === id);
}
