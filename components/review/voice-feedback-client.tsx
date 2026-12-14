"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines } from "lucide-react";
import { CLIP_BUTTON, VoiceTake } from "@/components/speaking/voice-take";
import { timeLabel } from "@/lib/speaking/playback";
import {
  MAX_EXCERPT, MAX_VOICE_BYTES, speakingAnchor, writingAnchor,
  type VoiceAnchor, type VoiceInfo, type VoiceProps,
} from "@/lib/review/voice";

const field = "min-h-11 min-w-0 max-w-full rounded-xl border border-line-strong bg-background px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink";
function Passage({ anchor }: { anchor: VoiceAnchor }) {
  return <blockquote className="break-words rounded-xl border-l-2 border-brand-ink bg-brand/5 p-3 text-sm text-ink">
    {anchor.kind === "writing" ? "“" + anchor.quote + "”" :
      "Q" + (anchor.index + 1) + " · " + timeLabel(anchor.second) + " · " + anchor.question}
  </blockquote>;
}

export function VoiceFeedbackClient({ testId, staff = false, essay, questions = [] }: VoiceProps) {
  const url = "/api/teacher/reviews/" + encodeURIComponent(testId) + "/voice";
  const [note, setNote] = useState<VoiceInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reload, setReload] = useState(0);
  const [message, setMessage] = useState("");
  const [clip, setClip] = useState<Blob | null>(null);
  const [excerpt, setExcerpt] = useState<VoiceAnchor | null>(null);
  const [index, setIndex] = useState(questions[0]?.index ?? -1);
  const [second, setSecond] = useState("0");
  const notePlayer = useRef<HTMLAudioElement>(null);
  const question = questions.find(q => q.index === index);
  const anchor = essay != null ? excerpt : question && second !== "" ? speakingAnchor(question, Number(second)) : null;
  const canRecord = !!essay?.trim() || !!question;

  useEffect(() => {
    const abort = new AbortController();
    void fetch(url, { cache: "no-store", signal: abort.signal })
      .then(async r => {
        if (!r.ok) throw new Error();
        const data = await r.json() as { note: VoiceInfo | null };
        if (!abort.signal.aborted) setNote(data.note);
      })
      .catch(() => { if (!abort.signal.aborted) setMessage("Could not load the voice note. Refresh to retry."); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [url, reload]);

  const save = async (remove: boolean) => {
    if (busy || !staff || (remove ? !note?.canDelete : !anchor || !clip || clip.size > MAX_VOICE_BYTES)) return;
    setBusy(true);
    setMessage("");
    try {
      const query = new URLSearchParams();
      if (remove && note) query.set("id", note.id);
      else if (anchor?.kind === "writing") {
        query.set("start", String(anchor.start)); query.set("end", String(anchor.end));
      } else if (anchor?.kind === "speaking") {
        query.set("index", String(anchor.index)); query.set("second", String(anchor.second));
      }
      const response = await fetch(url + "?" + query, { method: remove ? "DELETE" : "POST", body: remove ? null : clip });
      if (!response.ok) {
        setMessage(response.status === 409 ? "A note already exists. Refresh or ask an admin to review it." :
          response.status === 400 ? "Check the selected passage or recording time and try again." :
          response.status === 429 ? "Too many attempts. Try again later." :
          response.status === 415 || response.status === 413 ? "Try a shorter recording in a supported browser." :
          "Could not confirm the change. Refresh before trying again.");
        return;
      }
      setClip(null);
      setConfirming(false);
      setMessage(remove ? "Voice note removed." : "Voice note shared with the student.");
      setNote(null);
      setLoading(true);
      setReload(n => n + 1);
    } catch { setMessage("Check your connection and refresh before retrying."); }
    finally { setBusy(false); }
  };
  const playOriginal = () => {
    if (note?.anchor.kind !== "speaking") return;
    const target = document.getElementById("answer-audio-" + note.anchor.index);
    if (!target) { setMessage("The original recording is no longer available."); return; }
    notePlayer.current?.pause();
    target.focus();
    target.dispatchEvent(new CustomEvent("averna:answer-time", { detail: note.anchor.second }));
  };

  if (loading || (!note && !message && (!staff || !canRecord))) return null;
  return <section className="av-panel min-w-0 space-y-3 rounded-2xl p-5 sm:p-6" aria-label="Voice feedback">
    <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
      <AudioLines size={18} className="text-brand-ink" aria-hidden />{staff ? "Voice feedback" : "Your teacher’s voice note"}
    </h2>
    {message && <p role="status" className="text-sm text-ink-soft">{message}</p>}
    {note ? <>
      <Passage anchor={note.anchor} />
      <audio controls preload="none" className="h-11 w-full" aria-label="Teacher’s voice feedback"
        ref={notePlayer} src={url + "?id=" + encodeURIComponent(note.id)}
        onError={() => setMessage("This note is no longer available or cannot be played in this browser.")} />
      <p className="text-xs text-ink-muted">Available until {new Date(note.expiresAt).toLocaleDateString()}.</p>
      {!staff && note.anchor.kind === "speaking" &&
        <button type="button" className={CLIP_BUTTON} onClick={playOriginal}>Hear your answer at {timeLabel(note.anchor.second)}</button>}
      {staff && note.canDelete && <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} className={CLIP_BUTTON}
          onClick={() => confirming ? void save(true) : setConfirming(true)}>{confirming ? "Delete permanently" : "Remove note"}</button>
        {confirming && <button type="button" className={CLIP_BUTTON} disabled={busy} onClick={() => setConfirming(false)}>Cancel</button>}
      </div>}
    </> : staff && canRecord ? <details>
      <summary className="min-h-11 cursor-pointer text-sm font-medium text-brand-ink">Add a private voice note</summary>
      <div className="space-y-3">
        {essay != null ? <label className="block space-y-2 text-sm text-ink">
          <span>Select up to {MAX_EXCERPT} characters from the submitted essay.</span>
          <textarea readOnly value={essay} rows={6} className={field + " block w-full leading-relaxed"}
            onSelect={e => setExcerpt(writingAnchor(essay, e.currentTarget.selectionStart, e.currentTarget.selectionEnd))} />
        </label> : question && <>
          <label className="block space-y-1 text-sm text-ink">
            <span>Recorded answer</span>
            <select value={index} className={field + " block w-full"} onChange={e => { setIndex(Number(e.target.value)); setSecond("0"); }}>
              {questions.map(q => <option key={q.index} value={q.index}>Q{q.index + 1} · {q.question}</option>)}
            </select>
          </label>
          <label className="flex flex-wrap items-center gap-2 text-sm text-ink">
            Time in seconds (0–{Math.ceil(question.durationMs / 1000) - 1})
            <input type="number" min={0} max={Math.ceil(question.durationMs / 1000) - 1} step={1} value={second}
              onChange={e => setSecond(e.target.value)} className={field + " w-24"} />
          </label>
        </>}
        {anchor ? <Passage anchor={anchor} /> : <p role="status" className="text-sm text-ink-muted">Choose a valid passage before recording.</p>}
        <p className="text-sm text-ink-soft">Preview locally. Sharing publishes this note to the student for 30 days. It does not change the band.</p>
        <VoiceTake label="Record up to 15s" seconds={15} locked={!anchor || busy} onTake={setClip} />
        {clip && clip.size > MAX_VOICE_BYTES && <p role="alert" className="text-sm text-ink">This clip is too large. Try a shorter take.</p>}
        <button type="button" className={CLIP_BUTTON + " bg-brand/10"} disabled={busy || !anchor || !clip || clip.size > MAX_VOICE_BYTES}
          onClick={() => void save(false)}>{busy ? "Sharing…" : "Share with student"}</button>
      </div>
    </details> : null}
  </section>;
}
