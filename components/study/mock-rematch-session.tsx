"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { buildMockRematch } from "@/lib/study/mock-rematch";

export function MockRematchSession({ plan }: { plan: ReturnType<typeof buildMockRematch> }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(false);
  const [transcript, setTranscript] = useState(false);
  const [played, setPlayed] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const step = plan.steps[index];
  const stopAudio = () => {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  };
  useEffect(() => () => stopAudio(), []);
  const openStep = (s: number) => {
    stopAudio();
    setIndex(s);
    setChoice(null);
    setChecked(false);
    setTranscript(false);
    setPlayed(false);
    setAudioError(false);
    setDone(false);
  };
  const play = () => {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") {
      setAudioError(true);
      return;
    }
    try {
      const voice = window.speechSynthesis.getVoices().find((candidate) => candidate.localService && candidate.lang.toLowerCase().startsWith("en-"));
      if (!voice) {
        setAudioError(true);
        return;
      }
      stopAudio();
      const clip = new window.SpeechSynthesisUtterance(step.drill.context);
      clip.voice = voice;
      clip.lang = voice.lang;
      clip.rate = 0.95;
      clip.onstart = () => { setPlayed(true); setAudioError(false); };
      clip.onerror = (event) => {
        if (event.error !== "canceled" && event.error !== "interrupted") setAudioError(true);
      };
      window.speechSynthesis.speak(clip);
    } catch {
      setAudioError(true);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-6" aria-labelledby="rematch-session">
      <ol aria-label="Practice steps" className="mb-5 grid gap-2 sm:grid-cols-3">
        {plan.steps.map((s, i) => (
          <li key={s.drill.key} aria-current={!done && i === index ? "step" : undefined}
            className={`rounded-xl border p-3 text-sm ${!done && i === index ? "border-averna-cyan/50 bg-averna-cyan/10 text-white" : "border-white/10 text-gray-300"}`}>
            <span className="block text-xs text-study-ink">{i + 1} · 4 minutes</span>{s.drill.title}
          </li>
        ))}
      </ol>
      {done ? (
        <div role="status">
          <h2 id="rematch-session" className="text-xl font-semibold text-white">Rematch complete</h2>
          <p className="mt-2 text-sm text-gray-300">You worked through three new examples. This practice does not change your mock result or award an IELTS band.</p>
          <Button variant="outline" className="mt-4" onClick={() => openStep(0)}><RotateCcw className="mr-2 h-4 w-4" /> Restart practice</Button>
        </div>
      ) : (
        <>
          <h2 id="rematch-session" className="text-xl font-semibold text-white">{step.drill.title}</h2>
          <p className="mt-1 text-sm text-gray-400">{step.reason}</p>
          <div className="mt-4 rounded-xl bg-white/[0.05] p-4 text-gray-200">
            {step.drill.audio ? <>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" onClick={play} className="min-h-11"><Play className="mr-2 h-4 w-4" /> {played ? "Replay practice audio" : "Play practice audio"}</Button>
                <Button type="button" variant="ghost" aria-expanded={transcript} onClick={() => setTranscript(!transcript)} className="min-h-11">{transcript ? "Hide transcript" : "Show transcript"}</Button>
              </div>
              <p className="mt-2 text-xs text-gray-400">Practice audio uses a local English voice, when available.</p>
              {audioError && <p role="status" className="mt-2 text-sm text-amber-300">No local English voice is available. Open the transcript to use this as a reading exercise.</p>}
              {transcript && <p className="mt-3">{step.drill.context}</p>}
            </> : <p>{step.drill.context}</p>}
          </div>
          <fieldset className="mt-4 space-y-2" disabled={checked}>
            <legend className="mb-2 text-sm font-semibold text-white">{step.drill.question}</legend>
            {step.drill.options.map((option, i) => (
              <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-200 has-[:checked]:border-averna-cyan/60 has-[:checked]:bg-averna-cyan/10">
                <input type="radio" name={step.drill.key} checked={choice === i} onChange={() => setChoice(i)} className="accent-teal-400" />
                <span>{option}</span>
              </label>
            ))}
          </fieldset>
          {checked ? (
            <div className="mt-4">
              <div className="rounded-xl border border-averna-cyan/30 bg-averna-cyan/5 p-4 text-sm text-gray-200" role="status">
                <p className="font-semibold text-white">{choice === step.drill.correct ? "Correct" : "Here’s the better answer"}</p>
                <p className="mt-1">{step.drill.explanation}</p>
                <p className="mt-3"><strong>Apply it:</strong> {step.drill.transfer}</p>
              </div>
              <Button className="mt-4" onClick={() => {
                if (index + 1 === plan.steps.length) { stopAudio(); setDone(true); }
                else openStep(index + 1);
              }}>{index + 1 === plan.steps.length ? "Finish practice" : "Next example"} <ArrowRight className="ml-2 h-4 w-4" /></Button>
            </div>
          ) : (
            <Button className="mt-4" disabled={choice === null} onClick={() => setChecked(true)}>
              Check answer <CheckCircle2 className="ml-2 h-4 w-4" />
            </Button>
          )}
        </>
      )}
    </section>
  );
}
