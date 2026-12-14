export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import styles from "./forest-dashboard.module.css";
import {
  Users,
  BookOpen,
  GraduationCap,
  Layers,
  UserPlus,
  BarChart3,
  Gift,
  Megaphone,
  Activity,
  ScrollText,
  ShieldCheck,
  Trophy,
  ArrowRight,
  Sparkles,
  Bell,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AccountNotice } from "@/components/account-notice";
import { AdminHeader } from "@/components/admin/admin-header";
import { TopPerformers } from "@/components/top-performers";
import { AdminKpis } from "@/components/admin/kpi-cards";
import { OutcomeKpis } from "@/components/admin/outcome-kpis";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { EnrollmentFunnel } from "@/components/admin/enrollment-funnel";
import { TeacherWorkload } from "@/components/admin/teacher-workload";
import { DashboardLeads } from "@/components/admin/dashboard-leads";
import { AdminAttentionBar } from "@/components/admin/attention-bar";
import { AdminQuickActions, AdminToolsDisclosure } from "@/components/admin/dashboard-tools";
import { ADMIN_DASHBOARD_TABS, ADMIN_TAB_ALIASES } from "@/components/admin/dashboard-navigation";
import { StudentRoster } from "@/components/admin/student-roster";
import { LiveRefresh } from "@/components/ui/live-refresh";
import { SectionHeader } from "@/components/ui/section-header";
import { DashRow } from "@/components/ui/dash-row";
import { PanelTabs } from "@/components/panel-tabs";
import { MissionControl } from "@/components/admin/mission-control";
import { PredictionEngine } from "@/components/admin/prediction-engine";
import { FeatureHeatmap } from "@/components/admin/feature-heatmap";
import { TeacherIntelligence } from "@/components/admin/teacher-intelligence";
import { VoiceControl } from "@/components/admin/voice-control";
import { JourneyReplaySection } from "@/components/admin/journey-replay-section";
import { ContentHealth } from "@/components/admin/content-health";
import { PublishImpactSection } from "@/components/admin/publish-impact-section";
import { InnovationRadar } from "@/components/admin/innovation-radar";
import { recordAudit } from "@/lib/audit";
import { deleteStudentCascade } from "@/lib/cascade-delete";

const LEVELS = [
  "Boshlangʻich (A2)",
  "Oʻrta (B1)",
  "Oʻrtadan yuqori (B2)",
  "Yuqori (C1)",
  "IELTS standart (6.0–6.5)",
  "IELTS yuqori (7.5+)",
];

async function enrollStudent(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const studentId = formData.get("studentId") as string;
  const level = (formData.get("level") as string)?.trim();
  const groupId = (formData.get("groupId") as string)?.trim();

  await db.student.update({
    where: { id: studentId },
    data: {
      level: level || null,
      groupId: groupId || null,
      enrolledAt: new Date(),
    },
  });
  await recordAudit(
    { id: session.user.id, name: session.user.name, role: session.user.role },
    "Enrolled student",
    `studentId=${studentId} level=${level || "-"} group=${groupId || "-"}`
  );
  revalidatePath("/admin/dashboard");
}

async function toggleFreeze(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const studentId = formData.get("studentId") as string;
  if (!studentId) return;

  const student = await db.student.findUnique({
    where: { id: studentId },
    select: { blacklisted: true, user: { select: { name: true } } },
  });
  if (!student) return;

  const next = !student.blacklisted;
  await db.student.update({
    where: { id: studentId },
    data: {
      blacklisted: next,
      // Student UI is English — this is shown to the learner on their dashboard.
      blacklistReason: next ? "Your account is frozen. Please contact the learning centre." : null,
    },
  });
  await recordAudit(
    { id: session.user.id, name: session.user.name, role: session.user.role },
    next ? "Froze student" : "Unfroze student",
    `name=${student.user.name ?? "?"}`
  );
  revalidatePath("/admin/dashboard");
}

async function deleteStudent(formData: FormData) {
  "use server";
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/auth/signin");

  const studentId = formData.get("studentId") as string;
  if (!studentId) return;

  const student = await db.student.findUnique({
    where: { id: studentId },
    include: { user: { select: { name: true, email: true } } },
  });

  await deleteStudentCascade(studentId);
  await recordAudit(
    { id: session.user.id, name: session.user.name, role: session.user.role },
    "Deleted student",
    `name=${student?.user.name ?? "?"} email=${student?.user.email ?? "?"}`
  );
  revalidatePath("/admin/dashboard");
}

