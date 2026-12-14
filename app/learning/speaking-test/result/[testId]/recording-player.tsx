"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { type TimedToken, timeLabel } from "@/lib/speaking/playback";
import { CLIP_BUTTON, VoiceTake } from "@/components/speaking/voice-take";

/** Nothing fetched before Play. Timestamp controls require a validated original alignment. */
export function RecordingPlayer({ src, label, durationLabel, transcript, tokens, practice, recordingIndex }: {
  src: string; label: string; durationLabel?: string; transcript: string; tokens: TimedToken[]; practice: boolean; recordingIndex?: number;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const compare = useRef<HTMLDetailsElement>(null);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [start, setStart] = useState(0);
  const [focus, setFocus] = useState(0);
  const [error, setError] = useState("");
  const fix = useRef<(() => void) | null>(null);
  const pending = useRef<number | null>(null);
  const limit = useRef<number | null>(null);
  const ready = useRef(false);
  const active = tokens.findIndex(w => time >= w.startMs && time < w.endMs);
  useEffect(() => () => { fix.current?.(); }, []);
  const play = useCallback((a: HTMLAudioElement) => {
    void a.play().catch(e => {
      if (e?.name !== "AbortError") setError("Use the audio player to start playback.");
    });
  }, []);
  const seek = useCallback((at: number, clip = false) => {
    const a = audio.current;
    if (!a) return;
    setError("");
    setStart(at);
    pending.current = at;
    limit.current = clip ? at + 10 : null;
    if (Number.isFinite(a.duration) && a.duration > 0) {
      a.currentTime = Math.min(at, a.duration);
      pending.current = null;
    }
    play(a);
  }, [play]);
  useEffect(() => {
    const a = audio.current;
    if (!a || !practice || recordingIndex == null) return;
    const jump = (e: Event) => {
      const second: unknown = (e as CustomEvent).detail;
      if (typeof second === "number" && Number.isSafeInteger(second) && second >= 0) seek(second, true);
    };
    a.addEventListener("averna:answer-time", jump);
    return () => a.removeEventListener("averna:answer-time", jump);
  }, [practice, recordingIndex, seek]);
  const startPlayback = () => {
    const a = audio.current;
    if (!a || fix.current) return;
    compare.current?.querySelector("audio")?.pause();
    setError("");
    if (ready.current || (Number.isFinite(a.duration) && a.duration > 0)) {
      if (pending.current != null) a.currentTime = pending.current;
      pending.current = null;
      return;
    }
    // MediaRecorder WebM often has no duration. Keep the user's actual seek target.
    a.pause();
    const cleanup = () => {
      window.clearTimeout(timer);
      a.removeEventListener("durationchange", change);
      fix.current = null;
    };
    const finish = () => {
      if (!fix.current) return;
      cleanup();
      ready.current = true;
      try { a.currentTime = pending.current ?? 0; } catch { setError("Seeking is unavailable for this file."); }
      pending.current = null;
      play(a);
    };
    const change = () => { if (Number.isFinite(a.duration) && a.duration > 0) finish(); };
    const timer = window.setTimeout(finish, 4000);
    fix.current = cleanup;
    a.addEventListener("durationchange", change);
    try { a.currentTime = 1e101; } catch { finish(); }
  };

  return <div className="space-y-3">
    {failed ? <p role="status" className="text-sm text-ink-muted">Playback unavailable. <a href={src} download className="underline">Download the recording</a></p> :
      <div className="flex items-center gap-3">
        <audio ref={audio} controls preload="none" src={src} aria-label={label}
          id={recordingIndex != null ? "answer-audio-" + recordingIndex : undefined}
          onPlay={startPlayback} onError={() => { fix.current?.(); setFailed(true); }}
          onTimeUpdate={e => {
            const a = e.currentTarget;
            if (fix.current || !Number.isFinite(a.currentTime)) return;
            setTime(a.currentTime * 1000);
            if (limit.current != null && a.currentTime >= limit.current) { a.pause(); limit.current = null; }
          }}
          onEnded={() => { limit.current = null; }}
          className="h-11 min-w-0 flex-1 [color-scheme:dark]">
            <a href={src}>Download the recording</a>
        </audio>
        {durationLabel && <span className="shrink-0 text-xs tabular-nums text-ink-muted">{durationLabel}</span>}
      </div>}
    {error && <p role="status" className="text-sm text-ink-muted">{error}</p>}
    {!failed && tokens.length ? <>
      <p className="text-xs text-ink-muted">Select a word to hear it. Use ← and → to move between words.</p>
      <p className="whitespace-pre-wrap text-base leading-loose text-ink">
        {tokens.map((w, i) => <Fragment key={w.startMs}>
          <button type="button" aria-label={w.text + " at " + timeLabel(w.startMs / 1000)}
            tabIndex={i === focus ? 0 : -1} aria-current={i === active ? "true" : undefined}
            className="rounded px-0.5 text-left underline decoration-brand-ink/40 underline-offset-4 hover:bg-brand/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink aria-[current=true]:bg-brand aria-[current=true]:text-white"
            onFocus={() => setFocus(i)} onClick={() => seek(w.startMs / 1000)}
            onKeyDown={e => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              const next = e.key === "ArrowLeft" ? e.currentTarget.previousElementSibling : e.currentTarget.nextElementSibling;
              if (next instanceof HTMLButtonElement) next.focus();
            }}>{w.text}</button>{w.gap}
        </Fragment>)}
      </p>
    </> : <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{transcript || "No transcript available."}</p>}
    {practice && !failed && <details ref={compare} className="rounded-xl border border-line px-3">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-brand-ink">Compare a 10-second take</summary>
      <div className="space-y-2 pb-3">
        <p className="text-sm text-ink-muted">Listen to the original, then say it again. Your practice stays on this page and does not change your score.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={CLIP_BUTTON} onClick={() => { const a = audio.current; if (a && !fix.current && !a.ended) { a.pause(); setStart(a.currentTime); } }}>Start here</button>
          <button type="button" className={CLIP_BUTTON} onClick={() => seek(start, true)}>Hear original · {timeLabel(start)}</button>
        </div>
        <VoiceTake seconds={10} label="Record up to 10s" beforeRecord={() => { fix.current?.(); audio.current?.pause(); limit.current = null; }} />
      </div>
    </details>}
  </div>;
}
