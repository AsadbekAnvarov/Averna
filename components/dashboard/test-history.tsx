import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { History, PenTool, BookOpen, Headphones, Mic, ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { cn, formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { recentTestFeedback } from "@/lib/progress/recent-test";

const SKILLS: Record<string, { label: string; icon: LucideIcon }> = {
  WRITING: { label: "Writing", icon: PenTool },
  READING: { label: "Reading", icon: BookOpen },
  LISTENING: { label: "Listening", icon: Headphones },
  SPEAKING: { label: "Speaking", icon: Mic },
};

const rowClass = "flex min-h-14 items-start gap-3 rounded-xl border border-white/15 bg-white/[0.03] p-3";

/** Show recent attempts of the current student, with direct links to stored feedback. */
export async function TestHistory({ studentId }: { studentId: string }) {
  const tests = await db.iELTSTest.findMany({
    where: { studentId },
    orderBy: [{ completedAt: "desc" }, { id: "desc" }],
    take: 8,
    select: { id: true, module: true, score: true, completedAt: true, answers: true, aiAnalysis: true, review: { select: { band: true } } },
  });

  return (
    <Card className="glass">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5 text-averna-neon" aria-hidden /> Test History
        </CardTitle>
        <Link href="/learning/mock-exam" className="inline-flex min-h-11 flex-none items-center gap-1 rounded-lg text-sm font-medium text-averna-neon underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon">
          New test <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </CardHeader>
      <CardContent>
        {tests.length === 0 ? (
          <EmptyState
            icon={History}
            title="No tests taken yet"
            description="Your completed tests and bands will be listed here so you can track your progress over time."
            action={{ label: "Take your first test", href: "/learning/mock-exam" }}
            accent="text-averna-neon"
            compact
          />
        ) : (
          <ul className="space-y-2">
            {tests.map((t) => {
              const { label, icon: Icon } = SKILLS[t.module] ?? { label: "Practice", icon: BookOpen };
              const review = recentTestFeedback(t);
              const date = formatDate(t.completedAt);
              const row = (
                <>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-averna-neon/10 text-averna-neon">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <span className="block text-sm font-semibold text-white">{label}</span>
                    {review.title && <span className="block text-sm text-gray-300">{review.title}</span>}
                    <time className="mt-1 block text-xs text-gray-400" dateTime={t.completedAt.toISOString()}>{date}</time>
                    <span className="mt-1 block text-xs text-gray-300">{review.status}</span>
                    {review.href && <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-averna-neon underline underline-offset-2">
                      Open result <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </span>}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block text-xs text-gray-400">Band</span>
                    <span className="text-lg font-bold text-white">{review.band.toFixed(1)}</span>
                  </span>
                </>
              );
              return (
                <li key={t.id}>
                  {review.href ? (
                    <Link href={review.href}
                      aria-label={`Open ${label} result${review.title ? `: ${review.title}` : ""}, ${date}, band ${review.band.toFixed(1)}. ${review.status}`}
                      className={cn(rowClass, "hover:border-averna-neon/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-averna-neon")}>
                      {row}
                    </Link>
                  ) : <div className={rowClass}>{row}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
