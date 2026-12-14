import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPageStudent } from "@/lib/student-page";
import { db } from "@/lib/db";
import { getMockResult } from "@/lib/ielts/mock";
import { buildMockRematch } from "@/lib/study/mock-rematch";
import { MockRematchSession } from "@/components/study/mock-rematch-session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mock Rematch", robots: { index: false, follow: false } };

export default async function RematchPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const { student } = await getPageStudent();
  if (!student || !/^[A-Za-z0-9_-]{1,100}$/.test(attemptId)) notFound();
  const result = await getMockResult(student.id, attemptId);
  if (!result || result.status !== "finished" || (result.groupSessionId && !result.groupPublished)) notFound();
  const testIds = Array.from(new Set(result.sections.flatMap((section) => result.results[section]?.testIds ?? []))).slice(0, 12);
  const attempts = testIds.length ? await db.iELTSTest.findMany({
    where: { studentId: student.id, id: { in: testIds } },
    select: { module: true, aiAnalysis: true, review: { select: { criteria: true } } },
  }).catch(() => []) : [];
  const plan = buildMockRematch(attempts);
  return (
    <main className="min-h-screen premium-gradient">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <Link className="inline-flex min-h-11 items-center gap-2 text-sm text-study-ink" href={`/learning/mock-exam/result/${encodeURIComponent(attemptId)}`}><ArrowLeft className="h-4 w-4" aria-hidden /> Mock result</Link>
        <p className="mt-4 text-sm font-medium text-study-ink">Independent practice · about {plan.minutes} minutes</p>
        <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Mock Rematch</h1>
        <p className="mt-2 text-gray-300">{plan.targeted ? "Try new examples matched to recorded question types and lower criteria. Mixed practice fills any gaps." : "This result does not have enough detailed signals. Try these three mixed practice examples instead."}</p>
        <MockRematchSession plan={plan} />
      </div>
    </main>
  );
}
