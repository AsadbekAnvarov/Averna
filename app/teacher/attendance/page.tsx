export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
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

const STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;

const STATUS_STYLE: Record<(typeof STATUSES)[number], string> = {
  PRESENT: "has-[:checked]:bg-averna-primary has-[:checked]:text-white has-[:checked]:border-averna-neon",
  ABSENT: "has-[:checked]:bg-red-500/25 has-[:checked]:text-red-200 has-[:checked]:border-red-400/60",
  LATE: "has-[:checked]:bg-amber-500/25 has-[:checked]:text-amber-200 has-[:checked]:border-amber-400/60",
  EXCUSED: "has-[:checked]:bg-averna-cyan/25 has-[:checked]:text-averna-cyan has-[:checked]:border-averna-cyan/60",
};

/** Today's YYYY-MM-DD in Fergana / Tashkent (UTC+5), never drifting on UTC midnight. */
function ferganaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function safeDateStr(raw: string | undefined | null): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : ferganaToday();
}

async function saveAttendance(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  const teacher = await db.teacher.findUnique({ where: { userId: session.user.id } });
  if (!teacher) return;

  const groupId = String(formData.get("groupId") ?? "");
  const dateStr = safeDateStr(String(formData.get("date") ?? ""));

  const group = await db.group.findFirst({
    where: { id: groupId, teacherId: teacher.id },
    include: { students: { select: { id: true } } },
  });
  if (!group) return;

  const dayStart = new Date(`${dateStr}T00:00:00`);
  const dayEnd = new Date(`${dateStr}T23:59:59`);

  const rows = group.students.map((s) => ({
    studentId: s.id,
    groupId,
    teacherId: teacher.id,
    date: dayStart,
    status: String(formData.get(`status_${s.id}`) || "PRESENT"),
  }));

  // Single atomic transaction instead of N sequential inserts
  await db.$transaction([
    db.attendance.deleteMany({
      where: { groupId, date: { gte: dayStart, lte: dayEnd } },
    }),
    ...(rows.length > 0 ? [db.attendance.createMany({ data: rows })] : []),
  ]);

  revalidatePath("/teacher/attendance");
  redirect(`/teacher/attendance?group=${groupId}&date=${dateStr}&saved=1`);
}

async function markAllPresent(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  const teacher = await db.teacher.findUnique({ where: { userId: session.user.id } });
  if (!teacher) return;

  const groupId = String(formData.get("groupId") ?? "");
  const dateStr = safeDateStr(String(formData.get("date") ?? ""));

  const group = await db.group.findFirst({
    where: { id: groupId, teacherId: teacher.id },
    include: { students: { select: { id: true } } },
  });
  if (!group) return;

  const dayStart = new Date(`${dateStr}T00:00:00`);
  const dayEnd = new Date(`${dateStr}T23:59:59`);

  const rows = group.students.map((s) => ({
    studentId: s.id,
    groupId,
    teacherId: teacher.id,
    date: dayStart,
    status: "PRESENT",
  }));

  await db.$transaction([
    db.attendance.deleteMany({ where: { groupId, date: { gte: dayStart, lte: dayEnd } } }),
    ...(rows.length > 0 ? [db.attendance.createMany({ data: rows })] : []),
  ]);

  revalidatePath("/teacher/attendance");
  redirect(`/teacher/attendance?group=${groupId}&date=${dateStr}&saved=1`);
}

export default async function TeacherAttendancePage(props: {
  searchParams: Promise<{ group?: string; date?: string; saved?: string }>;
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
  const selected = groups.find((g) => g.id === searchParams.group) ?? groups[0];
  const selectedDate = safeDateStr(searchParams.date);

  let dayStatus: Record<string, string> = {};
  let rates: Record<string, { present: number; total: number }> = {};

  if (selected) {
    const dayStart = new Date(`${selectedDate}T00:00:00`);
    const dayEnd = new Date(`${selectedDate}T23:59:59`);
    const [existing, all] = await Promise.all([
      db.attendance.findMany({
        where: { groupId: selected.id, date: { gte: dayStart, lte: dayEnd } },
        select: { studentId: true, status: true },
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
          subtitle="Fast atomic roll call for each lesson (Fergana timezone)."
        />

        {searchParams.saved && (
          <div role="status" className="mb-5 flex items-center gap-2 p-3 rounded-xl bg-averna-neon/10 border border-averna-neon/30 text-averna-neon text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Attendance saved for {selectedDate}!
          </div>
        )}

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
                  <Link href={`/teacher/attendance?group=${g.id}&date=${selectedDate}`}>{g.name}</Link>
                </Button>
              ))}
            </div>

            {selected && (
              <div className="mb-5">
                <QrCheckin groupId={selected.id} groupName={selected.name} />
              </div>
            )}

            <Card className="glass border-white/10">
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
                    {/* Quick toolbar: switch date or mark everyone present in 1 click */}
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

                      <form action={markAllPresent}>
                        <input type="hidden" name="groupId" value={selected.id} />
                        <input type="hidden" name="date" value={selectedDate} />
                        <Button type="submit" size="sm" variant="outline" className="h-9 border-averna-neon/40 text-averna-neon hover:bg-averna-neon/10">
                          <CheckCircle2 className="mr-1.5 h-4 w-4" /> Mark all present
                        </Button>
                      </form>
                    </div>

                    <form action={saveAttendance} className="space-y-4">
                      <input type="hidden" name="groupId" value={selected.id} />
                      <input type="hidden" name="date" value={selectedDate} />

                      <div className="space-y-2">
                        {selected.students.map((s, i) => {
                          const rate = rates[s.id];
                          const pct = rate && rate.total > 0 ? Math.round((rate.present / rate.total) * 100) : null;
                          const cur = dayStatus[s.id] ?? "PRESENT";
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
                              <div className="flex gap-1.5 flex-wrap">
                                {STATUSES.map((st) => (
                                  <label
                                    key={st}
                                    className={`cursor-pointer text-xs font-medium px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-gray-300 transition-colors ${STATUS_STYLE[st]}`}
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
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <Button
                        type="submit"
                        className="w-full min-h-11 bg-averna-primary hover:bg-averna-light text-white font-semibold"
                      >
                        <CheckCircle2 className="mr-2 h-4 w-4" /> Save Attendance ({selectedDate})
                      </Button>
                    </form>
                  </>
                ) : (
                  <p className="text-gray-400 text-sm">No students in this group yet.</p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
