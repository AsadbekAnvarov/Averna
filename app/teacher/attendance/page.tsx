export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ClipboardCheck, CheckCircle2, CalendarDays } from "lucide-react";
import Link from "next/link";
import { AccountNotice } from "@/components/account-notice";
import { TeacherHeader } from "@/components/teacher/teacher-header";
import { QrCheckin } from "@/components/qr-checkin";
import { PageHeader } from "@/components/ui/page-header";
import { attendanceDay, lessonDate, lessonGroup, lessonHref, schoolToday } from "@/lib/teacher/lesson-context";
import { fillUnmarkedPresent, saveAttendance } from "./actions";

const STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;

const STATUS_STYLE: Record<(typeof STATUSES)[number], string> = {
  PRESENT: "has-[:checked]:bg-averna-primary has-[:checked]:text-white has-[:checked]:border-averna-neon",
  ABSENT: "has-[:checked]:bg-red-500/25 has-[:checked]:text-red-200 has-[:checked]:border-red-400/60",
  LATE: "has-[:checked]:bg-amber-500/25 has-[:checked]:text-amber-200 has-[:checked]:border-amber-400/60",
  EXCUSED: "has-[:checked]:bg-averna-cyan/25 has-[:checked]:text-averna-cyan has-[:checked]:border-averna-cyan/60",
};

