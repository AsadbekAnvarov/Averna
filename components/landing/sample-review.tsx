"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { LandingLang } from "@/lib/landing-lang";
import { edits, TRY_COPY } from "./try-copy";
import styles from "./reading-motion.module.css";

const starts = [0, 7, 15, 23];
const duration = 30;
const clock = (seconds: number) => `0:${String(seconds).padStart(2, "0")}`;

// An opt-in, silent text walkthrough. Each step and the entire transcript
// remain available without a timer, animation, audio permission or sign-in.
export function SampleReview({ lang }: { lang: LandingLang }) {
  const t = TRY_COPY[lang].demo;
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stage = starts.filter((s) => s <= elapsed).length - 1;
  const ended = elapsed === duration;
  const Icon = playing ? Pause : ended ? RotateCcw : Play;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setElapsed((s) => Math.min(s + 1, duration));
    }, 1000);
    const pauseHidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", pauseHidden);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", pauseHidden);
    };
  }, [playing]);

  useEffect(() => { if (ended) setPlaying(false); }, [ended]);

  function toggle() {
    if (ended) setElapsed(0);
    setPlaying(!playing);
  }

  return (
    <section id="correction" aria-labelledby="correction-title" className="mt-14 scroll-mt-6">
      <h2 id="correction-title" className="text-balance text-2xl font-semibold tracking-tight text-ink">{t.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t.intro}</p>
      <div className="mt-5 rounded-3xl border border-line-strong p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="av-press inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink" onClick={toggle}>
            <Icon className="size-4" aria-hidden="true" />
            {playing ? t.pause : ended ? t.replay : elapsed > 0 ? t.resume : t.play}
          </button>
          <span className="text-sm tabular-nums text-ink-muted">{clock(elapsed)} / {clock(duration)}</span>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          <div data-playing={playing} className={styles.timeline + " h-full bg-brand-ink"} style={{ transform: `scaleX(${elapsed / duration})` }} />
        </div>
        <div aria-live="polite" aria-atomic="true" className="mt-5 min-h-44">
          <div key={stage} className={(stage > 0 || playing ? styles.enter + " " : "") + "space-y-3"}>
            <p className="text-sm font-semibold text-amber-400">{stage + 1}. {t.steps[stage]}</p>
            <p lang="en" className="text-pretty text-xl font-medium leading-relaxed text-ink">{edits[stage]}</p>
            <p className="border-l-2 border-amber-400/70 pl-3 text-sm leading-relaxed text-ink-soft">{t.notes[stage]}</p>
          </div>
        </div>
        <div role="group" aria-label={t.jump} className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {starts.map((sec, i) => (
            <button type="button" key={sec} aria-pressed={stage === i}
              className="av-press min-h-11 rounded-xl border border-line-strong px-2 py-2 text-left text-sm text-ink-soft aria-pressed:border-brand-ink/70 aria-pressed:bg-brand/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink"
              onClick={() => { setPlaying(false); setElapsed(sec); }}>
              <span className="block text-xs tabular-nums text-ink-muted">{clock(sec)}</span>
              {t.steps[i]}
            </button>
          ))}
        </div>
        <details className="mt-4 border-t border-line pt-2">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-brand-ink">{t.transcript}</summary>
          <ol className="space-y-4 py-2">
            {edits.map((sentence, i) => (
              <li key={sentence} className="space-y-1 text-sm leading-relaxed text-ink-soft">
                <p className="font-semibold text-ink">{i + 1}. {t.steps[i]}</p>
                <p lang="en">{sentence}</p>
                <p>{t.notes[i]}</p>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}
