import { db } from "@/lib/db";
import { summarizeClassMistakes } from "@/lib/study/class-mistakes";

export async function TopClassMistakes({
  teacherId,
  groups,
}: {
  teacherId: string;
  groups: { id: string; name: string }[];
}) {
  const samples = await Promise.all(groups.slice(0, 12).map(async (group) => {
    try {
      const events = await db.learningEvent.findMany({
        where: {
          student: { groupId: group.id, group: { teacherId } },
          kind: { in: ["test", "review"] },
          errorTags: { isEmpty: false },
          createdAt: { gte: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000) },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 180,
        select: { studentId: true, errorTags: true },
      });
      return { ...group, issues: summarizeClassMistakes(events), unavailable: false };
    } catch {
      return { ...group, issues: [], unavailable: true };
    }
  }));

  if (samples.length === 0) return null;
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5" aria-labelledby="class-mistakes-title">
      <h2 id="class-mistakes-title" className="text-lg font-semibold text-white">Three mistakes to teach next</h2>
      <p className="mt-1 max-w-2xl text-sm text-gray-400">From recent practice in the last 28 days, up to 180 tagged results per group. A pattern only appears when at least three different students made it. Examples are teaching samples, not students’ work.</p>
      <div className="mt-4 grid gap-3">
        {samples.map((group) => (
          <details className="rounded-xl border border-white/10 px-3" key={group.id}>
            <summary className="cursor-pointer py-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon">
              {group.name} · {group.unavailable ? "Data unavailable" : `${group.issues.length} patterns`}
            </summary>
            <div className="pb-3">
              {group.unavailable ? <p className="text-sm text-gray-300">Could not load these patterns. Try refreshing.</p> :
                group.issues.length === 0 ? <p className="text-sm text-gray-300">Not enough shared evidence yet. Individual results are not shown here.</p> :
                <ol className="grid gap-2 sm:grid-cols-3">
                  {group.issues.map((issue) => (
                    <li key={issue.tag} className="rounded-lg bg-white/[0.04] p-3">
                      <h3 className="font-medium text-white">{issue.label}</h3>
                      <p className="text-xs text-study-ink">{issue.studentCount} students</p>
                      <p className="mt-2 text-sm text-gray-300">{issue.example}</p>
                      <p className="mt-2 text-sm text-gray-300"><strong>Try in class:</strong> {issue.routine}</p>
                    </li>
                  ))}
                </ol>}
            </div>
          </details>
        ))}
      </div>
      {groups.length > samples.length && <p className="mt-3 text-xs text-gray-400">Showing {samples.length} of {groups.length} assigned groups.</p>}
    </section>
  );
}
