"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";

export const CLIP_BUTTON = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong px-3 py-2 text-sm font-medium text-ink hover:bg-brand/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink disabled:opacity-50";

/** One local take. No device opens before clicking Record. No upload occurs here. */
export function VoiceTake({ label, seconds, beforeRecord, onTake, locked = false }: {
  label: string; seconds: number; beforeRecord?: () => void; onTake?: (clip: Blob | null) => void; locked?: boolean;
}) {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "requesting" | "recording" | "finishing">("idle");
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(seconds);
  const ref = useRef<{ stream: MediaStream; recorder: MediaRecorder; stopTimer: number; ticker: number } | null>(null);
  const token = useRef(0);
  const player = useRef<HTMLAudioElement>(null);

  const release = () => {
    const run = ref.current;
    if (!run) return;
    ref.current = null;
    window.clearInterval(run.ticker);
    window.clearTimeout(run.stopTimer);
    if (run.recorder.state !== "inactive") run.recorder.stop();
    run.stream.getTracks().forEach((track) => track.stop());
  };

  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        // Leave no active microphone in a background tab. Invalidate any pending permission request.
        if (ref.current) release();
        else { token.current++; setState("idle"); }
      }
    };
    const cancel = () => { token.current++; release(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); cancel(); };
  }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const stop = () => { setState("finishing"); release(); };
  const clear = () => { setUrl(""); onTake?.(null); setError(""); };
  const start = async () => {
    if (locked || state !== "idle" || ref.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Recording is unavailable here. Use a browser with microphone support."); return;
    }
    const id = ++token.current;
    setError("");
    beforeRecord?.();
    player.current?.pause();
    clear();
    setState("requesting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (id !== token.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      const parts: Blob[] = [];
      recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      recorder.onstop = () => {
        if (id !== token.current) return;
        release();
        setState("idle");
        if (!parts.length) { setError("No sound was saved. Try again."); return; }
        const clip = new Blob(parts, { type: recorder.mimeType || parts[0].type });
        setUrl(URL.createObjectURL(clip));
        onTake?.(clip);
      };
      recorder.onerror = () => {
        if (id !== token.current) return;
        token.current++;
        release(); setState("idle"); setError("Recording stopped. Please try again.");
      };
      recorder.start();
      const until = Date.now() + seconds * 1000;
      ref.current = {
        stream, recorder, stopTimer: window.setTimeout(stop, seconds * 1000),
        ticker: window.setInterval(() => setRemaining(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 250),
      };
      setRemaining(seconds);
      setState("recording");
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (id === token.current) {
        setError("Could not start recording. Check microphone access and try again.");
        setState("idle");
      }
    }
  };

  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      {state === "recording"
        ? <button type="button" className={CLIP_BUTTON} onClick={stop}><Square size={14} aria-hidden /> Stop · {remaining}s</button>
        : <button type="button" className={CLIP_BUTTON} disabled={locked || state !== "idle"} onClick={() => void start()}>
            <Mic size={16} aria-hidden /> {state === "requesting" ? "Waiting for microphone…" : state === "finishing" ? "Finishing…" : url ? "Record again" : label}
          </button>}
      {state === "requesting" && <button type="button" className={CLIP_BUTTON} onClick={() => { token.current++; setState("idle"); }}>Cancel</button>}
      {url && <button type="button" className={CLIP_BUTTON} disabled={locked || state !== "idle"} onClick={clear}><Trash2 size={15} aria-hidden /> Discard</button>}
    </div>
    {url && <audio controls ref={player} aria-label="Your new take" className="h-11 w-full" src={url} onPlay={beforeRecord} />}
    {error && <p role="alert" className="text-sm text-ink">{error}</p>}
  </div>;
}
