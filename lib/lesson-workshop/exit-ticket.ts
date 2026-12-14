export interface ExitQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface TicketReport extends ExitQuestion {
  id: string;
  openedAt: string;
  remainingMs: number;
  counts: number[];
}

export interface StudentTicket {
  id: string;
  prompt: string;
  options: string[];
  remainingMs: number;
  answered: boolean;
}

export function validQuestion(q: ExitQuestion) {
  return q.prompt.trim().length >= 3 && q.prompt.length <= 800
    && q.options.length === 3 && q.options.every((item) => item.trim().length && item.length <= 200)
    && new Set(q.options.map((item) => item.trim().toLowerCase())).size === 3
    && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 3;
}

export function ticketSummary(report: TicketReport) {
  const total = report.counts.reduce((sum, count) => sum + count, 0);
  const correct = report.counts[report.correctIndex];
  const distractors = report.counts.map((n, i) => ({ n, i })).filter(({ n, i }) => i !== report.correctIndex && n > 0)
    .sort((a, b) => b.n - a.n);
  const top = distractors[0];
  const missed = top ? distractors.filter(({ n }) => n === top.n).map(({ i }) => "ABC"[i]).join(" and ") : "";
  const next = !total ? "No responses yet. Check that students opened Exit ticket."
    : total < 3 ? "Too few responses for a class trend. Ask the group to explain the evidence."
      : !top ? "All respondents chose the key. Try the same skill with a new example."
        : correct / total < 0.7
          ? `Model the reasoning again. Compare ${missed} with ${"ABC"[report.correctIndex]} before a fresh check.`
          : `Move on after pairs explain the evidence against ${missed}.`;
  return { total, correct, next };
}
