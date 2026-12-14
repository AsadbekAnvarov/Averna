export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { calendarMonth, labelsOn, monthKey, weeklyDays } from "@/lib/change-control/dates";
import { db } from "@/lib/db";
import { forStudent } from "@/lib/homework/audience";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CalendarDays, CalendarClock, Download } from "lucide-react";
import { AccountNotice } from "@/components/account-notice";
import { PageHeader } from "@/components/ui/page-header";
import { PhoneMonth } from "@/components/calendar/phone-month";
import { buildDayItems, parseSelectedDay, type WeeklyItem } from "@/lib/calendar-days";

const DOW: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function weekdaysFromText(text: string | null | undefined): Set<number> {
  const set = new Set<number>();
  if (!text) return set;
  const t = text.toLowerCase();
  for (const [abbr, num] of Object.entries(DOW)) {
    if (t.includes(abbr)) set.add(num);
  }
  return set;
}

export default async function CalendarPage(
  props: {
    searchParams: Promise<{ m?: string; d?: string }>;
  }
) {
  const searchParams = (await props.searchParams) ?? {};
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "TEACHER") redirect("/teacher/dashboard");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const student = await db.student.findUnique({
    where: { userId: session.user.id },
    include: {
      group: true,
      tutorBookings: true,
    },
  });
  if (!student) {
    return <AccountNotice title="No student profile found" message="Sign in with a student account to view your calendar." />;
  }

  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  if (searchParams.m && /^\d{4}-\d{1,2}$/.test(searchParams.m)) {
    const [y, m] = searchParams.m.split("-");
    year = parseInt(y);
    month = parseInt(m) - 1;
  }

  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const daysInMonth = monthEnd.getDate();
  const startOffset = (monthStart.getDay() + 6) % 7; // Monday-first

  // Homework deadlines in this month
  const homework = student.groupId
    ? await db.homework.findMany({
        where: { groupId: student.groupId, dueDate: { gte: monthStart, lte: new Date(year, month + 1, 0, 23, 59) }, ...forStudent(student.id) },
      })
    : [];
  const hwByDay: Record<number, string[]> = {};
  homework.forEach((h) => {
    const d = new Date(h.dueDate).getDate();
    (hwByDay[d] ??= []).push(h.title);
  });

  const moved = await calendarMonth(student.group ? [student.group] : [], year, month);
  const lessonDays = new Set(weeklyDays(student.group?.schedule ?? null, [...weekdaysFromText(student.group?.schedule)]));
  const tutoringDays = new Set(student.tutorBookings.map((b) => DOW[b.day.slice(0, 3).toLowerCase()]));

  const prev = month === 0 ? `${year - 1}-12` : `${year}-${month}`;
  const next = month === 11 ? `${year + 1}-1` : `${year}-${month + 2}`;

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const todayDay =
    now.getFullYear() === year && now.getMonth() === month ? now.getDate() : -1;

  // Phone month view: full names per day (the sm+ grid keeps its short labels).
  const weekly: WeeklyItem[] = [

    ...student.tutorBookings
      .filter((b) => DOW[b.day.slice(0, 3).toLowerCase()] !== undefined)
      .map((b) => ({
        kind: "tutoring" as const,
        weekday: DOW[b.day.slice(0, 3).toLowerCase()],
        label: [`${b.startTime}–${b.endTime}`, b.topic].filter(Boolean).join(" · "),
      })),
  ];
  const dayItems = buildDayItems({
    year,
    month,
    weekly,
    homework: homework.map((h) => ({ due: new Date(h.dueDate), label: h.title })),
  });
  for (let d = 1; d <= daysInMonth; d++) {
    if (!student.group || moved.unavailable) break;
    const labels = labelsOn(student.group, monthKey(year, month, d), moved.rows, lessonDays.has(new Date(year, month, d).getDay()));
    dayItems[d].unshift(...labels.map(label => ({ kind: "lesson" as const, label })));
  }
  const selectedDay = parseSelectedDay(searchParams.d, daysInMonth, todayDay);

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-3xl pb-8 lg:pb-6">
        <PageHeader
          back={{ href: "/dashboard", label: "Back to Dashboard" }}
          icon={CalendarDays}
          iconClassName="text-averna-cyan"
          title={<>My <span className="neon-text-cyan">Calendar</span></>}
          action={
            <div className="flex flex-wrap gap-2">
              {/* My Schedule (attendance + lessons) left the sidebar; it lives here now. */}
              <Link
                href="/schedule"
                className="inline-flex min-h-[44px] items-center gap-2 px-3 py-2 rounded-lg border border-white/15 text-gray-200 text-sm hover:bg-white/5 transition-colors"
              >
                <CalendarClock className="h-4 w-4" /> My schedule
              </Link>
              <a
                href="/api/calendar/ics"
                className="inline-flex min-h-[44px] items-center gap-2 px-3 py-2 rounded-lg border border-averna-cyan/40 text-averna-cyan text-sm hover:bg-averna-cyan/10 transition-colors"
              >
                <Download className="h-4 w-4" /> Export (.ics)
              </a>
            </div>
          }
        />

        {moved.unavailable && <p role="alert" className="mb-3 text-sm text-ink">Lesson changes could not be verified. Check with the centre before attending.</p>}
        <Card className="glass border-averna-cyan/30">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <a href={`/calendar?m=${prev}`} aria-label="Previous month" className={`${buttonVariants({ size: "icon", variant: "ghost" })} text-gray-300`}>
                <ChevronLeft className="h-5 w-5" />
              </a>
              <span className="text-white">{MONTHS[month]} {year}</span>
              <a href={`/calendar?m=${next}`} aria-label="Next month" className={`${buttonVariants({ size: "icon", variant: "ghost" })} text-gray-300`}>
                <ChevronRight className="h-5 w-5" />
              </a>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PhoneMonth
              basePath="/calendar"
              year={year}
              month={month}
              todayDay={todayDay}
              selectedDay={selectedDay}
              items={dayItems}
            />
            <div className="hidden sm:grid grid-cols-7 gap-1 text-center text-xs text-gray-400 mb-1">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>
            <div className="hidden sm:grid grid-cols-7 gap-1">
              {cells.map((day, i) => {
                if (day === null) return <div key={i} />;
                const weekday = new Date(year, month, day).getDay();
                const lessons = dayItems[day].filter(item => item.kind === "lesson");
                const isTutoring = tutoringDays.has(weekday);
                const hw = hwByDay[day];
                const isToday = day === todayDay;
                return (
                  <div
                    key={i}
                    className={`min-h-[60px] rounded-lg border p-1 text-left ${
                      isToday ? "border-averna-neon bg-averna-neon/10" : "border-white/10 bg-white/5"
                    }`}
                  >
                    <div className={`text-xs font-medium ${isToday ? "text-averna-neon" : "text-gray-300"}`}>{day}</div>
                    <div className="flex flex-col gap-0.5 mt-0.5">
                      {lessons.map((lesson, i) => <span key={i} title={lesson.label} className="text-[9px] px-1 rounded bg-averna-primary/40 text-averna-neon truncate">
                        {lesson.label === student.group?.name ? "Lesson" : lesson.label}
                      </span>)}
                      {isTutoring && <span className="text-[9px] px-1 rounded bg-averna-pink/30 text-averna-pink truncate">1-on-1</span>}
                      {hw && <span className="text-[9px] px-1 rounded bg-averna-purple/30 text-averna-purple truncate" title={hw.join(", ")}>HW due</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-3 mt-4 text-xs text-gray-400">
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-averna-primary/40" /> Lesson</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-averna-pink/30" /> 1-on-1 tutoring</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-averna-purple/30" /> Homework due</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
