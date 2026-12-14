import { redirect } from "next/navigation";
import { NotebookPen } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teacherOf } from "@/lib/access";
import { TeacherHeader } from "@/components/teacher/teacher-header";
import { AccountNotice } from "@/components/account-notice";
import { PageHeader } from "@/components/ui/page-header";
import { LessonWorkshop } from "@/components/lesson-workshop/workshop";
import { ticketsEnabled } from "@/lib/lesson-workshop/exit-store";
import { loadPatterns } from "@/lib/lesson-workshop/load-patterns";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lesson workshop · Averna" };

export default async function WorkshopPage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role !== "TEACHER") redirect("/dashboard");
  const teacher = await teacherOf(session.user.id);
  if (!teacher) return <AccountNotice title="Teacher profile needed" message="Use your teacher account to open a workshop." />;
  const groups = await db.group.findMany({
    where: { teacherId: teacher.id, teacher: { user: { role: "TEACHER" } } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { students: true } } },
  });
  const requested = (await searchParams).group;
  const group = requested ? groups.find((g) => g.id === requested) : groups[0];
  if (!group && groups.length) redirect("/teacher/lesson-workshop");
  const patterns = group ? await loadPatterns(teacher.id, group.id).catch(() => null) : [];
  return (
    <main className="premium-gradient min-h-screen pb-24">
      <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "", image: session.user.image }} />
        <PageHeader icon={NotebookPen} back={{ href: "/teacher/dashboard", label: "Teacher dashboard" }}
          title="Lesson workshop" subtitle="Build a short lesson from your group’s recent work. Nothing is assigned automatically." />
        {group ? <>
          <form className="mb-5 flex flex-wrap items-end gap-2" action="/teacher/lesson-workshop" method="get">
            <label className="min-w-0 flex-1 text-sm text-gray-300">Group
              <select name="group" defaultValue={group.id} className="mt-1 block min-h-11 w-full rounded-xl border border-white/15 bg-background px-3 text-white">
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name} · {g._count.students} students</option>)}
              </select>
            </label>
            <button className="min-h-11 rounded-xl border border-white/20 px-4 text-sm font-semibold hover:bg-white/5" type="submit">Open group</button>
          </form>
          <LessonWorkshop key={group.id} group={{ id: group.id, name: group.name, level: null, students: group._count.students }}
            patterns={patterns} enabled={ticketsEnabled()} />
        </> : <p className="av-panel rounded-2xl p-6">No groups are linked to your teacher profile yet.</p>}
      </div>
    </main>
  );
}
