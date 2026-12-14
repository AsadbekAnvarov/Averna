/**
 * The five student dashboard tabs as server components. app/dashboard/page.tsx
 * renders only the one the `?tab=` param selects, so a request fetches just
 * that tab's data. Each panel reads what it needs in parallel; the student row
 * and the homework list come from React cache (shared with the layout).
 */
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Dumbbell, Gamepad2, Newspaper, TrendingUp } from "lucide-react";
import { db } from "@/lib/db";
import { getGlobalRank } from "@/lib/db-helpers";
import { BUDGETED_ACTIONS } from "@/lib/engine/xp-engine";
import { tashkentWeekStart } from "@/lib/utils";
import { getDashboardHomework, type DashboardStudent } from "@/lib/dashboard/data";
import { SectionHeader } from "@/components/ui/section-header";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { DashRow } from "@/components/ui/dash-row";
import { currentTicket, ticketsEnabled } from "@/lib/lesson-workshop/exit-store";
// Today
import { TodaySessionHero, TodaySessionSkeleton } from "@/components/session/today-session-hero";
import { PlacementPrompt } from "@/components/placement/placement-prompt";
import { ProgressionHome, ProgressionLevel, ProgressionStreak } from "@/components/progression/progression-home";
import { ProgressionSkeleton } from "@/components/progression/progression-skeleton";
import { UpcomingHomework } from "@/components/dashboard/upcoming-homework";
import { ErrorPanel } from "@/components/progression/error-panel";
import { BandForecastSection, PathToTargetSection } from "@/components/forecast/forecast-sections";
// Learn
import { AvernaAiSection } from "@/components/dashboard/averna-ai-section";
import { LivingCampusSection } from "@/components/dashboard/living-campus-section";
import { StudioShelf } from "@/components/studio/studio-shelf";
import { DailyArticle } from "@/components/dashboard/daily-article";
import { WordOfTheDay } from "@/components/dashboard/word-of-the-day";
// Progress
import { SkillRadar } from "@/components/dashboard/skill-radar";
import { WeeklyGoal } from "@/components/dashboard/weekly-goal";
import { LearningDnaCard } from "@/components/dashboard/learning-dna-card";
import { AchievementsProgress } from "@/components/dashboard/achievements-progress";
import { StreakHeatmap } from "@/components/dashboard/streak-heatmap";
import { ProgressLinks } from "@/components/progress/progress-links";
// Class
import { TeacherCard } from "@/components/dashboard/teacher-card";
import { MessagePreview } from "@/components/dashboard/message-preview";
import { StudySquad } from "@/components/dashboard/study-squad";
import { LeaderboardWidget } from "@/components/dashboard/leaderboard-widget";
import { GroupFeed } from "@/components/dashboard/group-feed";
import { CommunityChallenge } from "@/components/dashboard/community-challenge";
// Play
import { MoodCheckin } from "@/components/dashboard/mood-checkin";
import { DailySpin } from "@/components/dashboard/daily-spin";
import { DailyQuests } from "@/components/dashboard/daily-quests";
import { MysteryBox } from "@/components/dashboard/mystery-box";
import { StudyPet } from "@/components/dashboard/study-pet";
import { StudentOfTheWeek } from "@/components/student-of-the-week";

export interface TabPanelProps {
  student: DashboardStudent;
  userId: string;
}

/** Stream the full assignment cards separately from the small priority task used by the session. */
async function HomeworkCard({ studentId, groupId }: { studentId: string; groupId: string | null }) {
  const hw = await getDashboardHomework(studentId, groupId).catch(() => null);
  if (!hw) {
    return (
      <ErrorPanel
        title="We couldn't load your homework."
        retryHref="/homework"
        retryLabel="Open homework"
      />
    );
  }
  return <UpcomingHomework homework={hw.shown} counts={hw.counts} />;
}

/**
 * Today: ONE calm hero — today's session behind a single Continue button —
 * with this week's streak and "Path to <target>" (band forecast + exam date,
 * which replaced the Exam Countdown) beside it; then what's due, skills,
 * challenges and badges. (The welcome hero, "My next 15 minutes", Today's
 * Mission, "Averna recommends" and the habit nudge only repeated the session,
 * so they left; /study/next still works on its own.)
 */
