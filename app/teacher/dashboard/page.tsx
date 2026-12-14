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
import { pendingReviewSummary } from "@/lib/review/queue";
import { GroupPulse } from "@/components/teacher/group-pulse";
import { GroupBroadcast } from "@/components/teacher/group-broadcast";
import { TeacherAttentionBar } from "@/components/teacher/attention-bar";
import { NeedsHelpCard } from "@/components/teacher/needs-help-card";
import { PanelTabs } from "@/components/panel-tabs";
import { SectionHeader } from "@/components/ui/section-header";
import { LiveRefresh } from "@/components/ui/live-refresh";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { DashRow } from "@/components/ui/dash-row";
import { ArrowUpRight, LayoutGrid, Zap } from "lucide-react";
import styles from "./teacher-dashboard.module.css";

export default async function TeacherDashboard() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");

  // Students belong on the student dashboard (one-way, prevents loops)
  if (session.user.role === "STUDENT") redirect("/dashboard");
  // Admins have their own panel
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const teacher = await db.teacher.findUnique({
    where: { userId: session.user.id },
    include: {
      groups: { include: { students: true, homework: true } },
      homework: { include: { submissions: true } },
    },
  });

  if (!teacher) {
    return (
      <AccountNotice
        title="No teacher profile found"
        message="This account is signed in, but it doesn't have a teacher profile. If you're an admin, use the admin tools, or sign in with a teacher account."
      />
    );
  }

  const totalStudents = teacher.groups.reduce((sum, g) => sum + g.students.length, 0);
  const totalHomework = teacher.homework.length;
  // Classic homework only: Writing / Speaking exam homework waits in the review queue (PendingReviewsCard).
  const pendingGrading = teacher.homework.reduce(
    (sum, hw) => (hw.contentKind ? sum : sum + hw.submissions.filter(s => s.status === "SUBMITTED").length),
    0
  );

  const reviews = pendingReviewSummary({ id: session.user.id, role: session.user.role }, 3).catch(() => null);
  const firstName = (session.user.name ?? "Teacher").split(" ")[0];

  const groupOptions = teacher.groups.map((g) => ({
    id: g.id,
    name: g.name,
    count: g.students.length,
  }));

  const stats = [
    {
      label: "Total Students",
      value: totalStudents,
      icon: Users,
    },
    {
      label: "Total Homework",
      value: totalHomework,
      icon: BookOpen,
    },
    {
      label: "Homework to Grade",
      value: pendingGrading,
      icon: CheckSquare,
    },
  ];

  const actionGroups = [
    {
      title: "Teaching",
      icon: GraduationCap,
      items: [
        { href: "/teacher/homework/create", label: "Create Homework", desc: "Assign new tasks", icon: PlusCircle },
        { href: "/teacher/homework", label: "Grade Work", desc: "Review & score", icon: CheckSquare },
        { href: "/teacher/reviews", label: "Review Queue", desc: "Writing & Speaking bands", icon: ClipboardCheck },
        { href: "/teacher/mock", label: "Mock Results", desc: "Bands by group", icon: BarChart3 },
        { href: "/teacher/gradebook", label: "Gradebook", desc: "Track all grades", icon: NotebookPen },
        { href: "/teacher/lessons", label: "Lesson Log", desc: "Record lessons", icon: BookOpen },
      ],
    },
    {
      title: "Students & Classes",
      icon: Users,
      items: [
        { href: "/teacher/students", label: "Students", desc: "Manage learners", icon: GraduationCap },
        { href: "/teacher/attendance", label: "Attendance", desc: "Mark today's class", icon: ClipboardCheck },
        { href: "/teacher/tutoring", label: "1-on-1 Tutoring", desc: "Open booking slots", icon: Users },
        { href: "/messages", label: "Messages", desc: "Chat with students", icon: MessageSquare },
      ],
    },
    {
      title: "Content & Preparation",
      icon: Sparkles,
      items: [
        { href: "/teacher/generate-tests", label: "Test Generator", desc: "Prepare exam tasks", icon: Wand2 },
        { href: "/teacher/listening-audio", label: "Listening Audio", desc: "Prepare recordings", icon: BookOpen },
      ],
    },
    {
      title: "Communicate",
      icon: Megaphone,
      items: [
        { href: "/teacher/announcements", label: "Announcements", desc: "Post updates", icon: Megaphone },
        { href: "/teacher/calendar", label: "Calendar", desc: "Plan your schedule", icon: CalendarDays },
      ],
    },
  ];

  const tabs = [
    { key: "overview", label: "Overview", icon: "overview", active: styles.selectedTab },
    { key: "teaching", label: "Teaching", icon: "teaching", active: styles.selectedTab },
    { key: "insights", label: "Insights", icon: "insights", active: styles.selectedTab },
  ];

  const statCards = (
    <div className="grid grid-cols-3 gap-2 sm:gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label}>
            <CardContent className="p-3 sm:p-5">
              <div className="flex flex-col-reverse items-start gap-2 sm:flex-row sm:justify-between">
                <div className="min-w-0">
                  <p className={`text-xs sm:text-sm font-medium leading-snug ${styles.muted}`}>{stat.label}</p>
                  <p className={`text-2xl sm:text-4xl tabular-nums font-semibold mt-1 ${styles.ink}`}>{stat.value}</p>
                </div>
                <div className={`flex h-8 w-8 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${styles.iconTile}`}>
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  const myGroups = (
    <Card>
      <CardContent className="pt-4 sm:pt-5">
        {teacher.groups.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">No groups assigned yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {teacher.groups.map((group) => (
              <Link
                key={group.id}
                href={`/teacher/group/${group.id}`}
                className={`block min-w-0 p-4 rounded-xl transition-colors ${styles.shortcut}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${styles.iconTile}`}>
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <p className="font-semibold text-white truncate">{group.name}</p>
                  </div>
                  {group.level && (
                    <span className={`text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap ${styles.iconTile}`}>
                      {group.level}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-averna-cyan flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {group.schedule ?? "Schedule TBA"}
                  </span>
                  <span className="text-gray-400 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {group.students.length}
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
    <Card>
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
              <p className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${styles.accent} mb-3`}>
                <GroupIcon className="h-3.5 w-3.5" /> {group.title}
                <span className={`ml-auto normal-case font-normal ${styles.muted}`}>{group.items.length}</span>
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {group.items.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.label}
                      href={action.href}
                      className={`flex min-h-24 flex-col items-start gap-2 rounded-xl p-3 transition-colors ${styles.shortcut}`}
                    >
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${styles.iconTile}`}>
                        <Icon className="h-4 w-4" aria-hidden />
                      </div>
                      <div className="min-w-0 w-full">
                        <p className={`font-semibold text-sm leading-tight ${styles.ink}`}>{action.label}</p>
                        <p className={`mt-0.5 text-xs ${styles.muted}`}>{action.desc}</p>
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
    <div className={styles.workspace} data-teacher-dashboard>
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-6xl">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "" }} />

        <section className={`mb-4 ${styles.hero}`} aria-labelledby="teacher-welcome">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className={styles.kicker}>
              <GraduationCap className="h-4 w-4" aria-hidden />
              Teacher workspace
            </span>
            <LiveRefresh />
          </div>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <h1 id="teacher-welcome" className={`break-words text-2xl font-semibold tracking-tight sm:text-4xl ${styles.ink}`}>
                Welcome back, <span className={styles.accent}>{firstName}</span>
              </h1>
              <p className={`mt-1 text-sm sm:text-base ${styles.muted}`}>Your classes, upcoming lessons and work to review.</p>
            </div>
            <Link href="/teacher/reviews" className={`inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors ${styles.shortcut}`}>
              Review queue <ArrowUpRight className={`h-4 w-4 ${styles.accent}`} aria-hidden />
            </Link>
          </div>
        </section>

        {/* What needs attention today: work counts, then the students who need a hand (idea 10). */}
        <div className="mb-4">
          <Suspense fallback={<div className="h-10" />}>
            <TeacherAttentionBar toGrade={pendingGrading} userId={session.user.id} reviews={reviews} />
          </Suspense>
        </div>
        <div className="mb-6">
          <Suspense fallback={<WidgetSkeleton rows={3} />}>
            <NeedsHelpCard teacherId={teacher.id} />
          </Suspense>
        </div>

        <div className={styles.tabStrip}>
          <PanelTabs
            tabs={tabs}
            storageKey="averna_teacher_tab"
            wrapOnMobile
            content={{
              overview: (
                <>
                  <div>
                    <SectionHeader icon={CalendarClock} title="Today" subtitle="Your next lesson and what's on" accent={styles.accent} />
                    <Suspense fallback={<WidgetSkeleton rows={2} />}>
                      <TodayPanel teacherId={teacher.id} />
                    </Suspense>
                  </div>
                  {statCards}
                  <Suspense fallback={<WidgetSkeleton rows={3} />}>
                    <TeachingAssistant teacherId={teacher.id} />
                  </Suspense>
                  <div>
                    <SectionHeader icon={CheckSquare} title="Needs Action" subtitle="Grade work and keep your groups in the loop" accent={styles.accent} />
                    <DashRow className="gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                      <Suspense fallback={<WidgetSkeleton rows={4} />}>
                        <GradingInbox teacherId={teacher.id} />
                      </Suspense>
                      <Suspense fallback={<WidgetSkeleton rows={4} />}>
                        <PendingReviewsCard summary={reviews} />
                      </Suspense>
                      <div className="lg:col-span-2">
                        <GroupBroadcast groups={groupOptions} />
                      </div>
                    </DashRow>
                  </div>
                </>
              ),
              teaching: (
                <>
                  <div>
                    <SectionHeader icon={Users} title="My Groups" subtitle="Your classes at a glance" accent={styles.accent} />
                    {myGroups}
                  </div>
                  {quickActions}
                  <div>
                    <SectionHeader icon={Wand2} title="AI Teaching Tools" subtitle="Prep lessons, mark essays and get AI backup — grounded in your class data" accent={styles.accent} />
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
                </>
              ),
              insights: (
                <>
                  <div>
                    <SectionHeader icon={LayoutGrid} title="Class Insights" subtitle="Attendance, grades and trends" accent={styles.accent} />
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
    </div>
  );
}
