"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, RotateCcw, Search } from "lucide-react";
import type { LandingLang } from "@/lib/landing-lang";
import { passage, questions, TRY_COPY } from "./try-copy";
import styles from "./reading-motion.module.css";

const primary = "av-press inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-center text-sm font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "av-press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink hover:border-brand-ink/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink";

// No account, timer or persistence: a shared classroom computer starts clean on reload.
export function Diagnostic({ lang, bookingLabel }: { lang: LandingLang; bookingLabel: string }) {
  const t = TRY_COPY[lang];
  const [{ index, direction }, setStep] = useState({ index: 0, direction: "forward" });
  const [answers, setAnswers] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusNext = useRef(false);
  const complete = index === questions.length;
  const item = questions[index];

  useEffect(() => {
    if (focusNext.current) {
      heading.current?.focus();
      focusNext.current = false;
    }
  }, [index]);

  function go(step: number) {
    focusNext.current = true;
    setStep({ index: step, direction: step < index ? "back" : "forward" });
  }

  return (
    <section className="mt-5 overflow-hidden rounded-3xl border border-line-strong bg-white/[0.025]" aria-labelledby="reading-question">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
        <h2 ref={heading} tabIndex={-1} id="reading-question" className="scroll-mt-6 text-lg font-semibold text-ink focus:outline-none">
          {complete ? t.result : `${t.question} ${index + 1} / ${questions.length}`}
        </h2>
        <div aria-hidden="true" className="flex gap-1.5">
          {questions.map((q, i) => (
            <span key={q.prompt} className="h-1.5 w-8 overflow-hidden rounded-full bg-brand-ink/15">
              <span data-filled={i <= index} className={styles.progressFill + " block size-full rounded-full bg-brand-ink"} />
            </span>
          ))}
        </div>
      </div>
      <div className="space-y-6 p-5 sm:p-7">
        {complete ? (
          <Report lang={lang} answers={answers} />
        ) : (
          <>
            <ReadingText title={t.story} />
            <fieldset key={index} data-direction={direction} className={styles.enter + " min-w-0"} aria-describedby="reading-instruction">
              <legend className="text-lg font-semibold leading-snug text-ink" lang="en">{item.prompt}</legend>
              <p id="reading-instruction" className="mt-2 text-sm leading-relaxed text-ink-muted">{index === 0 ? t.fact : t.classify}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-3" lang="en">
                {item.choices.map((label, i) => {
                  const checked = answers[index] === i;
                  return (
                    <label key={label} data-selected={checked} className={`${styles.choice} flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium text-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-ink ${checked ? "border-brand-ink bg-brand/10" : "border-line-strong hover:border-brand-ink/60"}`}>
                      <input type="radio" name="reading-answer" value={i} checked={checked}
                        onChange={() => setAnswers((prev) => { const next = [...prev]; next[index] = i; return next; })}
                        className="size-4 shrink-0 accent-brand" />
                      {label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center gap-3">
              {index > 0 && <button type="button" className={secondary} onClick={() => go(index - 1)}>{t.back}</button>}
              <button type="button" className={`${primary} ml-auto`} disabled={answers[index] === undefined} onClick={() => go(index + 1)}>
                {index === questions.length - 1 ? t.finish : t.next} <ArrowRight data-av-arrow className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
        {complete && (
          <div className="flex flex-wrap gap-3">
            <Link href="/about#trial" className={primary}>{bookingLabel} <ArrowRight data-av-arrow className="size-4 shrink-0" aria-hidden="true" /></Link>
            <button type="button" className={secondary} onClick={() => { setAnswers([]); go(0); }}>
              <RotateCcw aria-hidden="true" className="size-4" /> {t.retry}
            </button>
          </div>
        )}
        <p className="text-xs leading-relaxed text-ink-muted">{t.disclaimer}</p>
      </div>
    </section>
  );
}

function ReadingText({ title }: { title: string }) {
  return (
    <div className="rounded-2xl border border-line bg-brand/5 p-4 sm:p-5">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-ink"><BookOpen className="size-4" aria-hidden="true" />{title}</p>
      <p lang="en" className="text-base leading-relaxed text-ink">{passage}</p>
    </div>
  );
}

function Report({ lang, answers }: { lang: LandingLang; answers: number[] }) {
  const t = TRY_COPY[lang];
  const right = questions.map((q, i) => q.answer === answers[i]);
  const firstMiss = right.indexOf(false);
  const assessment = firstMiss < 0 ? t.assessment.perfect
    : firstMiss === 0 ? t.assessment.fact
    : answers[1] === 2 && answers[2] === 1 ? t.assessment.confusion
    : firstMiss === 1 ? t.assessment.contradiction : t.assessment.unknown;
  return (
    <>
      <div role="status" className={styles.enter}>
        <p className="text-sm font-semibold text-brand-ink">{t.correct}: {right.filter(Boolean).length} / {questions.length}</p>
        <p className="mt-2 text-xl font-semibold tracking-tight text-ink">{assessment}</p>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          <strong className="text-ink">{t.practice}: </strong>{t.exercise[firstMiss < 0 ? 3 : firstMiss]}
        </p>
      </div>
      <ReadingText title={t.story} />
      <ol className="divide-y divide-line">
        {questions.map((q, i) => {
          const Icon = right[i] ? CheckCircle2 : Search;
          return (
            <li key={q.prompt} className="space-y-2 py-4 first:pt-0 last:pb-0">
              <h3 className="flex items-center gap-2 font-semibold text-ink">
                <Icon className={`size-5 shrink-0 ${right[i] ? "text-brand-ink" : "text-amber-400"}`} aria-hidden="true" />
                {i + 1}. {t.skills[i]}
              </h3>
              <p lang="en" className="text-sm text-ink-soft">{q.prompt}</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                <span>{t.your}: <strong lang="en" className={right[i] ? "text-brand-ink" : "text-amber-400"}>{q.choices[answers[i]]}</strong></span>
                {!right[i] && <span>{t.answer}: <strong lang="en" className="text-brand-ink">{q.choices[q.answer]}</strong></span>}
              </p>
              <p className="text-sm leading-relaxed text-ink-soft">{t.why[i]}</p>
            </li>
          );
        })}
      </ol>
    </>
  );
}