export default async function AdminDashboard() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "STUDENT") redirect("/dashboard");
  if (session.user.role === "TEACHER") redirect("/teacher/dashboard");

  // Only ADMINs continue
  if (session.user.role !== "ADMIN") {
    return (
      <AccountNotice
        title="Faqat adminlar uchun"
        message="Bu boʻlim faqat administratorlar uchun."
      />
    );
  }

  const [students, groups] = await Promise.all([
    db.student.findMany({
      include: {
        user: { select: { name: true, email: true, username: true } },
        group: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.group.findMany({
      // Use `select` (not `include`) on teacher so we never query teacher
      // scalar columns the dashboard doesn't need (keeps it resilient to
      // schema changes like `ieltsBand`).
      include: { teacher: { select: { user: { select: { name: true } } } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const pending = students.filter((s) => !s.groupId);
  const firstName = (session.user.name ?? "Admin").split(" ")[0];

  const tabs = ADMIN_DASHBOARD_TABS;

  const actions = [
    { href: "/admin/analytics", label: "Tahlil", desc: "Platforma tahlili", icon: BarChart3 },
    { href: "/admin/groups", label: "Guruhlar", desc: "Sinflar va jadvallar", icon: Layers },
    { href: "/admin/teachers", label: "Oʻqituvchilar", desc: "Xodimlar akkauntlari", icon: GraduationCap },
    { href: "/admin/rewards", label: "Mukofotlar va soʻrovlar", desc: "Almashtirishlarni tasdiqlash", icon: Gift },
    { href: "/admin/announcements", label: "Eʼlonlar", desc: "Yangiliklarni tarqatish", icon: Megaphone },
    { href: "/admin/content", label: "Kontent", desc: "Darslar va materiallar", icon: Layers },
    { href: "/admin/system", label: "Tizim holati", desc: "Holatni kuzatish", icon: Activity },
    { href: "/admin/logs", label: "Audit jurnali", desc: "Barcha amallarni kuzatish", icon: ScrollText },
    { href: "/teacher/reviews", label: "Tekshiruv navbati", desc: "Barcha tekshiruvlarni nazorat qilish", icon: ShieldCheck },
    { href: "/teacher/mock", label: "Mock natijalari", desc: "Guruhlar natijalarini koʻrish", icon: BarChart3 },
    { href: "/admin/listening-audio", label: "Listening audio", desc: "Audio kutubxonasini boshqarish", icon: BookOpen },
    { href: "/admin/generate-tests", label: "Test generatori", desc: "Original testlar yaratish", icon: Sparkles },
    { href: "/notifications", label: "Bildirishnomalar", desc: "Tizim xabarlari", icon: Bell },
    { href: "/messages", label: "Xabarlar", desc: "Oʻquvchilar bilan yozishma", icon: MessageSquare },
  ];

  const rosterGroups = groups.map((g) => ({ id: g.id, name: g.name, teacherName: g.teacher?.user?.name ?? null }));
  const toRoster = (s: (typeof students)[number]) => ({
    id: s.id,
    name: s.user.name,
    email: s.user.email,
    username: s.user.username ?? null,
    level: s.level,
    groupId: s.groupId,
    blacklisted: s.blacklisted,
  });
  const pendingRoster = pending.map(toRoster);
  const studentsRoster = students.map(toRoster);

  return (
    <div className={styles.dashboard + " min-h-screen"} data-admin-forest-dashboard>
      <div className="mx-auto max-w-[70rem] px-4 py-4 sm:px-6 sm:py-6">
        <AdminHeader user={{ name: session.user.name ?? "Admin", email: session.user.email ?? "" }} />

        <section className={styles.hero + " mb-4 sm:mb-5"} aria-labelledby="admin-dashboard-title">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:mb-4">
            <div className={styles.eyebrow + " inline-flex items-center gap-2"}>
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
              Admin boshqaruv markazi
            </div>
            <LiveRefresh />
          </div>
          <h1 className={styles.heading + " font-bold"} id="admin-dashboard-title">
            Xush kelibsiz, <span className={styles.accent}>{firstName}</span>
          </h1>
          <p className={styles.muted + " mt-3 max-w-[50ch] text-sm leading-relaxed sm:text-base"}>
            Oʻquvchilar, xodimlar va butun platformani shu yerdan boshqaring.
          </p>
        </section>

        {/* What needs attention */}
        <div className="mb-3 sm:mb-4">
          <Suspense fallback={<div className="h-10" />}>
            <AdminAttentionBar />
          </Suspense>
        </div>

        <PanelTabs
          tabs={tabs}
          storageKey="averna_admin_tab"
          aliases={ADMIN_TAB_ALIASES}
          wrapOnMobile
          content={{
            overview: (
              <>
                <AdminQuickActions />
                <Suspense fallback={<div className="h-64 rounded-2xl bg-white/5 animate-pulse" />}>
                  <MissionControl firstName={firstName} />
                </Suspense>
                <AdminKpis />
                <Suspense fallback={<div className="h-32 rounded-2xl bg-white/5 animate-pulse" />}>
                  <OutcomeKpis />
                </Suspense>
                <DashRow className="gap-3 sm:gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                  <ActivityFeed />
                  <TeacherWorkload />
                </DashRow>
              </>
            ),
            people: (
              <>
                <details className={styles.intake + " space-y-4 scroll-mt-20"} id="leads">
                  <summary className="cursor-pointer min-h-11 text-lg font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-cyan">Lidlar va sinov darslari</summary>
                  <p className="text-sm text-gray-400 my-3">Kelishi rejalashtirilganlar. Lidni qabul qilish sayt akkauntini avtomatik yaratmaydi. Akkaunt va guruhga biriktirish alohida tasdiqlanadi.</p>
                  <Suspense fallback={<div className="h-32 rounded-xl bg-white/5 animate-pulse" />}><DashboardLeads/></Suspense>
                </details>
                <div>
                  <SectionHeader icon={UserPlus} title={`Yangi oʻquvchilarni qabul qilish (${pending.length})`} subtitle="Daraja belgilang va guruhga biriktiring" accent={styles.accent} />
                  <Card id="enroll" className="glass border-averna-pink/30 scroll-mt-6">
                    <CardContent className="pt-4 sm:pt-5">
                      <StudentRoster
                        students={pendingRoster}
                        groups={rosterGroups}
                        levels={LEVELS}
                        enrollAction={enrollStudent}
                        deleteAction={deleteStudent}
                        freezeAction={toggleFreeze}
                        emptyText="🎉 Qabul kutayotgan oʻquvchilar yoʻq."
                      />
                    </CardContent>
                  </Card>
                </div>
                <div>
                  <SectionHeader icon={Users} title={`Barcha oʻquvchilar (${students.length})`} subtitle="Platformadagi barcha oʻquvchilar" accent={styles.accent} />
                  <Card className="glass border-averna-cyan/30">
                    <CardContent className="pt-4 sm:pt-5">
                      <StudentRoster
                        students={studentsRoster}
                        groups={rosterGroups}
                        levels={LEVELS}
                        enrollAction={enrollStudent}
                        deleteAction={deleteStudent}
                        freezeAction={toggleFreeze}
                        emptyText="Hozircha oʻquvchilar yoʻq."
                      />
                    </CardContent>
                  </Card>
                </div>
              </>
            ),
            insights: (
              <>
                <DashRow className="gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                  <Suspense fallback={<div className="h-72 rounded-2xl bg-white/5 animate-pulse" />}>
                    <PredictionEngine />
                  </Suspense>
                  <Suspense fallback={<div className="h-72 rounded-2xl bg-white/5 animate-pulse" />}>
                    <FeatureHeatmap />
                  </Suspense>
                </DashRow>
                <Suspense fallback={<div className="h-40 rounded-2xl bg-white/5 animate-pulse" />}>
                  <TeacherIntelligence />
                </Suspense>
                <Suspense fallback={<div className="h-72 rounded-2xl bg-white/5 animate-pulse" />}>
                  <JourneyReplaySection />
                </Suspense>
                <DashRow className="gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                  <EnrollmentFunnel />
                  <TeacherWorkload />
                </DashRow>
                <Suspense fallback={<div className="h-72 rounded-2xl bg-white/5 animate-pulse" />}>
                  <PublishImpactSection />
                </Suspense>
                <InnovationRadar />
                <div>
                  <SectionHeader icon={Trophy} title="Shon-shuhrat zali" subtitle="Platformadagi eng faol oʻquvchilar" accent="text-amber-400" />
                  <TopPerformers />
                </div>
                <AdminToolsDisclosure>
                <DashRow className="gap-4 lg:gap-5 items-stretch [&>*]:h-full">
                  <VoiceControl />
                  <Suspense fallback={<div className="h-64 rounded-2xl bg-white/5 animate-pulse" />}>
                    <ContentHealth />
                  </Suspense>
                </DashRow>
                <div>
                <SectionHeader icon={ShieldCheck} title="Boshqaruv vositalari" subtitle="Butun platformani shu yerdan boshqaring" accent={styles.accent} />
                <Card className="glass border-averna-primary/30">
                  <CardContent className="pt-4 sm:pt-5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {actions.map((action) => {
                        const Icon = action.icon;
                        return (
                          <Link
                            key={action.href}
                            href={action.href}
                            className={styles.toolAction + " flex flex-col items-start gap-3 rounded-xl p-3 text-left sm:p-4"}
                          >
                            <div className={styles.tileIcon + " h-10 w-10 rounded-lg"}>
                              <Icon className="h-5 w-5" aria-hidden />
                            </div>
                            <div className="min-w-0 w-full">
                              <p className="font-semibold text-white text-sm">{action.label}</p>
                              <p className="text-sm text-gray-400">{action.desc}</p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
                </div>
                </AdminToolsDisclosure>
              </>
            ),
          }}
        />
      </div>
    </div>
  );
}
