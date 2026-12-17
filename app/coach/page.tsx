import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Bot, Clapperboard, Mic, PenTool, Users, type LucideIcon } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { tutoringAvailableFor } from "@/lib/tutoring-availability";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { DashRow, DASH_CARD } from "@/components/ui/dash-row";
import { COACH_GROUPS, COACH_TOOLS, type CoachGroup, type CoachTool } from "@/components/coach/coach-tools";
import { AvernaAiSection } from "@/components/dashboard/averna-ai-section";
import { WidgetSkeleton } from "@/components/ui/widget-skeleton";
import { navBadge } from "@/components/layout/portal-navigation";

export const metadata = { title: "Averna AI" };

const GROUP_STYLE: Record<CoachGroup, { icon: LucideIcon; accent: string }> = {
  speaking: { icon: Mic, accent: "text-averna-cyan" },
  writing: { icon: PenTool, accent: "text-averna-purple" },
  conversation: { icon: Clapperboard, accent: "text-amber-400" },
  people: { icon: Users, accent: "text-averna-neon" },
};

function CoachCard({ tool, now }: { tool: CoachTool; now: Date }) {
  const Icon = tool.icon;
  const badge = navBadge(tool, now);
  const titleId = `coach-${tool.href.replace(/[^a-z0-9]+/gi, "-")}`;
  return (
    <article aria-labelledby={titleId} className={cn(DASH_CARD, "glass border-white/10 p-4 sm:p-5")}>
      <div className="flex items-start gap-3">
        <span aria-hidden className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", tool.tone)}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="flex flex-wrap items-center gap-2 text-base font-semibold text-white">
            {tool.name}
            {badge && (
              <span className="rounded-full bg-averna-primary/30 px-2 py-0.5 text-[11px] font-medium leading-4 text-white">{badge}</span>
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
 * Averna AI (/coach): ONE general chat on top — it answers from the student's
 * own data and replaced the separate "AI Mentor" (/mentor redirects here) —
 * then the specialised trainers grouped by skill (Speaking Examiner and Live
 * Speaking Partner, Essay X-Ray, Roleplay) and the people who coach you.
 * Each trainer keeps its own page.
 */
export default async function CoachPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "TEACHER") redirect("/teacher/dashboard");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const now = new Date();
  // Tutoring appears only when a slot can really be booked (or the student holds one).
  const student = await db.student.findUnique({ where: { userId: session.user.id }, select: { id: true } }).catch(() => null);
  const tutoring = student ? await tutoringAvailableFor(student.id) : false;
  const visible = COACH_TOOLS.filter((t) => t.onlyWhenAvailable !== "tutoring" || tutoring);
  const firstName = (session.user.name ?? "there").split(" ")[0];

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto max-w-5xl px-4 py-4 pb-10 sm:py-6">
        <PageHeader
          back={{ href: "/dashboard", label: "Back to Today" }}
          icon={Bot}
          iconClassName="text-averna-neon"
          title={<>Averna <span className="neon-text-cyan">AI</span></>}
          subtitle="One chat for any question, and a trainer for each skill."
        />

        {student && (
          <section id="averna-ai" aria-label="Averna AI chat" className="mb-8 scroll-mt-[calc(var(--app-bar-h,0px)+1rem)]">
            <Suspense fallback={<WidgetSkeleton rows={4} />}>
              <AvernaAiSection studentId={student.id} firstName={firstName} tall />
            </Suspense>
          </section>
        )}

        {COACH_GROUPS.map((g) => {
          const tools = visible.filter((t) => t.group === g.key);
          if (tools.length === 0) return null;
          const style = GROUP_STYLE[g.key];
          const subtitle = g.key === "people" && !tutoring ? "Practise with a classmate" : g.subtitle;
          return (
            <section key={g.key} aria-label={g.title} className="mb-8 last:mb-0">
              <SectionHeader icon={style.icon} title={g.title} subtitle={subtitle} accent={style.accent} />
              <DashRow cols={2} at="md" className={tools.length === 1 ? "md:grid-cols-1" : undefined}>
                {tools.map((t) => (
                  <CoachCard key={t.href} tool={t} now={now} />
                ))}
              </DashRow>
            </section>
          );
        })}
      </div>
    </div>
  );
}
