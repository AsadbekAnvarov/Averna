"use client";

import { useState } from "react";
import { BookOpenCheck, Headphones, Pause, Play } from "lucide-react";
import { proofFeedback, type DecoderCue, type ProofExercise } from "@/lib/review/practice-rescue";
import { useReviewClip } from "./evidence";

const chip = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold text-gray-200 transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-cyan aria-pressed:border-averna-cyan/70 aria-pressed:bg-averna-cyan/10 aria-pressed:text-averna-cyan";
const picker = "min-h-11 max-w-full rounded-xl border border-white/15 bg-surface-raised px-3 text-sm font-medium text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-cyan";
const stamp = (ms: number) => {
  const millis = String(Math.floor(ms % 1000)).padStart(3, "0").replace(/0+$/, "");
  return Math.floor(ms / 60000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0") + (millis ? "." + millis : "");
};

export function ListeningDecoder({ n, cue }: { n: number; cue: DecoderCue }) {
  const { playing, hear, stop, hasPlayer } = useReviewClip();
  const { clip, transcript, speaker, correction } = cue;
  const [expanded, setExpanded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const active = playing === n;
  return (
    <div className="mt-2 min-w-0 rounded-xl border border-averna-purple/25 bg-averna-purple/[0.05] print:hidden">
      <button
        type="button"
        className="flex min-h-11 w-full flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-left font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-purple"
        onClick={() => { if (expanded && active) stop(); setExpanded(!expanded); }}
        aria-expanded={expanded}
      >
        <Headphones aria-hidden className="h-4 w-4 shrink-0 text-averna-purple" />
        Listening Decoder<span className="sr-only"> for question {n}</span>
        <span className="ml-auto text-xs font-medium tabular-nums text-gray-300">
          {clip ? stamp(clip.startMs) + " – " + stamp(clip.endMs) : "Text review"}
        </span>
      </button>
      {expanded && (
        <div className="space-y-3 break-words px-3 pb-3 text-sm text-gray-200">
          {clip && hasPlayer ? (
            <>
              <p>{clip.source === "line" ? "Replay the matching line." : "Replay the recorded answer window."} {correction ? "Listen for the change of plan." : "Listen for the detail that decides the answer."}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={chip} onClick={() => hear(n, clip.startMs / 1000, clip.endMs / 1000, 1)}>
                  <Play aria-hidden className="h-4 w-4" /> Replay
                </button>
                <button type="button" className={chip} onClick={() => hear(n, clip.startMs / 1000, clip.endMs / 1000, 0.75)}>
                  Replay at 0.75×
                </button>
                {active && <button type="button" onClick={stop} className={chip}><Pause aria-hidden className="h-4 w-4" /> Stop</button>}
              </div>
            </>
          ) : <p>No verified audio timing is available for this answer. Use the text review instead.</p>}
          {transcript ? (
            <>
              <button type="button" aria-expanded={revealed} onClick={() => setRevealed(!revealed)} className="min-h-11 text-left font-semibold text-averna-cyan underline underline-offset-4">
                {revealed ? "Hide the line" : "Reveal the line"}
              </button>
              {revealed && <>
                <blockquote className="border-l-2 border-averna-purple/60 pl-3 leading-relaxed">{speaker && <strong>{speaker}: </strong>}{transcript}</blockquote>
                {correction && <p><strong>{correction.first}</strong> came first. Listen for “{correction.signal}” before the final choice: <strong className="text-averna-neon">{correction.final}</strong>.</p>}
              </>}
            </>
          ) : <p>No specific line has been linked. Compare your answer with the key and the available transcript.</p>}
          <p className="text-xs text-gray-400">Practice only. Your result is unchanged.</p>
        </div>
      )}
    </div>
  );
}

export function ReadingProof({ exercise }: { exercise: ProofExercise }) {
  const { paragraphs, questions } = exercise;
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [paragraph, setParagraph] = useState(0);
  const [attempts, setAttempts] = useState<Record<number, { verdict?: string; choice?: string; checked?: boolean }>>({});
  const q = questions[index];
  const { verdict, choice, checked } = attempts[q.n] ?? {};
  const selected = choice && paragraphs.flatMap((p) => p.lines).find((line) => line.id === choice);
  const feedback = checked && verdict && choice ? proofFeedback(q, verdict, choice) : null;
  const update = (change: { verdict?: string; choice?: string; checked?: boolean }) =>
    setAttempts((prev) => ({ ...prev, [q.n]: { ...prev[q.n], checked: false, ...change } }));
  const chooseQuestion = (i: number) => { setIndex(i); setParagraph(0); };
  return (
    <section className="mt-4 min-w-0 rounded-2xl border border-averna-cyan/20 bg-averna-cyan/[0.04] print:hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-12 w-full flex-wrap items-center gap-2 rounded-2xl px-4 py-3 text-left font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-cyan">
        <BookOpenCheck className="h-5 w-5 text-averna-cyan" aria-hidden /> Reading Proof
        <span className="ml-auto text-sm font-medium text-averna-cyan">{open ? "Close practice" : "Find the evidence"}</span>
      </button>
      {open && (
        <div className="space-y-4 px-4 pb-4 text-sm text-gray-200">
          <p>Choose an answer, then pick a sentence that supports it. This practice stays on this page and never changes your score.</p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2">Question
              <select className={picker} value={index} onChange={(e) => chooseQuestion(Number(e.target.value))}>
                {questions.map((item, i) => <option key={item.n} value={i}>{item.n}{attempts[item.n]?.checked ? " · checked" : ""}</option>)}
              </select>
            </label>
            <span className="text-xs tabular-nums text-gray-400">{Object.values(attempts).filter((a) => a.checked).length} / {questions.length} checked</span>
          </div>
          <p className="text-base font-semibold leading-relaxed text-white">{q.statement}</p>
          <div role="group" aria-label="Your practice answer" className="flex flex-wrap gap-2">
            {(q.kind === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : ["YES", "NO", "NOT GIVEN"]).map((option) =>
              <button key={option} type="button" className={chip} aria-pressed={verdict === option} onClick={() => update({ verdict: option })}>{option}</button>)}
          </div>
          <label className="flex flex-wrap items-center gap-2">Paragraph
            <select className={picker} value={paragraph} onChange={(e) => setParagraph(Number(e.target.value))}>
              {paragraphs.map((p, i) => <option key={i} value={i}>{p.label}</option>)}
            </select>
          </label>
          <div key={paragraph + ":" + q.n} role="group" aria-label="Select supporting sentence" className="max-h-64 space-y-1.5 overflow-y-auto overscroll-contain rounded-xl p-1">
            {paragraphs[paragraph].lines.map((line) => (
              <button type="button" key={line.id} aria-pressed={choice === line.id} className={chip + " w-full justify-start text-left !font-normal leading-relaxed"}
                onClick={() => update({ choice: line.id })}>{line.text}</button>
            ))}
          </div>
          {selected && <p className="border-l-2 border-averna-cyan/50 pl-3"><strong>Selected: </strong>{selected.text}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip} aria-pressed={choice === "missing"} onClick={() => update({ choice: "missing" })}>Detail not stated</button>
            <button type="button" className={chip} aria-pressed={choice === "guess"} onClick={() => update({ choice: "guess" })}>I guessed</button>
          </div>
          <button type="button" className="min-h-11 rounded-xl bg-averna-neon px-4 py-2 font-semibold text-black disabled:opacity-50" disabled={!choice || !verdict} onClick={() => update({ checked: true })}>Check proof</button>
          <div role="status" aria-live="polite">
            {feedback && <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="font-semibold text-white">{feedback.status} · Key: {q.expected}</p>
              <p>{feedback.detail}</p>
              {q.explanation && <p className="leading-relaxed text-gray-300">{q.explanation}</p>}
              {index + 1 < questions.length && <button type="button" className={chip} onClick={() => chooseQuestion(index + 1)}>Next question</button>}
            </div>}
          </div>
        </div>
      )}
    </section>
  );
}
