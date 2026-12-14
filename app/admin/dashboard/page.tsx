export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { classifyRosterAssignment } from "@/lib/admin/roster-assignment";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import {
  Users,
  BookOpen,
  GraduationCap,
  Layers,
  UserPlus,
  ClipboardCheck,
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
import { readRoster, type RosterRequest } from "./roster";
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

  const studentId = formData.get("studentId");
  const rawLevel = formData.get("level");
  const rawGroup = formData.get("groupId");
  const safeId = /^[A-Za-z0-9_-]{1,100}$/;
  if (typeof studentId !== "string" || !safeId.test(studentId) ||
      typeof rawLevel !== "string" || typeof rawGroup !== "string") return;

  const current = await db.student.findUnique({
    where: { id: studentId }, select: { groupId: true, level: true, enrolledAt: true },
  });
  if (!current) return;
  const level = rawLevel.trim() || null;
  const groupId = rawGroup.trim() || null;
  if ((level && !LEVELS.includes(level) && level !== current.level) || (groupId && !safeId.test(groupId))) return;
  const kind = classifyRosterAssignment(current, { groupId, level });
  if (kind === "transfer") redirect(`/admin/change-control?student=${encodeURIComponent(studentId)}`);
  if (kind === "unchanged") return;

  const actor = session.user;
  await db.$transaction(async (tx) => {
    const saved = await tx.student.updateMany({
      where: { id: studentId, groupId: current.groupId, level: current.level, enrolledAt: current.enrolledAt },
      data: { level, groupId, ...(kind === "enroll" && !current.enrolledAt ? { enrolledAt: new Date() } : {}) },
    });
    if (saved.count !== 1) return;
    await tx.auditLog.create({
      data: {
        actorId: actor.id, actorName: actor.name ?? "Admin", role: "ADMIN",
        action: kind === "enroll" ? "Enrolled student" : "Updated student level",
        detail: JSON.stringify({ studentId, before: { level: current.level, groupId: current.groupId }, after: { level, groupId } }),
      },
    });
  });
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

async function loadRosterPage(request: RosterRequest) {
  "use server";
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("Faqat adminlar uchun");
  return readRoster(request);
}

async function AdminRosters() {
  const [pending, all, groups] = await Promise.all([
    readRoster({ pendingOnly: true, page: 1, sort: "name", q: "" }),
    readRoster({ pendingOnly: false, page: 1, sort: "name", q: "" }),
    db.group.findMany({
      select: { id: true, name: true, teacher: { select: { user: { select: { name: true } } } } },
      orderBy: { name: "asc" },
    }),
  ]);
  const rosterGroups = groups.map((g) => ({ id: g.id, name: g.name, teacherName: g.teacher?.user?.name ?? null }));
  return (
    <>
      {[pending, all].map((initial, index) => {
        const pendingOnly = index === 0;
        return (
          <div key={pendingOnly ? "pending" : "all"}>
            <SectionHeader
              icon={pendingOnly ? UserPlus : Users}
              title={`${pendingOnly ? "Yangi oʻquvchilarni qabul qilish" : "Barcha oʻquvchilar"} (${initial.total})`}
              subtitle={pendingOnly ? "Daraja belgilang va guruhga biriktiring" : "Platformadagi barcha oʻquvchilar"}
              accent={pendingOnly ? "text-averna-pink" : "text-averna-cyan"}
            />
            <Card className={pendingOnly ? "glass border-averna-pink/30" : "glass border-averna-cyan/30"}>
              <CardContent className="pt-4 sm:pt-5">
                <StudentRoster
                  initial={initial}
                  pendingOnly={pendingOnly}
                  loadPage={loadRosterPage}
                  groups={rosterGroups}
                  levels={LEVELS}
                  enrollAction={enrollStudent}
                  deleteAction={deleteStudent}
                  freezeAction={toggleFreeze}
                  emptyText={pendingOnly ? "Qabul kutayotgan oʻquvchilar yoʻq." : "Hozircha oʻquvchilar yoʻq."}
                />
              </CardContent>
            </Card>
          </div>
        );
      })}
    </>
  );
}

export default async function AdminDashboard({ searchParams }: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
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

  const { tab } = await searchParams;
  const requested = typeof tab === "string" ? ADMIN_TAB_ALIASES[tab] ?? tab : "";
  const activeTab = ADMIN_DASHBOARD_TABS.find((t) => t.key === requested)?.key ?? "overview";
  const firstName = (session.user.name ?? "Admin").split(" ")[0];

  const tabs = ADMIN_DASHBOARD_TABS;

  const actions = [
    { href: "/admin/analytics", label: "Tahlil", desc: "Platforma tahlili", icon: BarChart3, iconBg: "bg-averna-cyan/15 text-averna-cyan", hover: "hover:border-averna-cyan/40" },
    { href: "/admin/groups", label: "Guruhlar", desc: "Sinflar va jadvallar", icon: Layers, iconBg: "bg-averna-purple/15 text-averna-purple", hover: "hover:border-averna-purple/40" },
    { href: "/admin/teachers", label: "Oʻqituvchilar", desc: "Xodimlar akkauntlari", icon: GraduationCap, iconBg: "bg-averna-blue/15 text-averna-blue", hover: "hover:border-averna-blue/40" },
    { href: "/admin/rewards", label: "Mukofotlar va soʻrovlar", desc: "Almashtirishlarni tasdiqlash", icon: Gift, iconBg: "bg-averna-pink/15 text-averna-pink", hover: "hover:border-averna-pink/40" },
    { href: "/admin/announcements", label: "Eʼlonlar", desc: "Yangiliklarni tarqatish", icon: Megaphone, iconBg: "bg-orange-400/15 text-orange-400", hover: "hover:border-orange-400/40" },
    { href: "/admin/content", label: "Kontent", desc: "Darslar va materiallar", icon: Layers, iconBg: "bg-averna-purple/15 text-averna-purple", hover: "hover:border-averna-purple/40" },
    { href: "/admin/system", label: "Tizim holati", desc: "Holatni kuzatish", icon: Activity, iconBg: "bg-averna-cyan/15 text-averna-cyan", hover: "hover:border-averna-cyan/40" },
    { href: "/admin/logs", label: "Audit jurnali", desc: "Barcha amallarni kuzatish", icon: ScrollText, iconBg: "bg-gray-400/15 text-gray-300", hover: "hover:border-white/30" },
    { href: "/teacher/reviews", label: "Tekshiruv navbati", desc: "Barcha tekshiruvlarni nazorat qilish", icon: ShieldCheck, iconBg: "bg-averna-pink/15 text-averna-pink", hover: "hover:border-averna-pink/40" },
    { href: "/teacher/mock", label: "Mock natijalari", desc: "Guruhlar natijalarini koʻrish", icon: BarChart3, iconBg: "bg-averna-cyan/15 text-averna-cyan", hover: "hover:border-averna-cyan/40" },
    { href: "/admin/listening-audio", label: "Listening audio", desc: "Audio kutubxonasini boshqarish", icon: BookOpen, iconBg: "bg-averna-cyan/15 text-averna-cyan", hover: "hover:border-averna-cyan/40" },
    { href: "/admin/generate-tests", label: "Test generatori", desc: "Original testlar yaratish", icon: Sparkles, iconBg: "bg-averna-neon/15 text-averna-neon", hover: "hover:border-averna-neon/40" },
    { href: "/notifications", label: "Bildirishnomalar", desc: "Tizim xabarlari", icon: Bell, iconBg: "bg-averna-purple/15 text-averna-purple", hover: "hover:border-averna-purple/40" },
    { href: "/messages", label: "Xabarlar", desc: "Oʻquvchilar bilan yozishma", icon: MessageSquare, iconBg: "bg-averna-cyan/15 text-averna-cyan", hover: "hover:border-averna-cyan/40" },
  ];

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-5xl">
        <AdminHeader user={{ name: session.user.name ?? "Admin", email: session.user.email ?? "" }} />

        <Link href="/admin/operations" className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-study-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon">
          <ClipboardCheck className="h-4 w-4" aria-hidden /> Bugungi vazifalar va qabul
        </Link>

        {/* Welcome banner */}
        <div className="mb-3 sm:mb-5 animate-fade-in">
          <div className="flex items-center justify-between gap-3 mb-2 sm:mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-averna-purple/10 border border-averna-purple/20 text-averna-purple text-xs font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin boshqaruv markazi
            </div>
            <LiveRefresh />
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
            Xush kelibsiz, <span className="text-averna-neon">{firstName}</span>
          </h1>
          <p className="text-gray-400 mt-1">Oʻquvchilar, xodimlar va butun platformani shu yerdan boshqaring.</p>
        </div>

        {/* What needs attention */}
        <div className="mb-3 sm:mb-4">
          <Suspense fallback={<div className="h-10" />}>
            <AdminAttentionBar />
          </Suspense>
        </div>

        <PanelTabs
          tabs={tabs}
          storageKey="averna_admin_tab"
          serverTab={activeTab}
          aliases={ADMIN_TAB_ALIASES}
          wrapOnMobile
          content={{
            overview: activeTab === "overview" && (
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
            people: activeTab === "people" && (
              <>
                <details className="space-y-4 scroll-mt-20" id="leads">
                  <summary className="cursor-pointer min-h-11 text-lg font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-cyan">Lidlar va sinov darslari</summary>
                  <p className="text-sm text-gray-400 my-3">Kelishi rejalashtirilganlar. Lidni qabul qilish sayt akkauntini avtomatik yaratmaydi. Akkaunt va guruhga biriktirish alohida tasdiqlanadi.</p>
                  <Suspense fallback={<div className="h-32 rounded-xl bg-white/5 animate-pulse" />}><DashboardLeads/></Suspense>
                </details>
                <div id="enroll" className="scroll-mt-20 space-y-5">
                  <Suspense fallback={<div className="h-64 rounded-2xl bg-white/5 animate-pulse" />}>
                    <AdminRosters />
                  </Suspense>
                </div>
              </>
            ),
            insights: activeTab === "insights" && (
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
                <SectionHeader icon={ShieldCheck} title="Boshqaruv vositalari" subtitle="Butun platformani shu yerdan boshqaring" accent="text-averna-purple" />
                <Card className="glass border-averna-primary/30">
                  <CardContent className="pt-4 sm:pt-5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {actions.map((action) => {
                        const Icon = action.icon;
                        return (
                          <Link
                            key={action.href}
                            href={action.href}
                            className="group flex flex-col items-center text-center gap-2.5 p-4 rounded-2xl bg-averna-dark/30 border border-white/5 transition-all duration-300 hover:bg-averna-dark/60 hover:-translate-y-1 hover:border-averna-neon/40 hover:shadow-[0_14px_40px_-16px_rgba(94, 234, 212,0.35)]"
                          >
                            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${action.iconBg} transition-transform duration-300 group-hover:scale-110`}>
                              <Icon className="h-6 w-6" />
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
