export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpen, Plus, CalendarClock } from "lucide-react";
import Link from "next/link";
import { AccountNotice } from "@/components/account-notice";
import { TeacherHeader } from "@/components/teacher/teacher-header";
import { PageHeader } from "@/components/ui/page-header";
import { formatDate } from "@/lib/utils";
import { lessonDate, lessonGroup, lessonHref, schoolToday } from "@/lib/teacher/lesson-context";

async function addLesson(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role !== "TEACHER") return;
  const teacher = await db.teacher.findUnique({
    where: { userId: session.user.id },
    include: { groups: { select: { id: true } } },
  });
  if (!teacher) return;

  const groupId = formData.get("groupId");
  const rawTopic = formData.get("topic");
  const rawNotes = formData.get("notes");
  const topic = typeof rawTopic === "string" ? rawTopic.trim() : "";
  const notes = typeof rawNotes === "string" ? rawNotes.trim() : "";
  const date = lessonDate(formData.get("date"));

  if (typeof groupId !== "string" || !groupId || !topic || !date || date > schoolToday()) return;
  if (!teacher.groups.some((g) => g.id === groupId)) return;

  await db.lessonLog.create({
    data: {
      teacherId: teacher.id,
      groupId,
      topic,
      notes: notes || null,
      date: new Date(date + "T00:00:00.000Z"),
    },
  });
  revalidatePath("/teacher/lessons");
  redirect(lessonHref("lessons", groupId, date, { saved: "1" }));
}

export default async function LessonLogPage(
  props: {
    searchParams: Promise<{ group?: string; date?: string; saved?: string }>;
  }
) {
  const searchParams = (await props.searchParams) ?? {};
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "STUDENT") redirect("/dashboard");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const teacher = await db.teacher.findUnique({
    where: { userId: session.user.id },
    include: { groups: { orderBy: { name: "asc" } } },
  });
  if (!teacher) {
    return <AccountNotice title="No teacher profile found" message="Sign in with a teacher account to log lessons." />;
  }

  const groups = teacher.groups;
  const selected = lessonGroup(groups, searchParams.group);
  const today = schoolToday();
  const date = searchParams.date === undefined ? today : lessonDate(searchParams.date);

  const lessons = selected
    ? await db.lessonLog.findMany({
        where: { groupId: selected.id },
        orderBy: { date: "desc" },
        take: 30,
      })
    : [];


  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-3xl">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "" }} />
        <PageHeader
          back={{ href: "/teacher/dashboard", label: "Back to Dashboard" }}
          icon={BookOpen}
          iconClassName="text-averna-cyan"
          title={<>Lesson <span className="neon-text-cyan">Log</span></>}
          subtitle="Record what your group covered and find previous lesson notes."
        />

        {selected && date && searchParams.saved && (
          <div className="mb-6 p-3 rounded-lg bg-averna-neon/10 border border-averna-neon/30 text-averna-neon">✓ Lesson saved!</div>
        )}

        {groups.length === 0 ? (
          <Card className="glass border-averna-primary/30"><CardContent className="py-8 text-center text-gray-300">No groups yet.</CardContent></Card>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-6">
              {groups.map((g) => (
                <Button key={g.id} asChild size="sm" variant={selected?.id === g.id ? "default" : "outline"}
                  className={selected?.id === g.id ? "neon-button bg-averna-primary" : "border-averna-cyan/40 text-averna-cyan"}>
                  <Link href={lessonHref("lessons", g.id, date ?? today)} aria-current={selected?.id === g.id ? "page" : undefined}>{g.name}</Link>
                </Button>
              ))}
            </div>

            {!selected || !date ? (
              <p role="alert" className="mb-6 rounded-lg border border-white/10 p-4 text-sm text-gray-300">
                This group or date is unavailable. Choose one of your groups to continue.
              </p>
            ) : date > today ? (
              <div className="mb-6 rounded-lg border border-white/10 p-4">
                <h2 className="font-semibold">{selected.name} · {date}</h2>
                <p className="mt-1 text-sm text-gray-300">This lesson is in the future. You can add a log entry on the lesson date.</p>
              </div>
            ) : (
            <Card className="glass border-averna-cyan/30 mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-averna-cyan"><Plus className="h-5 w-5" /> Add Lesson Entry</CardTitle>
                <p className="text-sm text-gray-300">{selected.name} · {date}</p>
              </CardHeader>
              <CardContent>
                <form key={selected.id + ":" + date} action={addLesson} className="space-y-4">
                  <input type="hidden" name="groupId" value={selected?.id} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="topic">Topic *</Label>
                      <Input id="topic" name="topic" placeholder="e.g., Writing Task 2 — opinion essays" className="bg-background/50" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>
                      <Input id="date" name="date" type="date" defaultValue={date} max={today} className="bg-background/50" required />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes / materials (optional)</Label>
                    <textarea id="notes" name="notes" rows={3} placeholder="What you covered, homework set, useful links..."
                      className="w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-averna-cyan" />
                  </div>
                  <Button type="submit" className="w-full neon-button bg-averna-primary hover:bg-averna-light">Save Lesson</Button>
                </form>
              </CardContent>
            </Card>)}

            {selected && <Card className="glass border-averna-purple/30">
              <CardHeader><CardTitle className="text-averna-purple">History — {selected?.name}</CardTitle></CardHeader>
              <CardContent>
                {lessons.length === 0 ? (
                  <p className="text-gray-400 text-sm">No lessons logged yet.</p>
                ) : (
                  <div className="space-y-3">
                    {lessons.map((l) => (
                      <div key={l.id} className="p-3 rounded-lg bg-white/5 border border-white/10">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-white font-medium">{l.topic}</p>
                          <span className="text-xs text-averna-cyan flex items-center gap-1 whitespace-nowrap">
                            <CalendarClock className="h-3 w-3" /> {formatDate(l.date)}
                          </span>
                        </div>
                        {l.notes && <p className="text-sm text-gray-400 mt-1 whitespace-pre-line break-words">{l.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>}
          </>
        )}
      </div>
    </div>
  );
}
