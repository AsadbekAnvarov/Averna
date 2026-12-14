export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BookOpen,
  Users,
  CheckSquare,
  ClipboardCheck,
  CalendarClock,
  Wand2,
  Megaphone,
  MessageSquare,
  CalendarDays,
  GraduationCap,
  NotebookPen,
  PlusCircle,
  Sparkles,
  BarChart3,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AccountNotice } from "@/components/account-notice";
import { TeacherHeader } from "@/components/teacher/teacher-header";
import { StudentRadar } from "@/components/teacher/student-radar";
import { TeachingAssistant } from "@/components/teacher/teaching-assistant";
import { TeachingDNA } from "@/components/teacher/teaching-dna";
import { AchievementStudio } from "@/components/teacher/achievement-studio";
import { LessonBuilder } from "@/components/teacher/lesson-builder";
import { SmartEssayReview } from "@/components/teacher/smart-essay-review";
import { LessonReflectionSection } from "@/components/teacher/lesson-reflection-section";
import { FutureClassSimulatorSection } from "@/components/teacher/future-class-simulator-section";
import { TeacherTwinSection } from "@/components/teacher/teacher-twin-section";
import { TodayPanel } from "@/components/teacher/today-panel";
import { GradingInbox } from "@/components/teacher/grading-inbox";
import { PendingReviewsCard } from "@/components/review/pending-reviews-card";
import { GroupPulse } from "@/components/teacher/group-pulse";
import { TopClassMistakes } from "@/components/teacher/top-class-mistakes";
import { GroupBroadcast } from "@/components/teacher/group-broadcast";
import { TeacherAttentionBar } from "@/components/teacher/attention-bar";
import { NeedsHelpCard } from "@/components/teacher/needs-help-card";
import { PanelTabs } from "@/components/panel-tabs";
import { SectionHeader } from "@/components/ui/section-header";
import { LiveRefresh } from "@/components/ui/live-refresh";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { DashRow } from "@/components/ui/dash-row";
import { CalendarClock as CalendarClockIcon, LayoutGrid, Zap } from "lucide-react";

