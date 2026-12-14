import Link from "next/link";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, type LucideIcon } from "lucide-react";

type Tool = { href: string; title: string; description: string; icon: LucideIcon; unavailable?: string };
type Labels = { title: string; subtitle: string; backLabel: string; openLabel: string; backHref: string };

export function StaffToolkit({ labels, tools }: { labels: Labels; tools: Tool[] }) {
  const { title, subtitle, backLabel, openLabel, backHref } = labels;
  return (
    <main className="min-h-screen premium-gradient">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <Link href={backHref} className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm text-study-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {backLabel}
        </Link>
        <header className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <BriefcaseBusiness className="mb-2 h-6 w-6 text-study-ink" aria-hidden />
          <h1 className="text-2xl font-bold text-white sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-300 sm:text-base">{subtitle}</p>
        </header>
        <ul role="list" className="mt-5 grid gap-3 sm:grid-cols-2">
          {tools.map(({ title: toolTitle, href, description, icon: Icon, unavailable }) => (
            <li key={href} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
              <h2 className="flex items-center gap-2 font-semibold text-white"><Icon className="h-5 w-5 shrink-0 text-study-ink" aria-hidden /> {toolTitle}</h2>
              <p className="mt-2 flex-1 text-sm text-gray-300">{description}</p>
              {unavailable ? (
                <p className="mt-3 text-xs font-medium text-gray-400">{unavailable}</p>
              ) : (
                <Link href={href} aria-label={`${openLabel}: ${toolTitle}`} className="mt-1 inline-flex min-h-11 w-fit items-center gap-2 rounded-md text-sm font-medium text-study-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon">
                  {openLabel} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
