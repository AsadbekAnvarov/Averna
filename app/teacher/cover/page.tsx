import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRightLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { TeacherHeader } from "@/components/teacher/teacher-header";
import { AccountNotice } from "@/components/account-notice";
import { PageHeader } from "@/components/ui/page-header";
import { CoverDesk } from "./cover-desk";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lesson cover" };

export default async function CoverPage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/signin");
  if (session.user.role !== "TEACHER") redirect(session.user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
  const teacher = await db.teacher.findFirst({
    where: { userId: session.user.id, user: { role: "TEACHER" } },
    select: { id: true, groups: { orderBy: { name: "asc" }, select: { id: true, name: true } } },
  });
  if (!teacher) return <AccountNotice title="No teacher profile found" message="Sign in with an active teacher account." />;

  const groupId = (await searchParams).group;
  const current = teacher.groups.find((g) => g.id === groupId) ?? teacher.groups[0];
  const data = current && await db.group.findFirst({
    where: { id: current.id, teacherId: teacher.id },
    select: {
      lessonLogs: {
        where: { teacherId: teacher.id }, orderBy: { date: "desc" }, take: 30,
        select: { id: true, topic: true, date: true },
      },
      homework: {
        where: { teacherId: teacher.id, assigneeId: null }, orderBy: { createdAt: "desc" }, take: 30,
        select: { id: true, title: true, dueDate: true },
      },
    },
  });

  return (
    <div className="min-h-screen premium-gradient">
      <main className="container mx-auto max-w-3xl px-4 py-4 sm:py-6">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "" }} />
        <PageHeader
          back={{ href: "/teacher/dashboard", label: "Back to Dashboard" }}
          icon={ArrowRightLeft} iconClassName="text-averna-cyan"
          title="Lesson cover"
          subtitle="Share the next teaching step with one colleague, without giving access to your group."
        />
        <CoverDesk key={teacher.id + ":" + (current?.id ?? "")}
          groups={teacher.groups}
          groupId={current?.id ?? ""}
          lessons={(data?.lessonLogs ?? []).map((l) => ({ id: l.id, label: formatDate(l.date) + " · " + l.topic }))}
          homework={(data?.homework ?? []).map((h) => ({ id: h.id, label: h.title + " · due " + formatDate(h.dueDate) }))}
        />
        <p className="mt-5 text-xs leading-relaxed text-gray-400">
          Missing a lesson? <Link className="text-averna-cyan underline" href="/teacher/lessons">Open your lesson log</Link>.
          Only the latest 30 of your lessons and 30 whole-group assignments are listed per group.
        </p>
      </main>
    </div>
  );
}
