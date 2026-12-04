export const dynamic = "force-dynamic";

import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bot, Dna, Mic, PenTool, Sparkles, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { tutoringAvailableFor } from "@/lib/tutoring-availability";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { DashRow, DASH_CARD } from "@/components/ui/dash-row";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { AvernaAiSection } from "@/components/dashboard/averna-ai-section";
import { COACH_TOOLS, type CoachTool } from "@/components/coach/coach-tools";
import { navBadge } from "@/components/layout/portal-navigation";

export const metadata = { title: "AI Coach" };

function CoachCard({ tool, now }: { tool: CoachTool; now: Date }) {
  const Icon = tool.icon;
  const badge = navBadge(tool, now);
  const titleId = `coach-${tool.href.replace(/[^a-z0-9]+/gi, "-")}`;
  return (
    <article aria-labelledby={titleId} className={cn(DASH_CARD, "glass border-white/10 p-4 sm:p-5")}>
      <div className="flex items-start gap-3">
        <span aria-hidden className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", tool.tone)}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="flex flex-wrap items-center gap-2 text-base font-semibold text-white">
            {tool.name}
            {badge && (
              <span className="rounded-full bg-averna-primary/30 px-2 py-0.5 text-[11px] font-medium leading-4 text-white">
                {badge}
              </span>
            )}
          </h3>
          <p className="mt-1 text-sm leading-snug text-gray-300">{tool.useWhen}</p>
        </div>
      </div>
      <div className="mt-auto pt-4">
        <Link
          href={tool.href}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-averna-primary/25 px-4 text-sm font-semibold text-white transition-colors hover:bg-averna-primary/40 sm:w-auto"
        >
          {tool.cta}
          <ArrowRight aria-hidden className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

/**
 * Unified AI Coach hub (/coach):
 * 1. One primary Averna AI tutor right at the top (knows your progress AND
 *    answers IELTS/grammar questions; full-screen Q&A stays on /mentor).
 * 2. Specialized coaches grouped clearly by IELTS skill (Speaking, Writing,
 *    Insights & live people).
 */
export default async function CoachPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "TEACHER") redirect("/teacher/dashboard");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const now = new Date();
  const student = await db.student
    .findUnique({
      where: { userId: session.user.id },
      select: { id: true, user: { select: { name: true } } },
    })
    .catch(() => null);
  const tutoring = student ? await tutoringAvailableFor(student.id) : false;

  const speaking = COACH_TOOLS.filter((t) => t.group === "speaking");
  const writing = COACH_TOOLS.filter((t) => t.group === "writing");
  const insightsAndPeople = COACH_TOOLS.filter(
    (t) => (t.group === "insights" || t.group === "people") && (t.onlyWhenAvailable !== "tutoring" || tutoring)
  );
  const firstName = (student?.user?.name ?? session.user.name ?? "there").split(" ")[0];

  return (
    <div className="min-h-screen premium-gradient">
      <main className="container mx-auto max-w-5xl px-4 py-4 pb-10 sm:py-6 space-y-8">
        <PageHeader
          back={{ href: "/dashboard", label: "Back to Today" }}
          icon={Bot}
          iconClassName="text-averna-neon"
          title="AI Coach"
          subtitle="One personal Averna AI tutor for study plans and IELTS questions, plus focused Speaking and Writing coaches."
        />

        {/* Primary unified AI tutor */}
        {student && (
          <section aria-label="Averna AI tutor">
            <SectionHeader
              icon={Sparkles}
              title="Ask Averna AI"
              subtitle="Personal study advice, grammar help and IELTS strategy in one chat"
              accent="text-averna-neon"
              action={{ label: "Full-screen chat", href: "/mentor" }}
            />
            <Suspense fallback={<WidgetSkeleton rows={3} />}>
              <AvernaAiSection studentId={student.id} firstName={firstName} />
            </Suspense>
          </section>
        )}

        {/* Speaking AI coaches */}
        <section aria-label="Speaking coaches">
          <SectionHeader
            icon={Mic}
            title="Speaking coaches"
            subtitle="Voice practice, band estimation and real-life roleplay"
            accent="text-averna-neon"
            action={{ label: "Speaking hub", href: "/learning/speaking" }}
          />
          <DashRow cols={3} className="md:grid-cols-2 lg:grid-cols-3">
            {speaking.map((t) => (
              <CoachCard key={t.href} tool={t} now={now} />
            ))}
          </DashRow>
        </section>

        {/* Writing AI coaches */}
        <section aria-label="Writing coaches">
          <SectionHeader
            icon={PenTool}
            title="Writing coaches"
            subtitle="Diagnose essays and turn mistakes into Band 8+ sentences"
            accent="text-averna-cyan"
            action={{ label: "Writing hub", href: "/learning/writing" }}
          />
          <DashRow cols={2} at="md">
            {writing.map((t) => (
              <CoachCard key={t.href} tool={t} now={now} />
            ))}
          </DashRow>
        </section>

        {/* Learning insights & live coaching */}
        <section aria-label="Insights and live coaching">
          <SectionHeader
            icon={tutoring ? Users : Dna}
            title="Insights & live coaching"
            subtitle={tutoring ? "Your Learning DNA, classmate lobby and 1-on-1 tutoring" : "Your Learning DNA and daily classmate speaking lobby"}
            accent="text-amber-400"
          />
          <DashRow cols={insightsAndPeople.length >= 3 ? 3 : 2} at="md">
            {insightsAndPeople.map((t) => (
              <CoachCard key={t.href} tool={t} now={now} />
            ))}
          </DashRow>
        </section>
      </main>
    </div>
  );
}
