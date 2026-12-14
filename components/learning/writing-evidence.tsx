import Link from "next/link";
import { db } from "@/lib/db";
import { beforeAfter, comparison } from "@/lib/mistakes/writing-evidence";
import type { WritingTask } from "@/lib/review/scoring";

export function WritingReviewComparison({ result }: { result: ReturnType<typeof comparison> }) {
  if (!result || !result.differs) return null;
  return (
    <section className="mt-5 rounded-2xl border border-line-strong bg-surface-raised p-4 sm:p-6" aria-labelledby="writing-review-comparison">
      <h2 id="writing-review-comparison" className="text-lg font-semibold text-ink">Two perspectives on this essay</h2>
      <p className="mt-1 text-sm text-ink-muted">Your teacher’s band is used for this attempt. These notes are shown as written.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {[["AI practice estimate", result.automatic, result.aiNote], ["Teacher review", result.reviewed, result.teacherNote]].map(([label, score, note]) => (
          <div key={label} className="min-w-0 rounded-xl border border-line p-4">
            <h3 className="font-medium text-ink">{label} · {Number(score).toFixed(1)}</h3>
            {note ? <blockquote className="mt-2 max-h-48 overflow-y-auto whitespace-pre-line break-words text-sm leading-relaxed text-ink-soft" tabIndex={0}>{note}</blockquote>
              : <p className="mt-2 text-sm text-ink-muted">No written explanation was recorded.</p>}
          </div>
        ))}
      </div>
      {result.rows.length > 0 && (
        <ul className="mt-4 divide-y divide-white/10 text-sm">
          {result.rows.map((row) => (
            <li className="flex flex-wrap justify-between gap-2 py-2" key={row.key}>
              <span className="text-ink">{row.label}</span>
              <span className="text-ink-soft">{row.initial === row.reviewed
                ? `Same rating · ${row.reviewed.toFixed(1)}`
                : `AI ${row.initial} · Teacher ${row.reviewed.toFixed(1)}`}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Server-only: called solely from an owner-checked Writing result. Read two
 * rows (first and latest) rather than loading a student's entire portfolio. */
export async function WritingBeforeAfter({ studentId, task }: { studentId: string; task: WritingTask }) {
  const load = (order: "asc" | "desc") => db.iELTSTest.findFirst({
    where: {
      studentId,
      module: "WRITING",
      AND: [
        { answers: { path: ["taskType"], equals: task } },
        { answers: { path: ["essay"], string_contains: " " } },
      ],
    },
    select: { id: true, completedAt: true, answers: true, review: { select: { criteria: true } } },
    orderBy: [{ completedAt: order }, { id: order }],
  });
  const pair = await Promise.all([load("asc"), load("desc")]).catch(() => null);
  if (!pair) return null;
  const view = beforeAfter(pair[0], pair[1], task);
  if (!view) return null;
  const bothRated = view.before.criterion !== null && view.after.criterion !== null;
  return (
    <section aria-labelledby="writing-evidence" className="mt-6 rounded-2xl border border-line-strong bg-surface-raised p-4 sm:p-6">
      <p className="text-sm font-medium text-brand-ink">Before &amp; after</p>
      <h2 id="writing-evidence" className="mt-1 text-lg font-semibold text-ink">{view.title}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {[view.before, view.after].map((entry, index) => (
          <article key={entry.id} className="min-w-0 rounded-xl border border-line p-4">
            <h3 className="text-sm font-medium text-ink-muted">{index ? "Most recent" : "First submission"} · <time dateTime={entry.date.toISOString()}>{entry.date.toLocaleDateString("en-GB", { timeZone: "Asia/Tashkent", dateStyle: "medium" })}</time></h3>
            <blockquote className="mt-2 whitespace-pre-line break-words leading-relaxed text-ink">{entry.left}{entry.marker && <mark className="rounded bg-brand-ink/20 px-0.5 text-ink">{entry.marker}</mark>}{entry.right}</blockquote>
            {bothRated && <p className="mt-3 text-sm text-ink-muted">Teacher · {view.criterion}: {entry.criterion!.toFixed(1)}</p>}
            <Link href={`/learning/writing/result/${encodeURIComponent(entry.id)}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-brand-ink underline">{index ? "Open most recent feedback" : "Open first feedback"}</Link>
          </article>
        ))}
      </div>
      <p className="mt-4 text-sm font-medium text-ink">{view.question}</p>
      <p className="mt-1 text-sm text-ink-muted">These are excerpts from your saved answers. Highlights point to wording only. The prompts may differ, and a phrase alone does not prove improvement.</p>
    </section>
  );
}