export async function HomeTab({ student, userId }: TabPanelProps) {
  return (
    <>
      <DashRow cols={3}>
        <div className="lg:col-span-2">
          <Suspense fallback={<TodaySessionSkeleton />}>
            <TodaySessionHero studentId={student.id} />
          </Suspense>
        </div>
        {/* The stack fills the row's height; its last card grows (and centres its content). */}
        <div className="flex flex-col gap-3 md:gap-6 [&>*]:h-auto [&>:last-child]:flex-1">
          <Suspense fallback={null}>
            <ProgressionStreak studentId={student.id} />
          </Suspense>
          <Suspense fallback={<WidgetSkeleton rows={2} />}>
            <PathToTargetSection studentId={student.id} targetBand={student.targetBand} />
          </Suspense>
        </div>
      </DashRow>
      {student.groupId && ticketsEnabled() && (
        <Suspense fallback={null}><ActiveExitCheckLink userId={userId} /></Suspense>
      )}
      {/* New students: find your level (hidden once a placement test is finished). */}
      <Suspense fallback={null}>
        <PlacementPrompt studentId={student.id} />
      </Suspense>
      <Suspense fallback={<ProgressionSkeleton rows={3} />}>
        <ProgressionHome
          studentId={student.id}
          homework={
            <Suspense fallback={<WidgetSkeleton rows={3} />}>
              <HomeworkCard studentId={student.id} groupId={student.groupId} />
            </Suspense>
          }
        />
      </Suspense>

      {/* Calm shortcuts to the dedicated hubs (replaces the old redundant dashboard tabs) */}
      <nav aria-label="Quick hubs" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          href="/coach"
          className="av-panel group flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/10 p-4 transition-colors hover:border-averna-neon/40"
        >
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-averna-neon/12 text-averna-neon">
            <Bot className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">AI Coach</span>
            <span className="block truncate text-xs text-gray-400">Averna AI, Essay X-Ray & Examiner</span>
          </span>
          <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </Link>

        <Link
          href="/progress"
          className="av-panel group flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/10 p-4 transition-colors hover:border-averna-cyan/40"
        >
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-averna-cyan/12 text-averna-cyan">
            <TrendingUp className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">Full Progress</span>
            <span className="block truncate text-xs text-gray-400">Band forecast, skills & Learning DNA</span>
          </span>
          <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </Link>

        <Link
          href="/arcade"
          data-gamified=""
          className="av-panel group flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/10 p-4 transition-colors hover:border-amber-400/40"
        >
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/12 text-amber-400">
            <Gamepad2 className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">Arcade & Rewards</span>
            <span className="block truncate text-xs text-gray-400">Word games, quests, spin & prizes</span>
          </span>
          <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </Link>
      </nav>
    </>
  );
}

async function ActiveExitCheckLink({ userId }: { userId: string }) {
  const ticket = await currentTicket(userId).catch(() => null);
  if (!ticket || ticket.remainingMs <= 0 || ticket.answered) return null;
  return (
    <Link href="/study/exit-ticket" className="av-panel flex min-h-11 items-center justify-between gap-3 rounded-xl border border-averna-cyan/40 px-4 py-3 text-sm font-semibold text-study-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon">
      Your teacher opened a two-minute exit check <ArrowRight className="h-4 w-4" aria-hidden />
    </Link>
  );
}

/** Learn: AI tutor, the skill map, Practice Studio shelf, daily reading. */
export async function LearnTab({ student }: TabPanelProps) {
  const firstName = (student.user.name ?? "there").split(" ")[0];

  return (
    <>
      <Suspense fallback={<WidgetSkeleton rows={3} />}>
        <AvernaAiSection studentId={student.id} firstName={firstName} />
      </Suspense>
      <Suspense fallback={<WidgetSkeleton rows={4} />}>
        <LivingCampusSection studentId={student.id} />
      </Suspense>
      <section>
        <SectionHeader
          icon={Dumbbell}
          title="Practice Studio"
          subtitle="Quick tools — each opens on its own page"
          accent="text-averna-purple"
          action={{ label: "All tools", href: "/studio" }}
        />
        <StudioShelf group="practice" />
      </section>
      <section>
        <SectionHeader icon={Newspaper} title="Reading & vocabulary" subtitle="Choose a lesson and build your vocabulary" accent="text-averna-cyan" />
        <DashRow at="md">
          <DailyArticle />
          <WordOfTheDay />
        </DashRow>
      </section>
    </>
  );
}

