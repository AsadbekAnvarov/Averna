"use client";
import { useRef, useState } from "react";
import { ticketSummary, type ExitQuestion, type TicketReport } from "@/lib/lesson-workshop/exit-ticket";
import { clock, panel, post, primary, secondary, useLiveQuery, useSecondsLeft } from "./live";

const endpoint = "/api/teacher/lesson-workshop";
function poll(data: { reports: TicketReport[] }) {
  if (!Array.isArray(data?.reports)) throw new Error();
  return (data.reports[0]?.remainingMs ?? 0) > 0;
}

export function TicketDesk({ group, question, enabled }: {
  group: { id: string; name: string; students: number }; question: ExitQuestion | null; enabled: boolean;
}) {
  const { snapshot, error, refresh } = useLiveQuery(enabled ? endpoint + "?group=" + encodeURIComponent(group.id) : null, poll);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const busy = useRef(false);
  const [latest, ...older] = snapshot?.data.reports ?? [];
  const remaining = useSecondsLeft(snapshot && latest?.remainingMs ? snapshot.started + latest.remainingMs : 0);
  const launch = async () => {
    if (!question || busy.current || !enabled || !snapshot || latest?.remainingMs || !group.students) return;
    if (!window.confirm("Open this question for " + group.name + " now? Students have two minutes. No messages will be sent.")) return;
    busy.current = true;
    setSending(true);
    setMessage("");
    try {
      const id = crypto.randomUUID();
      const problem = await post(endpoint, { ...question, groupId: group.id, id, approve: true }, "opened", id);
      setMessage(problem || "Opened for " + group.name + ". Students can join from Exit ticket.");
      refresh();
    } catch { setMessage("Could not start. Reload to check before trying again."); }
    finally { setSending(false); busy.current = false; }
  };
  if (!enabled) return null;
  return <section className={panel + " space-y-4"} aria-labelledby="ticket-desk">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="ticket-desk" className="text-lg font-semibold text-white">Live exit ticket</h2>
      <button className={secondary} type="button" onClick={refresh}>Refresh results</button>
    </div>
    <p className="text-sm text-gray-300">Students open <strong>/study/exit-ticket</strong> in Averna. One response each. No grades, points or messages.</p>
    <div className="flex flex-wrap items-center gap-3">
      <button className={primary} type="button" onClick={launch} disabled={!question || !snapshot || !!latest?.remainingMs || sending || !group.students}>
        {sending ? "Opening…" : "Open for 2 minutes"}
      </button>
      {!group.students ? <span>This group has no students.</span> : !question && <span className="text-sm text-gray-300">Approve your lesson first.</span>}
      {latest?.remainingMs > 0 && <span className="font-mono text-averna-neon" role="timer">{remaining ? clock(remaining) + " left" : "Checking final responses…"}</span>}
    </div>
    {message && <p role="status" className="text-sm text-gray-200">{message}</p>}
    {error && <p role="alert" className="text-amber-200">{error}</p>}
    {!snapshot && !error && <p role="status">Checking for results…</p>}
    {snapshot && !latest && <p className="text-sm text-gray-400">No exit tickets yet for this group.</p>}
    {latest && <Result report={latest} />}
    {older.length > 0 && <details><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Earlier tickets ({older.length})</summary>
      {older.map((row) => <Result key={row.id} report={row} />)}
    </details>}
  </section>;
}

function Result({ report }: { report: TicketReport }) {
  const { total, correct, next } = ticketSummary(report);
  return <article className="mt-3 space-y-3 rounded-xl bg-white/5 p-4">
    <p className="text-xs text-gray-300">{report.remainingMs ? "Live" : "Closed"} · {new Date(report.openedAt).toLocaleString("en-GB", { timeZone: "Asia/Tashkent" })} Tashkent</p>
    <h3 className="break-words font-semibold text-white">{report.prompt}</h3>
    <p className="text-sm text-averna-cyan">{total ? correct + " of " + total + " responses correct" : "No responses"}</p>
    {report.options.map((option, i) => (
      <div key={i}>
        <div className="flex items-start justify-between gap-4 text-sm">
          <span className="min-w-0 break-words">{"ABC"[i]}. {option}{report.correctIndex === i && <strong className="text-averna-neon"> · Key</strong>}</span>
          <span className="font-mono">{report.counts[i]}</span>
        </div>
        <div className="mt-1 h-1.5 rounded bg-white/10" aria-hidden>
          <div className={"h-full rounded " + (report.correctIndex === i ? "bg-averna-neon" : "bg-averna-cyan")}
            style={{ width: (total ? report.counts[i] / total * 100 : 0) + "%" }} />
        </div>
      </div>
    ))}
    <p className="text-sm leading-relaxed text-gray-300">{next}</p>
  </article>;
}
