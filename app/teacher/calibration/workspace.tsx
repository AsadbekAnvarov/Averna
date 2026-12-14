"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, LockKeyhole } from "lucide-react";
import { BAND_OPTIONS, formatBand } from "@/lib/review/scoring";
import { formatDateTime } from "@/lib/utils";
import {
  samples, sampleById, calibrationCriteria, compareRatings, DISCUSSION_GAP,
  type CalibrationSample, type CalibrationRound,
} from "@/lib/teacher/calibration";

const panel = "rounded-2xl border border-white/10 bg-surface-panel p-4 sm:p-6";
const field = "block w-full min-w-0 rounded-lg border border-white/20 bg-averna-dark px-3 py-2.5 text-sm text-white focus:ring-2 focus:ring-averna-cyan";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-averna-primary px-4 text-sm font-semibold text-white hover:bg-averna-light disabled:opacity-60";

function PairCode({ code }: { code: string }) {
  const [hint, setHint] = useState("");
  return (
    <section className={panel}>
      <h2 className="font-semibold">Your pairing code</h2>
      <p className="mt-1 text-sm text-gray-300">Share privately with one colleague. They enter your code when starting a round. Valid for two hours.</p>
      <div className="mt-3 flex gap-2">
        <input aria-label="Your pairing code" readOnly value={code} className={field + " font-mono"} onFocus={(e) => e.target.select()} />
        <button type="button" className={primary} onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setHint("Code copied.");
          } catch { setHint("Select and copy the code above."); }
        }}><Copy aria-hidden className="h-4 w-4" />Copy</button>
      </div>
      <p role="status" className="mt-1 text-xs text-averna-cyan">{hint}</p>
    </section>
  );
}

function PracticeText({ sample }: { sample: CalibrationSample }) {
  return (
    <article className={panel}>
      <p className="text-xs font-semibold uppercase tracking-wider text-averna-cyan">Synthetic sample · Writing Task {sample.task === "task1" ? 1 : 2}</p>
      <h2 className="mt-2 text-xl font-semibold">{sample.title}</h2>
      <p className="mt-3 rounded-xl bg-white/5 p-3 text-sm leading-relaxed text-gray-200">{sample.prompt}</p>
      <ol className="mt-5 space-y-4">
        {sample.paragraphs.map((p, i) => (
          <li key={p} className="flex gap-3 text-[15px] leading-relaxed text-gray-100">
            <span className="mt-0.5 font-mono text-xs text-averna-cyan">P{i + 1}</span>{p}
          </li>
        ))}
      </ol>
    </article>
  );
}

function MarkingForm({ sample, roundId }: { sample: CalibrationSample; roundId?: string }) {
  const router = useRouter();
  const [state, setState] = useState<"editing" | "saving" | "saved">("editing");
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== "editing") return;
    const form = new FormData(e.currentTarget);
    const rating = Object.fromEntries(calibrationCriteria(sample).map(({ key }) => [
      key, { band: Number(form.get(key)), paragraph: Number(form.get(key + "-paragraph")) },
    ]));
    const target = roundId ? { action: "finish", id: roundId } : { action: "start", code: form.get("code") };
    setState("saving");
    setError("");
    try {
      const response = await fetch("/api/teacher/calibration", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...target, sampleId: sample.id, rating }),
      });
      const data = await response.json();
      if (!response.ok || data?.ok !== true) {
        setError(typeof data?.error === "string" ? data.error : "Could not save this round.");
        setState("editing");
        return;
      }
      setState("saved");
      router.refresh();
    } catch {
      setError("Could not confirm your submission. Refresh your rounds before retrying.");
      setState("editing");
    }
  }

  if (state === "saved") return (
    <div className={panel} role="status">
      <Check className="mb-3 h-6 w-6 text-averna-neon" aria-hidden />
      {roundId ? "Both ratings are locked. Your comparison is ready." : "Your rating is locked. Your colleague can open the round on this page."}
      <a className="mt-3 block text-averna-cyan underline" href="/teacher/calibration">View latest rounds</a>
    </div>
  );
  return (
    <form onSubmit={submit} className={panel}>
      <h2 className="font-semibold">Your independent assessment</h2>
      <p className="mt-1 text-sm leading-relaxed text-gray-300">For each band, choose the paragraph that best supports your judgement.</p>
      <fieldset disabled={state !== "editing"} className="mt-4 min-w-0 space-y-4">
        {!roundId && <label className="block text-sm">Colleague’s pairing code
          <input name="code" autoComplete="off" required maxLength={240} className={field + " mt-1"} placeholder="Paste their code" />
        </label>}
        {calibrationCriteria(sample).map(({ key, label }) => (
          <fieldset key={key} className="min-w-0">
            <legend className="mb-1.5 text-sm font-medium">{label}</legend>
            <div className="grid grid-cols-2 gap-2">
              <select aria-label={label + " band"} name={key} required defaultValue="" className={field}>
                <option value="" disabled>Band</option>
                {BAND_OPTIONS.map((b) => <option key={b} value={b}>{formatBand(b)}</option>)}
              </select>
              <select aria-label={label + " paragraph"} name={key + "-paragraph"} required defaultValue="" className={field}>
                <option value="" disabled>Paragraph</option>
                {sample.paragraphs.map((_, i) => <option key={i} value={i + 1}>P{i + 1}</option>)}
              </select>
            </div>
          </fieldset>
        ))}
        <p className="text-xs leading-relaxed text-gray-300">Permanent for this pair and sample. No changes to any student’s marks.</p>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <button type="submit" className={primary + " w-full"}>
          <LockKeyhole className="h-4 w-4" aria-hidden />{state === "saving" ? "Saving…" : "Lock my assessment"}
        </button>
      </fieldset>
    </form>
  );
}

