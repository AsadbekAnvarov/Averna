export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { db } from "@/lib/db";
import { getPageStudent } from "@/lib/student-page";
import { AccountNotice } from "@/components/account-notice";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { FirstRunGuide } from "@/components/learning/first-run-guide";
import { ThirtyDaySummary } from "@/components/progress/thirty-day-summary";
import { BandForecastSection } from "@/components/forecast/forecast-sections";
import { PersonalBests } from "@/components/dashboard/personal-bests";
import { TestHistory } from "@/components/dashboard/test-history";
import { AdaptivePractice } from "@/components/dashboard/adaptive-practice";
import { BUDGETED_ACTIONS } from "@/lib/engine/xp-engine";
import { tashkentWeekStart } from "@/lib/utils";
import { ProgressionLevel } from "@/components/progression/progression-home";
import { WeeklyGoal } from "@/components/dashboard/weekly-goal";
import { LearningDnaCard } from "@/components/dashboard/learning-dna-card";

/** Progress → Overview: the band forecast, the last 30 days, level & weekly goal, Learning DNA, personal bests and recent tests. */
export default async function ProgressOverviewPage() {
  const { session, student } = await getPageStudent();
  if (!student) {
    return <AccountNotice title="No student profile found" message="Sign in with a student account to see your progress." />;
  }

  const [testsCount, weeklyCompleted] = await Promise.all([
    db.iELTSTest.count({ where: { studentId: student.id } }),
    // Real study sessions this week, Monday–Sunday in Tashkent (not reward spends or logins).
    db.activityLog
      .count({
        where: {
          studentId: student.id,
          createdAt: { gte: tashkentWeekStart() },
          action: { in: BUDGETED_ACTIONS },
          points: { gt: 0 },
        },
      })
      .catch(() => 0),
  ]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {testsCount === 0 && <FirstRunGuide name={session.user.name} />}

      {testsCount > 0 && (
        <Suspense fallback={<WidgetSkeleton rows={5} />}>
          <BandForecastSection studentId={student.id} targetBand={student.targetBand} />
        </Suspense>
      )}

      <Suspense fallback={<WidgetSkeleton rows={3} />}>
        <ThirtyDaySummary studentId={student.id} />
      </Suspense>

      {/* Level, this week's goal and Learning DNA (moved here from the old dashboard Progress tab). */}
      <div className="av-card-grid grid grid-cols-1 gap-4 lg:gap-5 lg:grid-cols-2">
        <div className="space-y-4 lg:space-y-5">
          <div data-gamified>
            <Suspense fallback={<WidgetSkeleton rows={2} />}>
              <ProgressionLevel studentId={student.id} />
            </Suspense>
          </div>
          <WeeklyGoal completed={weeklyCompleted} />
        </div>
        <Suspense fallback={<WidgetSkeleton rows={3} />}>
          <LearningDnaCard studentId={student.id} />
        </Suspense>
      </div>

      {testsCount > 0 && (
        <>
          <Suspense fallback={<WidgetSkeleton rows={3} />}>
            <PersonalBests studentId={student.id} />
          </Suspense>
          <div className="av-card-grid grid grid-cols-1 gap-4 lg:gap-5 lg:grid-cols-2">
            <Suspense fallback={<WidgetSkeleton rows={4} />}>
              <TestHistory studentId={student.id} />
            </Suspense>
            <Suspense fallback={<WidgetSkeleton rows={4} />}>
              <AdaptivePractice studentId={student.id} />
            </Suspense>
          </div>
        </>
      )}
    </div>
  );
}