export default async function TeacherAttendancePage(props: {
  searchParams: Promise<{ group?: string; date?: string; outcome?: string }>;
}) {
  const searchParams = (await props.searchParams) ?? {};
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "STUDENT") redirect("/dashboard");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const teacher = await db.teacher.findUnique({
    where: { userId: session.user.id },
    include: {
      groups: {
        include: {
          students: {
            include: { user: { select: { name: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { name: "asc" },
      },
    },
  });

  if (!teacher) {
    return (
      <AccountNotice
        title="No teacher profile found"
        message="Sign in with a teacher account to take attendance."
      />
    );
  }

  const groups = teacher.groups;
  const selected = lessonGroup(groups, searchParams.group);
  const today = schoolToday();
  const selectedDate = searchParams.date === undefined ? today : lessonDate(searchParams.date);
  const editable = !!selectedDate && selectedDate <= today;

  let dayStatus: Record<string, string> = {};
  let rates: Record<string, { present: number; total: number }> = {};

  if (selected && selectedDate) {
    const [existing, all] = await Promise.all([
      db.attendance.findMany({
        where: { groupId: selected.id, date: attendanceDay(selectedDate) },
        select: { studentId: true, status: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
      db.attendance.findMany({
        where: { groupId: selected.id },
        select: { studentId: true, status: true },
      }),
    ]);
    dayStatus = Object.fromEntries(existing.map((a) => [a.studentId, a.status]));
    for (const a of all) {
      const r = (rates[a.studentId] ??= { present: 0, total: 0 });
      r.total += 1;
      if (a.status === "PRESENT" || a.status === "LATE") r.present += 1;
    }
  }

  const alreadyRecorded = Object.keys(dayStatus).length > 0;

  return (
    <div className="min-h-screen premium-gradient">
      <main className="container mx-auto px-4 py-4 sm:py-6 max-w-4xl">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "" }} title="Attendance" />

        <PageHeader
          back={{ href: "/teacher/dashboard", label: "Back to Dashboard" }}
          icon={ClipboardCheck}
          iconClassName="text-averna-neon"
          title="Attendance Journal"
          subtitle="Record attendance for your group in Fergana time."
        />

        {selected && selectedDate && searchParams.outcome === "saved" && (
          <div role="status" className="mb-5 flex items-center gap-2 p-3 rounded-xl bg-averna-neon/10 border border-averna-neon/30 text-averna-neon text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Attendance saved for {selectedDate}!
          </div>
        )}

        {searchParams.outcome === "changed" && <p role="alert" className="mb-4 text-sm text-amber-300">Attendance changed while this form was open. No edits from this submission were saved. Check the latest marks and try again.</p>}
        {searchParams.outcome === "unchanged" && <p role="status" className="mb-4 text-sm text-gray-300">No marks changed.</p>}

        {groups.length === 0 ? (
          <Card className="glass border-white/10">
            <CardContent className="py-8 text-center text-gray-300">
              You have no groups yet.
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Group selector (valid HTML: Button asChild -> Link) */}
            <div className="flex flex-wrap gap-2 mb-5">
              {groups.map((g) => (
                <Button
                  key={g.id}
                  asChild
                  size="sm"
                  variant={selected?.id === g.id ? "default" : "outline"}
                  className={
                    selected?.id === g.id
                      ? "bg-averna-primary text-white hover:bg-averna-light"
                      : "border-white/15 text-gray-300 hover:text-white"
                  }
                >
                  <Link href={lessonHref("attendance", g.id, selectedDate ?? today)} aria-current={selected?.id === g.id ? "page" : undefined}>{g.name}</Link>
                </Button>
              ))}
            </div>

            {selected && selectedDate === today && (
              <div className="mb-5">
                <QrCheckin groupId={selected.id} groupName={selected.name} />
              </div>
            )}

            {!selected || !selectedDate ? (
              <p role="alert" className="rounded-xl border border-white/10 p-4 text-sm text-gray-300">
                This group or date is unavailable. Choose one of your groups to continue.
              </p>
            ) : <Card className="glass border-white/10">
              <CardHeader>
                <CardTitle className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span>{selected?.name} — Roll Call</span>
                    {alreadyRecorded && (
                      <span className="rounded-full border border-averna-neon/35 bg-averna-neon/10 px-2.5 py-0.5 text-xs font-medium text-averna-neon">
                        Saved
                      </span>
                    )}
                  </span>
                  <span className="text-sm font-normal text-gray-400">
                    {selected?.students.length} students · {selectedDate}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selected && selected.students.length > 0 ? (
                  <>
                    {/* Switching dates loads that day before any marks can be edited. */}
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                      <form method="get" action="/teacher/attendance" className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="group" value={selected.id} />
                        <label htmlFor="att-date" className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-300">
                          <CalendarDays className="h-4 w-4 text-averna-neon" aria-hidden />
                          Date:
                        </label>
                        <input
                          id="att-date"
                          type="date"
                          name="date"
                          defaultValue={selectedDate}
                          className="h-9 rounded-lg border border-white/15 bg-background/60 px-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-averna-neon/50"
                        />
                        <Button type="submit" size="sm" variant="outline" className="h-9 border-white/15 text-xs text-gray-200">
                          Load date
                        </Button>
                      </form>

                      {editable && selected.students.some(s => !dayStatus[s.id]) && (
                        <details className="max-w-sm">
                          <summary className="min-h-9 cursor-pointer py-2 text-sm font-medium text-averna-neon">Fill unmarked as present</summary>
                          <form action={fillUnmarkedPresent} className="mt-2 space-y-2">
                            <input type="hidden" name="groupId" value={selected.id} />
                            <input type="hidden" name="date" value={selectedDate} />
                            <p className="text-xs text-gray-300">{selected.name} · {selectedDate}. Existing marks will not change. Save any edits in roll call before using this action.</p>
                            <Button name="confirm" value="yes" type="submit" size="sm" variant="outline" className="min-h-11">
                              Confirm fill
                            </Button>
                          </form>
                        </details>
                      )}
                    </div>

                    {!editable && <p className="mb-4 text-sm text-gray-300">This lesson is in the future. You can take attendance on the lesson date.</p>}

                    <form key={selected.id + ":" + selectedDate} action={saveAttendance} className="space-y-4">
                      <input type="hidden" name="groupId" value={selected.id} />
                      <input type="hidden" name="date" value={selectedDate} />

                      <div className="space-y-2">
                        {selected.students.map((s, i) => {
                          const rate = rates[s.id];
                          const pct = rate && rate.total > 0 ? Math.round((rate.present / rate.total) * 100) : null;
                          const cur = dayStatus[s.id] ?? "";
                          return (
                            <div
                              key={s.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white/[0.03] border border-white/10"
                            >
                              <div className="sm:w-56 min-w-0">
                                <p className="text-white text-sm font-medium truncate">
                                  {i + 1}. {s.user.name ?? "Student"}
                                </p>
                                {pct !== null && (
                                  <p className={`text-xs ${pct < 70 ? "text-amber-300" : "text-gray-400"}`}>
                                    Attendance: {pct}% ({rate.present}/{rate.total})
                                  </p>
                                )}
                              </div>
                              <input type="hidden" name={`original_${s.id}`} value={cur} />
                              {editable ? <fieldset className="flex gap-1.5 flex-wrap">
                                <legend className="sr-only">Attendance for {s.user.name ?? "Student"}</legend>
                                {STATUSES.map((st) => (
                                  <label
                                    key={st}
                                    className={`cursor-pointer text-xs font-medium px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-gray-300 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white ${STATUS_STYLE[st]}`}
                                  >
                                    <input
                                      type="radio"
                                      name={`status_${s.id}`}
                                      value={st}
                                      defaultChecked={cur === st}
                                      className="sr-only"
                                    />
                                    {st.charAt(0) + st.slice(1).toLowerCase()}
                                  </label>
                                ))}
                              </fieldset> : <span className="text-xs text-gray-400">{cur || "Unmarked"}</span>}
                            </div>
                          );
                        })}
                      </div>

                      {editable && <Button
                        type="submit"
                        className="w-full min-h-11 bg-averna-primary hover:bg-averna-light text-white font-semibold"
                      >
                        <CheckCircle2 className="mr-2 h-4 w-4" /> Save Attendance ({selectedDate})
                      </Button>}
                    </form>
                  </>
                ) : (
                  <p className="text-gray-400 text-sm">No students in this group yet.</p>
                )}
              </CardContent>
            </Card>}
          </>
        )}
      </main>
    </div>
  );
}
