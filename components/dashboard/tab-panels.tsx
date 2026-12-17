/**
 * Student panels as server components: Today (app/dashboard/page.tsx), My
 * class (app/class/page.tsx) and the Arcade (app/arcade/page.tsx). Each panel
 * reads what it needs in parallel; the student row and the homework list come
 * from React cache (shared with the dashboard layout).
 */
import { Suspense } from "react";
import { Gamepad2 } from "lucide-react";
import { getDashboardHomework, type DashboardStudent } from "@/lib/dashboard/data";
import { SectionHeader } from "@/components/ui/section-header";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { DashRow } from "@/components/ui/dash-row";
// Today
import { TodaySessionHero, TodaySessionSkeleton } from "@/components/session/today-session-hero";
import { PlacementPrompt } from "@/components/placement/placement-prompt";
import { ProgressionHome, ProgressionLevel, ProgressionStreak } from "@/components/progression/progression-home";
import { ProgressionSkeleton } from "@/components/progression/progression-skeleton";
import { UpcomingHomework } from "@/components/dashboard/upcoming-homework";
import { PathToTargetSection } from "@/components/forecast/forecast-sections";
// Class
import { TeacherCard } from "@/components/dashboard/teacher-card";
import { MessagePreview } from "@/components/dashboard/message-preview";
import { StudySquad } from "@/components/dashboard/study-squad";
import { LeaderboardWidget } from "@/components/dashboard/leaderboard-widget";
import { GroupFeed } from "@/components/dashboard/group-feed";
import { CommunityChallenge } from "@/components/dashboard/community-challenge";
// Play
import { StudioShelf } from "@/components/studio/studio-shelf";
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

/**
 * Today: ONE calm hero — today's session behind a single Continue button —
 * with this week's streak and "Path to <target>" (band forecast + exam date,
 * which replaced the Exam Countdown) beside it; then what's due, skills,
 * challenges and badges. (The welcome hero, "My next 15 minutes", Today's
 * Mission, "Averna recommends" and the habit nudge only repeated the session,
 * so they left; /study/next still works on its own.)
 */
export async function HomeTab({ student }: TabPanelProps) {
  const hw = await getDashboardHomework(student.id, student.groupId);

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
          {/* Level and today's XP (gamified: hidden by Focus mode). */}
          <div data-gamified>
            <Suspense fallback={null}>
              <ProgressionLevel studentId={student.id} />
            </Suspense>
          </div>
          <Suspense fallback={<WidgetSkeleton rows={2} />}>
            <PathToTargetSection studentId={student.id} targetBand={student.targetBand} />
          </Suspense>
        </div>
      </DashRow>
      {/* New students: find your level (hidden once a placement test is finished). */}
      <Suspense fallback={null}>
        <PlacementPrompt studentId={student.id} />
      </Suspense>
      <Suspense fallback={<ProgressionSkeleton rows={3} />}>
        <ProgressionHome studentId={student.id} homework={<UpcomingHomework homework={hw.shown} counts={hw.counts} />} />
      </Suspense>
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
          action={{ label: "All games", href: "/studio#games" }}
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