/**
 * Progress: the band forecast hero (it replaced "Practice evidence"), skills &
 * level, DNA & achievements, weekly goal, heatmap.
 */
export async function ProgressTab({ student }: TabPanelProps) {
  const [globalRank, weeklyCompleted] = await Promise.all([
    getGlobalRank(student.totalPoints),
    // Real study sessions this week, Monday–Sunday in Tashkent (not reward spends or logins).
    db.activityLog.count({
      where: {
        studentId: student.id,
        createdAt: { gte: tashkentWeekStart() },
        action: { in: BUDGETED_ACTIONS },
        points: { gt: 0 },
      },
    }),
  ]);

  return (
    <>
      <Suspense fallback={<WidgetSkeleton rows={5} />}>
        <BandForecastSection studentId={student.id} targetBand={student.targetBand} />
      </Suspense>
      <DashRow>
        <Suspense fallback={<WidgetSkeleton rows={3} />}>
          <SkillRadar studentId={student.id} />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton rows={3} />}>
          <ProgressionLevel studentId={student.id} />
        </Suspense>
      </DashRow>
      <DashRow>
        <Suspense fallback={<WidgetSkeleton rows={3} />}>
          <LearningDnaCard studentId={student.id} />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton rows={4} />}>
          <AchievementsProgress studentId={student.id} longestStreak={student.longestStreak} globalRank={globalRank} />
        </Suspense>
      </DashRow>
      <WeeklyGoal completed={weeklyCompleted} />
      <Suspense fallback={<WidgetSkeleton rows={4} />}>
        <StreakHeatmap studentId={student.id} />
      </Suspense>
      <ProgressLinks />
    </>
  );
}

/** Class: teacher & messages, squad goal, rivals & class feed, community. */
export async function ClassTab({ student, userId }: TabPanelProps) {
  return (
    <>
      <DashRow>
        <Suspense fallback={<WidgetSkeleton rows={2} />}>
          <TeacherCard groupId={student.groupId} />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton rows={3} />}>
          <MessagePreview userId={userId} />
        </Suspense>
      </DashRow>
      <Suspense fallback={<WidgetSkeleton rows={4} />}>
        <StudySquad groupId={student.groupId} studentId={student.id} />
      </Suspense>
      <DashRow>
        <Suspense fallback={<WidgetSkeleton rows={4} />}>
          <LeaderboardWidget studentId={student.id} groupId={student.groupId} />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton rows={4} />}>
          <GroupFeed studentId={student.id} groupId={student.groupId} />
        </Suspense>
      </DashRow>
      <Suspense fallback={<WidgetSkeleton rows={4} />}>
        <CommunityChallenge studentId={student.id} />
      </Suspense>
    </>
  );
}

/** Play: mood, daily rewards, word games, study buddy. Hidden in focus mode. */
export async function PlayTab({ student }: TabPanelProps) {
  return (
    <>
      <DashRow at="md">
        <MoodCheckin />
        {/* The wrapper's single card fills the cell (see .dash-row in globals.css). */}
        <div data-gamified>
          <DailySpin />
        </div>
      </DashRow>
      <DashRow at="md" data-gamified>
        <DailyQuests studentId={student.id} streakFreezes={student.streakFreezes} />
        <MysteryBox />
      </DashRow>
      <section data-gamified>
        <SectionHeader
          icon={Gamepad2}
          title="Word games"
          subtitle="Beat your own best — every day"
          accent="text-averna-pink"
          action={{ label: "Practice Studio", href: "/studio#games" }}
        />
        <StudioShelf group="games" />
      </section>
      <DashRow at="md" data-gamified>
        <StudyPet streak={student.currentStreak} points={student.totalPoints} />
        <Suspense fallback={<WidgetSkeleton rows={2} />}>
          <StudentOfTheWeek />
        </Suspense>
      </DashRow>
    </>
  );
}
