export const dynamic = "force-dynamic";

import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getDashboardHomework, getDashboardStudent } from "@/lib/dashboard/data";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardPreferences } from "@/components/dashboard/dashboard-preferences";
import { StudentAttentionBar } from "@/components/dashboard/student-attention-bar";
import { DaypartAmbiance } from "@/components/dashboard/daypart-ambiance";
import { SeasonalDecor } from "@/components/dashboard/seasonal-decor";
import { LiveRefresh } from "@/components/ui/live-refresh";
import { AccountNotice } from "@/components/account-notice";
import { OnboardingTour } from "@/components/onboarding-tour";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { LevelUpCelebration } from "@/components/dashboard/level-up-celebration";

/** Keep the focus strip out of the critical path for Today's session. */
async function FocusStrip({
  studentId,
  groupId,
  userId,
}: {
  studentId: string;
  groupId: string | null;
  userId: string;
}) {
  // Request-cached with the homework card. Never show zero counts on failure.
  const hw = await getDashboardHomework(studentId, groupId).catch(() => null);
  if (!hw) {
    return (
      <Link href="/homework" className="inline-flex min-h-11 items-center text-sm font-medium text-averna-neon underline">
        Check homework
      </Link>
    );
  }
  return <StudentAttentionBar userId={userId} homeworkDue={hw.counts.upcoming} homeworkOverdue={hw.counts.overdue} />;
}

/** Keep authentication and profile checks ahead of any student-specific UI. */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");

  // Route non-students to their own area (one-way, prevents redirect loops)
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");
  if (session.user.role === "TEACHER") redirect("/teacher/dashboard");

  const student = await getDashboardStudent(session.user.id);

  if (!student) {
    return (
      <AccountNotice
        title="No student profile found"
        message="This account doesn't have a student profile yet. If you just signed up, please sign in again, or contact your teacher."
      />
    );
  }

  return (
    <div className="min-h-screen premium-gradient dashboard-anim">
      <DaypartAmbiance />
      <SeasonalDecor />
      <div className="container relative z-10 mx-auto px-4 py-2 sm:py-4 max-w-7xl pb-8 lg:pb-6">
        <h1 className="sr-only">Student dashboard</h1>
        <DashboardHeader
          user={student.user}
          title="Today"
          tools={
            <>
              <DashboardPreferences />
              <LiveRefresh />
            </>
          }
        />

        {/* Compact focus strip */}
        <div className="mb-3 sm:mb-4">
          <Suspense fallback={<div aria-hidden className="h-9 w-40 rounded-full bg-white/5 motion-safe:animate-pulse" />}>
            <FocusStrip studentId={student.id} groupId={student.groupId} userId={session.user.id} />
          </Suspense>
        </div>

        {student.blacklisted && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200 flex items-start gap-3">
            <span className="text-xl">⚠️</span>
            <div>
              <p className="font-semibold text-red-300">You are on the blacklist</p>
              <p className="text-sm">
                {student.blacklistReason || "Please complete your homework."} Talk to your teacher and catch up to be removed.
              </p>
            </div>
          </div>
        )}

        <main aria-label="Today" className="tab-stagger space-y-4 sm:space-y-5">
          {children}
        </main>
      </div>
      <OnboardingWizard
        key={session.user.id}
        userId={session.user.id}
        hasGoal={!!(student.targetBand?.trim() || student.personalGoal?.trim())}
      />
      <OnboardingTour />
      <LevelUpCelebration points={student.totalPoints} />
    </div>
  );
}
