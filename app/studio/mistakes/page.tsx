export const dynamic = "force-dynamic";
import { StudioToolPage } from "@/components/studio/studio-tool-page";
import { MistakeBank } from "@/components/learning/mistake-bank";
import { getPageStudent } from "@/lib/student-page";
import { db } from "@/lib/db";
import { sourceSentence } from "@/lib/mistakes/writing-evidence";
import { answersOf } from "@/lib/review/answers";
export const metadata = { title: "Correction Studio · Practice Studio" };
export default async function MistakesPage(props: { searchParams: Promise<{ from?: string; issue?: string }> }) {
  const searchParams = (await props.searchParams) ?? {};
  const { session, student } = await getPageStudent();
  let seed: { wrong: string; note: string; sourceTestId: string } | undefined;
  if (student && searchParams.from && /^\d+$/.test(searchParams.issue ?? "")) {
    const test = await db.iELTSTest.findFirst({ where: { id: searchParams.from, studentId: student.id, module: "WRITING" }, select: { id: true, aiAnalysis: true, answers: true } });
    const issues = (test?.aiAnalysis as { issues?: { text?: unknown; suggestion?: unknown; type?: unknown }[] } | null)?.issues;
    const issue = Array.isArray(issues) ? issues[Number(searchParams.issue)] : null;
    if (test && issue && issue.type !== "good" && typeof issue.text === "string" && typeof issue.suggestion === "string") {
      const wrong = sourceSentence(answersOf(test.answers).essay, issue.text);
      if (wrong) seed = { wrong, note: issue.suggestion.slice(0, 2000), sourceTestId: test.id };
    }
  }
  return <StudioToolPage slug="mistakes">{searchParams.from && !seed && <p role="status" className="mb-3 text-sm text-ink-muted">That passage is no longer available. You can still add a correction manually.</p>}<MistakeBank key={`${session.user.id}:${seed?.sourceTestId ?? ""}:${searchParams.issue ?? ""}`} userId={session.user.id} seed={seed} /></StudioToolPage>;
}
