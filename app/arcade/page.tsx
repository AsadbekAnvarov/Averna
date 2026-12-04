export const dynamic = "force-dynamic";

import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Gamepad2, Gift, Sparkles, Trophy } from "lucide-react";
import { db } from "@/lib/db";
import { getPageStudent } from "@/lib/student-page";
import { AccountNotice } from "@/components/account-notice";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { DashRow } from "@/components/ui/dash-row";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { StudioShelf } from "@/components/studio/studio-shelf";
import { MoodCheckin } from "@/components/dashboard/mood-checkin";
import { DailySpin } from "@/components/dashboard/daily-spin";
import { DailyQuests } from "@/components/dashboard/daily-quests";
import { MysteryBox } from "@/components/dashboard/mystery-box";
import { StudyPet } from "@/components/dashboard/study-pet";
import { StudentOfTheWeek } from "@/components/student-of-the-week";
import { RecordsWall } from "@/components/dashboard/records-wall";

export const metadata = { title: "Arcade & Rewards" };

/**
 * Dedicated home for all gamified motivation & word games: keeps serious IELTS
 * preparation calm while giving students one fun place for quests, spin,
 * word games, Study Buddy and the Rewards Store.
 */
export default async function ArcadePage() {
  const { student } = await getPageStudent();
  if (!student) {
    return <AccountNotice title="No student profile found" message="Sign in with a student account to visit Arcade & Rewards." />;
  }
  const extra = await db.student
    .findUnique({ where: { id: student.id }, select: { streakFreezes: true } })
    .catch(() => null);
  const streakFreezes = extra?.streakFreezes ?? 0;

  return (
    <div className="min-h-screen premium-gradient">
      <main className="container mx-auto max-w-5xl px-4 py-4 pb-10 sm:py-6 space-y-8">
        <PageHeader
          back={{ href: "/dashboard", label: "Back to Today" }}
          icon={Gamepad2}
          iconClassName="text-amber-400"
          title="Arcade & Rewards"
          subtitle="Word games, daily quests, Study Buddy and prizes — separated cleanly from your main study flow."
          action={
            <Link
              href="/rewards"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/12 px-4 text-sm font-semibold text-amber-300 transition-colors hover:bg-amber-400/20 hover:text-white"
            >
              <Gift className="h-4 w-4" aria-hidden />
              Rewards Store
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        />

        <section aria-label="Daily rewards" className="space-y-4">
          <SectionHeader icon={Sparkles} title="Daily boost" subtitle="Check in, spin the wheel and collect quest points" accent="text-averna-neon" />
          <DashRow at="md">
            <MoodCheckin />
            <div data-gamified="">
              <DailySpin />
            </div>
          </DashRow>
          <DashRow at="md" data-gamified="">
            <DailyQuests studentId={student.id} streakFreezes={streakFreezes} />
            <MysteryBox />
          </DashRow>
        </section>

        <section id="games" aria-label="Word games" className="scroll-mt-24" data-gamified="">
          <SectionHeader icon={Gamepad2} title="Word games" subtitle="Seven quick vocabulary challenges to beat your personal best" accent="text-amber-400" />
          <StudioShelf group="games" />
        </section>

        <section aria-label="Companion and milestones" className="space-y-4" data-gamified="">
          <SectionHeader icon={Trophy} title="Companion & personal records" subtitle="Grow your Study Buddy and celebrate milestones" accent="text-averna-neon" />
          <DashRow at="md">
            <StudyPet streak={student.currentStreak} points={student.totalPoints} />
            <Suspense fallback={<WidgetSkeleton rows={2} />}>
              <StudentOfTheWeek />
            </Suspense>
          </DashRow>
          <RecordsWall mysteryCount={student.cosmetics.length} />
        </section>
      </main>
    </div>
  );
}
