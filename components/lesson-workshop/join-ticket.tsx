"use client";
import { useRef, useState } from "react";
import type { StudentTicket } from "@/lib/lesson-workshop/exit-ticket";
import { clock, panel, post, primary, secondary, useLiveQuery, useSecondsLeft } from "./live";

const endpoint = "/api/study/exit-ticket";
function poll(data: { ticket: StudentTicket | null }) {
  if (data?.ticket !== null && (!data?.ticket?.id || data.ticket.options?.length !== 3)) throw new Error();
  return !data.ticket?.answered;
}

export function JoinTicket() {
  const { snapshot, error, refresh } = useLiveQuery(endpoint, poll);
  const ticket = snapshot?.data.ticket;
  const [confirmed, setConfirmed] = useState("");
  return <section className={panel}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-sm font-semibold text-averna-cyan">Your group</h2>
      <button className={secondary} type="button" onClick={refresh}>Refresh</button>
    </div>
    {error && <p role="alert" className="text-amber-200">{error}</p>}
    {!snapshot && !error && <p role="status">Checking for a question…</p>}
    {snapshot && !ticket && <p role="status">{confirmed ? "Answer recorded. No new question is open." : "No question is open yet. This page checks automatically."}</p>}
    {snapshot && ticket && (ticket.answered || confirmed === ticket.id
      ? <p role="status" className="text-averna-neon">Answer recorded. You’re done. Refresh for another question.</p>
      : <Vote key={ticket.id} ticket={ticket} end={snapshot.started + ticket.remainingMs} confirm={setConfirmed} />)}
  </section>;
}

function Vote({ ticket, end, confirm }: { ticket: StudentTicket; end: number; confirm: (id: string) => void }) {
  const seconds = useSecondsLeft(end);
  const [choice, setChoice] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const send = async () => {
    if (busy.current || choice === null || !seconds) return;
    busy.current = true;
    setSending(true);
    setError("");
    const message = await post(endpoint, { id: ticket.id, choice }, "recorded", ticket.id);
    if (message) setError(message);
    else confirm(ticket.id);
    busy.current = false;
    setSending(false);
  };
  return <>
    <p role="timer" className="mb-2 font-mono text-averna-neon">{seconds ? clock(seconds) + " left" : "Time is up"}</p>
    <fieldset disabled={sending || !seconds}>
      <legend className="mb-4 whitespace-pre-line break-words text-xl font-semibold text-white">{ticket.prompt}</legend>
      {ticket.options.map((option, i) => (
        <label key={i} className={"mb-3 flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-4 focus-within:ring-2 focus-within:ring-averna-cyan " +
          (choice === i ? "border-averna-neon bg-averna-neon/10" : "border-white/15")}>
          <input type="radio" name="answer" checked={choice === i} onChange={() => setChoice(i)} />
          <span className="min-w-0 break-words">{"ABC"[i]}. {option}</span>
        </label>
      ))}
    </fieldset>
    {error && <p className="my-3 text-amber-200" role="alert">{error}</p>}
    <p className="mb-3 text-sm text-gray-300">Send once. You can’t change your answer afterwards.</p>
    <button className={primary + " w-full"} type="button" onClick={send} disabled={choice === null || !seconds || sending}>
      {sending ? "Sending…" : "Send answer"}
    </button>
  </>;
}
