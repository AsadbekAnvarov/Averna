import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRightLeft, ChevronDown } from "lucide-react";
import { auth } from "@/lib/auth";
import { TeacherHeader } from "@/components/teacher/teacher-header";
import { PageHeader } from "@/components/ui/page-header";
import { IMPACT_CARD_LIMIT, loadCorrectionImpact } from "@/lib/teacher/correction-impact";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Correction impact" };

type Query = { group?: string; page?: string };
const panel = "rounded-2xl border border-white/10 bg-surface-panel p-4 sm:p-5";

export default async function CorrectionImpactPage({ searchParams }: { searchParams: Promise<Query> }) {
  const session = await auth();
  if (!session?.user?.id) return redirect("/auth/signin");
  if (session.user.role !== "TEACHER") return redirect("/dashboard");
  const q = await searchParams;
  if (q.group !== undefined && (typeof q.group !== "string" || !/^[\w-]{1,100}$/.test(q.group))) return notFound();
  const page = typeof q.page === "string" && /^\d{1,4}$/.test(q.page) ? Number(q.page) : 0;
  const data = await loadCorrectionImpact(session.user.id, q.group, page).catch(() => undefined);
  if (data === null) return notFound();
  const href = (n: number) => "?group=" + encodeURIComponent(data?.group?.id ?? "") + "&page=" + n;
  const students = data?.students ?? [];
  const totals = [
    { label: "Matched on a new sentence", value: students.reduce((n, s) => n + s.matched, 0), tone: "text-averna-neon" },
    { label: "Ready · no match recorded", value: students.reduce((n, s) => n + s.ready, 0), tone: "text-amber-200" },
    { label: "Waiting for 48 hours", value: students.reduce((n, s) => n + s.waiting, 0), tone: "text-averna-cyan" },
  ];
  return (
    <div className="min-h-screen premium-gradient text-white">
      <div className="container mx-auto max-w-6xl px-4 py-5 sm:py-7">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "" }} />
        <main>
          <PageHeader
            title="Correction impact" icon={ArrowRightLeft}
            back={{ href: "/teacher/dashboard", label: "Back to Dashboard" }}
            subtitle="Did a learner apply a saved correction to a different sentence in Correction Studio?"
          />
          {!data ? <p role="alert" className={panel}>Could not load evidence. Please try again later.</p> :
            !data.group ? <p className={panel}>You have no current groups.</p> : (
              <div className="space-y-5">
                <form className="flex flex-wrap items-end gap-3" method="get">
                  <label className="block min-w-0 max-w-full text-sm">Your group
                    <select name="group" defaultValue={data.group.id} className="mt-1 block min-h-11 w-full max-w-full rounded-lg border border-white/20 bg-averna-dark px-3">
                      {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  </label>
                  <button type="submit" className="min-h-11 rounded-xl bg-averna-primary px-4 text-sm font-semibold hover:bg-averna-light">Show group</button>
                </form>
                <section className={panel}>
                  <h2 className="break-words font-semibold">{data.group.name} · Cards on this page</h2>
                  <p className="mt-2 text-sm leading-relaxed text-gray-300">
                    The new sentence unlocks 48 hours after a learner saves a supported correction. A match confirms the expected edit on that exercise only, not mastery or improvement in a later essay. No match may simply mean no attempt yet.
                  </p>
                  {students.length > 0 && (
                    <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                      {totals.map((item) => (
                        <div key={item.label} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 p-3 sm:block">
                          <dt className="text-sm text-gray-300">{item.label}</dt>
                          <dd className={"text-2xl font-semibold tabular-nums sm:mt-1 " + item.tone}>{item.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <p className="mt-3 text-xs leading-relaxed text-gray-400">Latest {IMPACT_CARD_LIMIT} saved cards per student account. Unsupported edits are excluded from totals. Dates in Tashkent time.</p>
                </section>
                {students.length ? (
                  <section className="space-y-3" aria-label="Student evidence">
                    {students.map((s) => (
                      <details key={s.id} className={panel + " group"}>
                        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block break-words font-semibold">{s.name}</span>
                            <span className="mt-1 block text-sm text-gray-300">
                              {s.evidence.length ? s.matched + " matched · " + s.ready + " ready · " + s.waiting + " waiting" : "No eligible new-context exercises"}
                            </span>
                          </span>
                          <ChevronDown className="h-5 w-5 shrink-0 text-averna-cyan group-open:rotate-180" aria-hidden />
                        </summary>
                        {s.ready > 0 && <p className="mt-4 rounded-lg bg-white/5 p-3 text-sm text-gray-200">Next step: ask the learner to open Correction Studio → New context and try one ready item.</p>}
                        <ul className="mt-3 divide-y divide-white/10">
                          {s.evidence.map((e, i) => (
                            <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                              <div><p className="font-medium">{e.category}</p><p className="mt-1 text-xs text-gray-400">Saved {formatDateTime(e.saved)}</p></div>
                              {e.matched ? <p className="text-averna-neon">Matched {formatDateTime(e.matched)}</p> :
                                e.state === "waiting" ? <p className="text-averna-cyan">Opens {formatDateTime(e.due)}</p> :
                                  <p className="text-amber-200">Ready since {formatDateTime(e.due)}</p>}
                            </li>
                          ))}
                        </ul>
                        {s.unsupported > 0 && <p className="mt-2 text-xs text-gray-400">Cards without a new-context exercise: {s.unsupported}</p>}
                        {!s.unsupported && !s.evidence.length && <p className="text-sm text-gray-400">No saved corrections yet.</p>}
                      </details>
                    ))}
                  </section>
                ) : <p className={panel}>{page ? "No more students on this page." : "No student accounts in this group yet."}</p>}
                <nav aria-label="Student pages" className="flex gap-4 text-sm text-averna-cyan">
                  {page > 0 && <Link href={href(page - 1)} className="inline-flex min-h-11 items-center underline">Previous students</Link>}
                  {data.hasNext && <Link href={href(page + 1)} className="inline-flex min-h-11 items-center underline">More students</Link>}
                </nav>
              </div>
            )}
        </main>
      </div>
    </div>
  );
}