export default async function TeacherDashboard({ searchParams }: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");

  // Students belong on the student dashboard (one-way, prevents loops)
  if (session.user.role === "STUDENT") redirect("/dashboard");
  // Admins have their own panel
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const { tab } = await searchParams;
  const activeTab = tab === "teaching" || tab === "insights" ? tab : "overview";
  // Counts, not every pupil, assignment and submission. Share the same grading
  // count between the summary, attention bar and inbox.
  const [teacher, pendingGrading] = await Promise.all([
    db.teacher.findUnique({
      where: { userId: session.user.id },
      select: {
        id: true,
        groups: { select: {
          id: true, name: true, level: true, schedule: true,
          _count: { select: { students: true } },
        } },
        _count: { select: { homework: true } },
      },
    }),
    db.homeworkSubmission.count({
      where: { status: "SUBMITTED", homework: { teacher: { userId: session.user.id }, contentKind: null } },
    }),
  ]);

  if (!teacher) {
    return (
      <AccountNotice
        title="No teacher profile found"
        message="This account is signed in, but it doesn't have a teacher profile. If you're an admin, use the admin tools, or sign in with a teacher account."
      />
    );
  }

  const totalStudents = teacher.groups.reduce((sum, group) => sum + group._count.students, 0);
  const totalHomework = teacher._count.homework;

  const firstName = (session.user.name ?? "Teacher").split(" ")[0];

  const groupOptions = teacher.groups.map((g) => ({
    id: g.id,
    name: g.name,
    count: g._count.students,
  }));

  const stats = [
    {
      label: "Total Students",
      href: "/teacher/students",
      value: totalStudents,
      icon: Users,
      accent: "text-averna-cyan",
      ring: "ring-averna-cyan/30",
      glow: "from-averna-cyan/15",
      iconBg: "bg-averna-cyan/15 text-averna-cyan",
    },
    {
      label: "Total Homework",
      href: "/teacher/homework",
      value: totalHomework,
      icon: BookOpen,
      accent: "text-averna-purple",
      ring: "ring-averna-purple/30",
      glow: "from-averna-purple/15",
      iconBg: "bg-averna-purple/15 text-averna-purple",
    },
    {
      label: "Pending Grading",
      href: pendingGrading > 0 ? "/teacher/homework" : "/teacher/reviews",
      value: pendingGrading,
      icon: CheckSquare,
      accent: "text-amber-400",
      ring: "ring-amber-400/30",
      glow: "from-amber-400/15",
      iconBg: "bg-amber-400/15 text-amber-400",
    },
  ];

  const actionGroups = [
    {
      title: "Teaching",
      icon: GraduationCap,
      accent: "text-averna-cyan",
      items: [
        { href: "/teacher/homework/create", label: "Create Homework", desc: "Assign new tasks", icon: PlusCircle, color: "text-averna-purple", bg: "bg-averna-purple/15" },
        { href: "/teacher/homework", label: "Grade Work", desc: "Review & score", icon: CheckSquare, color: "text-amber-400", bg: "bg-amber-400/15" },
        { href: "/teacher/reviews", label: "Review Queue", desc: "Writing & Speaking bands", icon: ClipboardCheck, color: "text-averna-pink", bg: "bg-averna-pink/15" },
        { href: "/teacher/mock", label: "Mock Results", desc: "Bands by group", icon: BarChart3, color: "text-averna-cyan", bg: "bg-averna-cyan/15" },
        { href: "/teacher/gradebook", label: "Gradebook", desc: "Track all grades", icon: NotebookPen, color: "text-averna-purple", bg: "bg-averna-purple/15" },
        { href: "/teacher/lessons", label: "Lesson Log", desc: "Record lessons", icon: BookOpen, color: "text-averna-blue", bg: "bg-averna-blue/15" },
      ],
    },
    {
      title: "Students & Classes",
      icon: Users,
      accent: "text-averna-pink",
      items: [
        { href: "/teacher/students", label: "Students", desc: "Manage learners", icon: GraduationCap, color: "text-averna-cyan", bg: "bg-averna-cyan/15" },
        { href: "/teacher/attendance", label: "Attendance", desc: "Mark today's class", icon: ClipboardCheck, color: "text-emerald-400", bg: "bg-emerald-400/15" },
        { href: "/teacher/tutoring", label: "1-on-1 Tutoring", desc: "Open booking slots", icon: Users, color: "text-averna-pink", bg: "bg-averna-pink/15" },
        { href: "/messages", label: "Messages", desc: "Chat with students", icon: MessageSquare, color: "text-averna-neon", bg: "bg-averna-neon/15" },
      ],
    },
    {
      title: "Content & Preparation",
      icon: Sparkles,
      accent: "text-averna-purple",
      items: [
        { href: "/teacher/generate-tests", label: "Test Generator", desc: "Prepare exam tasks", icon: Wand2, color: "text-averna-purple", bg: "bg-averna-purple/15" },
        { href: "/teacher/listening-audio", label: "Listening Audio", desc: "Prepare recordings", icon: BookOpen, color: "text-averna-cyan", bg: "bg-averna-cyan/15" },
      ],
    },
    {
      title: "Communicate",
      icon: Megaphone,
      accent: "text-averna-purple",
      items: [
        { href: "/teacher/announcements", label: "Announcements", desc: "Post updates", icon: Megaphone, color: "text-orange-400", bg: "bg-orange-400/15" },
        { href: "/teacher/calendar", label: "Calendar", desc: "Plan your schedule", icon: CalendarDays, color: "text-averna-cyan", bg: "bg-averna-cyan/15" },
      ],
    },
  ];

  const tabs = [
    { key: "overview", label: "Overview", icon: "overview", active: "bg-averna-neon/15 text-averna-neon ring-1 ring-averna-neon/40" },
    { key: "teaching", label: "Teaching", icon: "teaching", active: "bg-averna-purple/15 text-averna-purple ring-1 ring-averna-purple/40" },
    { key: "insights", label: "Insights", icon: "insights", active: "bg-averna-cyan/15 text-averna-cyan ring-1 ring-averna-cyan/40" },
  ];

  const statCards = (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Link key={stat.label} href={stat.href} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-averna-neon/60">
            <Card
              className={`glass relative h-full overflow-hidden ring-1 ${stat.ring} border-transparent transition-colors duration-200 hover:border-white/20`}
            >
              <div className={`pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${stat.glow} to-transparent blur-2xl`} />
              <CardContent className="p-4 sm:p-5 relative">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm text-gray-400 font-medium leading-snug">{stat.label}</p>
                    <p className={`text-3xl sm:text-4xl font-bold mt-2 tabular-nums ${stat.accent}`}>{stat.value}</p>
                  </div>
                  <div className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );

  const myGroups = (
    <Card className="glass border-averna-primary/30">
      <CardContent className="pt-4 sm:pt-5">
        {teacher.groups.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">No groups assigned yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {teacher.groups.map((group) => (
              <Link
                key={group.id}
                href={`/teacher/group/${group.id}`}
                className="block p-4 bg-averna-dark/30 rounded-xl border border-white/5 transition-all duration-300 hover:border-averna-cyan/30 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-averna-cyan/15 text-averna-cyan">
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <p className="font-semibold text-white truncate">{group.name}</p>
                  </div>
                  {group.level && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-averna-purple/20 text-averna-purple border border-averna-purple/30 whitespace-nowrap">
                      {group.level}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-averna-cyan flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {group.schedule ?? "Schedule TBA"}
                  </span>
                  <span className="text-gray-400 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {group._count.students}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  const quickActions = (
    <Card className="glass border-averna-primary/30 animate-fade-in">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Zap className="h-5 w-5 text-averna-neon" /> Quick Access
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {actionGroups.map((group) => {
          const GroupIcon = group.icon;
          return (
            <div key={group.title}>
              <p className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${group.accent} mb-3`}>
                <GroupIcon className="h-3.5 w-3.5" /> {group.title}
                <span className="ml-auto text-gray-600 normal-case font-normal">{group.items.length}</span>
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {group.items.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.label}
                      href={action.href}
                      className="group relative flex flex-col items-center text-center gap-2 p-3.5 rounded-2xl bg-averna-dark/30 border border-white/10 hover:border-averna-neon/40 hover:bg-averna-dark/60 transition-colors duration-200"
                    >
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${action.bg} ${action.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 w-full">
                        <p className="font-semibold text-white text-sm truncate">{action.label}</p>
                        <p className="text-[11px] text-gray-400 truncate">{action.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-6xl">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "" }} />

        {/* Welcome banner */}
        <div className="mb-5 animate-fade-in">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-averna-neon/10 border border-averna-neon/20 text-averna-neon text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              Teacher Workspace
            </div>
            <LiveRefresh />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            Welcome back, <span className="text-averna-neon">{firstName}</span>
          </h1>
          <p className="text-gray-400 mt-1">Here&apos;s what&apos;s happening across your classes today.</p>
          <Link href="/teacher/toolkit" className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-study-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon"><ClipboardCheck className="h-4 w-4" aria-hidden /> Teaching tools</Link>
        </div>

        {/* What needs attention today: work counts, then the students who need a hand (idea 10). */}
        <div className="mb-4">
          <Suspense fallback={<div className="h-10" />}>
            <TeacherAttentionBar toGrade={pendingGrading} userId={session.user.id} />
          </Suspense>
        </div>
        <div className="mb-6">
          <Suspense fallback={<WidgetSkeleton rows={3} />}>
            <NeedsHelpCard teacherId={teacher.id} />
          </Suspense>
        </div>

        <PanelTabs
          tabs={tabs}
          storageKey="averna_teacher_tab"
          serverTab={activeTab}
          wrapOnMobile
          content={{
            overview: activeTab === "overview" && (
              <>
                {statCards}
                <div>
                  <SectionHeader icon={CalendarClockIcon} title="Today" subtitle="Your next lesson and what's on" accent="text-averna-cyan" />
                  <Suspense fallback={<WidgetSkeleton rows={2} />}>
                    <TodayPanel teacherId={teacher.id} />
                  </Suspense>
                </div>
                <Suspense fallback={<WidgetSkeleton rows={3} />}>
                  <TeachingAssistant teacherId={teacher.id} />
                </Suspense>
                <div>
                  <SectionHeader icon={CheckSquare} title="Needs Action" subtitle="Grade work and keep your groups in the loop" accent="text-amber-400" />
                  <DashRow className="gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                    <Suspense fallback={<WidgetSkeleton rows={4} />}>
                      <GradingInbox teacherId={teacher.id} total={pendingGrading} />
                    </Suspense>
                    <Suspense fallback={<WidgetSkeleton rows={4} />}>
                      <PendingReviewsCard viewer={{ id: session.user.id, role: session.user.role }} />
                    </Suspense>
                    <div className="lg:col-span-2">
                      <GroupBroadcast groups={groupOptions} />
                    </div>
                  </DashRow>
                </div>
              </>
            ),
            teaching: activeTab === "teaching" && (
              <>
                <div>
                  <SectionHeader icon={Wand2} title="AI Teaching Tools" subtitle="Prep lessons, mark essays and get AI backup — grounded in your class data" accent="text-averna-purple" />
                  <div className="space-y-4 sm:space-y-5">
                    <LessonBuilder />
                    <SmartEssayReview />
                    <DashRow className="gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                      <Suspense fallback={<WidgetSkeleton rows={3} />}>
                        <FutureClassSimulatorSection teacherId={teacher.id} />
                      </Suspense>
                      <Suspense fallback={<WidgetSkeleton rows={3} />}>
                        <TeacherTwinSection teacherId={teacher.id} />
                      </Suspense>
                    </DashRow>
                  </div>
                </div>
                {quickActions}
                <div>
                  <SectionHeader icon={Users} title="My Groups" subtitle="Your classes at a glance" accent="text-averna-cyan" />
                  {myGroups}
                </div>
              </>
            ),
            insights: activeTab === "insights" && (
              <>
                <div>
                  <SectionHeader icon={LayoutGrid} title="Class Insights" subtitle="Attendance, grades and trends" accent="text-averna-purple" />
                  <Suspense fallback={<WidgetSkeleton rows={2} />}>
                    <TopClassMistakes teacherId={teacher.id} groups={groupOptions} />
                  </Suspense>
                  <Suspense fallback={<WidgetSkeleton rows={2} />}>
                    <GroupPulse teacherId={teacher.id} />
                  </Suspense>
                </div>
                <Suspense fallback={<WidgetSkeleton rows={4} />}>
                  <StudentRadar teacherId={teacher.id} />
                </Suspense>
                <DashRow className="gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                  <Suspense fallback={<WidgetSkeleton rows={4} />}>
                    <TeachingDNA teacherId={teacher.id} />
                  </Suspense>
                  <Suspense fallback={<WidgetSkeleton rows={4} />}>
                    <AchievementStudio teacherId={teacher.id} />
                  </Suspense>
                </DashRow>
                <Suspense fallback={<WidgetSkeleton rows={4} />}>
                  <LessonReflectionSection teacherId={teacher.id} />
                </Suspense>
              </>
            ),
          }}
        />
      </div>
    </div>
  );
}