function Comparison({ sample, round }: { sample: CalibrationSample; round: Extract<CalibrationRound, { state: "completed" }> }) {
  const rows = compareRatings(sample, round.mine, round.peer);
  return (
    <section className={panel}>
      <h2 className="font-semibold">Compare your evidence</h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-300">
        {rows[0].discuss ? "Start with " + rows[0].label + ". Which descriptor best fits the text?" : "All four scores are within half a band. Did you use the same evidence?"}
      </p>
      <p className="mt-2 text-xs text-gray-400">Discussion threshold: {formatBand(DISCUSSION_GAP)} band. Neither reader is treated as the answer key.</p>
      <ul className="mt-4 divide-y divide-white/10">
        {rows.map((r) => (
          <li key={r.key} className="py-4">
            <h3 className="text-sm font-semibold">{r.label}</h3>
            <div className="mt-2 flex flex-wrap justify-between gap-3 text-sm tabular-nums">
              <span>You <b>{formatBand(r.mine.band)}</b> · P{r.mine.paragraph}</span>
              <span>Peer <b>{formatBand(r.peer.band)}</b> · P{r.peer.paragraph}</span>
            </div>
            <p className={"mt-2 text-xs font-semibold " + (r.discuss ? "text-amber-200" : "text-gray-300")}>
              {r.discuss ? "Discuss · " : ""}Gap {formatBand(r.gap)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CalibrationWorkspace({ code, rounds }: { code: string; rounds: CalibrationRound[] }) {
  const [active, setActive] = useState(rounds[0]?.id ?? "new");
  const [newSample, setNewSample] = useState(samples[0].id);
  const round = rounds.find((r) => r.id === active);
  const sample = sampleById(round?.sampleId ?? newSample) ?? samples[0];
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <PairCode code={code} />
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Your rounds</h2>
            <button type="button" className="min-h-11 text-sm text-averna-cyan underline" onClick={() => setActive("new")}>Start a round</button>
          </div>
          <select aria-label="Choose round" className={field} value={round?.id ?? "new"} onChange={(e) => setActive(e.target.value)}>
            <option value="new">New round</option>
            {rounds.map((r) => (
              <option key={r.id} value={r.id}>
                {r.state === "invited" ? "Your turn" : r.state === "waiting" ? "Waiting for peer" : "Compare"} · {sampleById(r.sampleId)?.title} · #{r.id.slice(0, 7)}
              </option>
            ))}
          </select>
          {round ? <p className="mt-2 text-xs text-gray-300">Started {formatDateTime(round.createdAt)} · Tashkent</p> : (
            <select className={field + " mt-2"} aria-label="Choose sample" value={newSample} onChange={(e) => setNewSample(e.target.value)}>
              {samples.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          )}
        </section>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
        <PracticeText sample={sample} />
        {round?.state === "completed" ? <Comparison sample={sample} round={round} /> :
          round?.state === "waiting" ? (
            <section className={panel}>
              <h2 className="font-semibold">Your assessment is locked</h2>
              <p className="mt-2 text-sm text-gray-300">Ask your colleague to open Teacher calibration and select round #{round.id.slice(0, 7)}. Refresh once they finish.</p>
            </section>
          ) : <MarkingForm key={round?.id ?? sample.id} sample={sample} roundId={round?.id} />}
      </div>
    </div>
  );
}
