import { db } from "@/lib/db";
import { leadProgress } from "@/lib/admissions-progress";
import { confirmedTrial } from "@/lib/trial-pass";
import { tashkentDayStart, tashkentHour, tashkentWeekday } from "@/lib/utils";
import { dayNames, periodName, trialPreferences, trialSources } from "@/lib/trial-preferences";

export const reportPeriods = [7, 30, 90] as const;
export const reportLimit = 5000;
type Period = (typeof reportPeriods)[number];
type Row = {
  id: string; createdAt: Date; status: string; appointmentAt: Date | null; note: string | null;
};
type Preference = NonNullable<ReturnType<typeof trialPreferences>>;
type Demand = Pick<Preference, "level" | "time" | "days"> & {
  requests: number; chosen: number; flagged: number; waiting: number;
};
type Slot = { weekday: number; period: string; bookings: number };

function counts() {
  return { requests: 0, attended: 0, converted: 0, otherEnrolled: 0 };
}

/** One row per request, not per person or calendar day. Return aggregates only. */
export function summarizeAdmissions(rows: Row[], now: Date) {
  const totals = { ...counts(), preferences: 0, waiting: 0, upcoming: 0 };
  const channels = [...trialSources, "unknown" as const].map(source => ({ source, ...counts() }));
  const demand = new Map<string, Demand>();
  const slots = new Map<number, Slot>();

  for (const row of rows) {
    const progress = leadProgress(row.note);
    const choice = trialPreferences(progress.note);
    const channel = channels.find(c => c.source === (choice?.source ?? "unknown"))!;
    totals.requests++;
    channel.requests++;

    // TRIAL on older records was ambiguous. A booking, elapsed date, or
    // enrollment alone is not proof of attendance. Closed trials can have a visit.
    const visit = Date.parse(progress.attendedAt ?? "");
    const admission = Date.parse(progress.enrolledAt ?? "");
    const attended = ["TRIAL", "ENROLLED", "LOST"].includes(row.status) &&
      visit >= row.createdAt.getTime() && visit <= now.getTime() &&
      (!row.appointmentAt || visit >= row.appointmentAt.getTime());
    if (attended) {
      totals.attended++;
      channel.attended++;
    }
    if (row.status === "ENROLLED") {
      if (attended && admission >= visit && admission <= now.getTime()) {
        totals.converted++;
        channel.converted++;
      } else {
        totals.otherEnrolled++;
        channel.otherEnrolled++;
      }
    }

    // Use the actual, signed appointment in Tashkent time, never the requested
    // day or a manually entered appointment date. No invitation is issued here.
    const booking = row.status === "SCHEDULED" ? confirmedTrial(row) : null;
    if (booking && row.appointmentAt && row.appointmentAt > now) {
      const weekday = tashkentWeekday(row.appointmentAt) || 7;
      const hour = tashkentHour(row.appointmentAt);
      const key = weekday * 3 + (hour < 12 ? 0 : hour < 17 ? 1 : 2);
      const slot = slots.get(key) ?? { weekday, period: periodName(hour), bookings: 0 };
      slot.bookings++;
      slots.set(key, slot);
      totals.upcoming++;
    }

    if (!choice || !(choice.level || choice.time || choice.days || choice.waitlist)) continue;
    const { level, time, days } = choice;
    const key = [level, time, days].join("|");
    const group = demand.get(key) ?? { level, time, days, requests: 0, chosen: 0, flagged: 0, waiting: 0 };
    totals.preferences++;
    group.requests++;
    if (choice.chosen) group.chosen++;
    if (choice.waitlist) {
      group.flagged++;
      if (row.status === "NEW" && !progress.confirmedAt && !progress.attendedAt) {
        group.waiting++;
        totals.waiting++;
      }
    }
    demand.set(key, group);
  }

  return {
    totals, channels,
    demand: [...demand.values()].sort((a, b) => b.waiting - a.waiting || b.requests - a.requests),
    upcoming: [...slots.entries()].sort(([a], [b]) => a - b)
      .map(([, slot]) => ({ day: dayNames[slot.weekday], period: slot.period, bookings: slot.bookings })),
  };
}

/** Calendar-day cohort; outcomes can change after a request was submitted. */
export async function readAdmissionsInsights(period: Period, now = new Date()) {
  const start = new Date(tashkentDayStart(now).getTime() - (period - 1) * 86_400_000);
  const rows = await db.financeLead.findMany({
    where: { createdAt: { gte: start, lte: now } },
    select: { id: true, createdAt: true, status: true, appointmentAt: true, note: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: reportLimit + 1,
  });
  return {
    ...summarizeAdmissions(rows.slice(0, reportLimit), now),
    period, start, now, limited: rows.length > reportLimit,
  };
}

export type AdmissionsInsights = Awaited<ReturnType<typeof readAdmissionsInsights>>;
