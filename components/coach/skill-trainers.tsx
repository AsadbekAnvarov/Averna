import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { trainersFor } from "@/components/coach/coach-tools";

/**
 * "AI trainers for this skill": direct entry points from the Speaking and
 * Writing pages to their specialised trainers on /coach, plus the Averna AI chat.
 */
export function SkillTrainers({ skill, className }: { skill: "speaking" | "writing"; className?: string }) {
  const tools = trainersFor(skill);
  const titleId = `trainers-${skill}`;
  return (
    <section aria-labelledby={titleId} className={className}>
      <h2 id={titleId} className="mb-3 text-lg font-semibold text-white">
        AI trainers for {skill}
      </h2>
      <ul role="list" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="av-panel glow-hover group flex h-full min-h-[44px] items-start gap-3 rounded-2xl p-4">
              <span aria-hidden className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", t.tone)}>
                <t.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                  {t.name}
                  <ArrowRight aria-hidden className="ml-auto h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-gray-400">{t.useWhen}</span>
              </span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/coach#averna-ai" className="av-panel glow-hover group flex h-full min-h-[44px] items-start gap-3 rounded-2xl p-4">
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-averna-neon/15 text-averna-neon">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                Ask Averna AI
                <ArrowRight aria-hidden className="ml-auto h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-gray-400">A quick question about {skill}? Ask the chat.</span>
            </span>
          </Link>
        </li>
      </ul>
    </section>
  );
}
