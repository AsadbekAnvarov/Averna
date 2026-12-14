"use client";

import Link from "next/link";
import { ArrowRight, Check, Lightbulb } from "lucide-react";
import { useState } from "react";
import type { LandingLang } from "@/lib/landing-lang";
import styles from "./reading-motion.module.css";

const copy = {
  uz: {
    title: "IELTS Reading: bir savol", tag: "30 soniya · roʻyxatdan oʻtmasdan", instruction: "Matnni oʻqing va javobni tanlang.",
    correct: "Toʻgʻri: Not Given", incorrect: "Toʻgʻri javob: Not Given",
    trueHint: "True uchun matn fikrni tasdiqlashi kerak.", falseHint: "False uchun matn fikrni rad etishi kerak.",
    explain: "Matnda panellar nima uchun oʻrnatilgani aytilgan. Ularni kim moliyalashtirgani aytilmagan.",
    next: "3 savolli testga oʻtish",
  },
  ru: {
    title: "IELTS Reading: один вопрос", tag: "30 секунд · без регистрации", instruction: "Прочитайте текст и выберите ответ.",
    correct: "Верно: Not Given", incorrect: "Правильный ответ: Not Given",
    trueHint: "Для True текст должен подтверждать утверждение.", falseHint: "Для False текст должен опровергать утверждение.",
    explain: "В тексте сказано, зачем установили панели, но не сказано, кто их оплатил.",
    next: "Перейти к тесту из 3 вопросов",
  },
  en: {
    title: "IELTS Reading: one question", tag: "30 seconds · no sign-up", instruction: "Read the text and choose an answer.",
    correct: "Correct: Not Given", incorrect: "The correct answer is Not Given",
    trueHint: "For True, the text must confirm the statement.", falseHint: "For False, the text must contradict the statement.",
    explain: "The text says why the panels were installed, but not who paid for them.",
    next: "Take the 3-question test",
  },
} as const;

const options = ["True", "False", "Not Given"] as const;
const passageLead = "A school installed solar panels";
const evidence = "to supply electricity to its classrooms";

export function ReadingWarmup({ lang }: { lang: LandingLang }) {
  const t = copy[lang];
  const [picked, setPicked] = useState<(typeof options)[number] | null>(null);
  const correct = picked === "Not Given";
  const Icon = correct ? Check : Lightbulb;

  return (
    <section id="reading-warmup" className="min-w-0 scroll-mt-6 rounded-2xl border border-line bg-surface-raised" aria-labelledby="warmup-title">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pt-4 sm:px-6 sm:pt-5">
        <h2 id="warmup-title" className="text-sm font-semibold text-ink">
          {t.title}
        </h2>
        <p className="text-xs font-medium text-ink-muted">{t.tag}</p>
      </header>
      <div className="space-y-3 p-4 sm:px-6 sm:pb-5">
        <p lang="en" className="border-l-2 border-brand-ink/40 pl-3 text-sm leading-relaxed text-ink-soft">
          {passageLead}{" "}{picked === null ? evidence : <mark className={styles.evidence + " rounded-sm bg-brand/15 text-ink"}>{evidence}</mark>}.
        </p>
        <p id="warmup-instruction" className="sr-only">{t.instruction}</p>
        <div>
          <fieldset className="min-w-0" aria-describedby="warmup-instruction">
            <legend lang="en" className="text-base font-semibold leading-snug text-ink">The school received a grant to buy the solar panels.</legend>
            <div className="mt-2.5 grid grid-cols-3 gap-2" lang="en">
              {options.map((option) => (
                <button key={option} type="button" aria-pressed={picked === option} onClick={() => setPicked(option)}
                  data-outcome={picked === null ? undefined : option === "Not Given" ? "correct" : option === picked ? "wrong" : undefined}
                  className={styles.choice + " av-press min-h-11 rounded-xl border px-1 py-2 text-xs font-semibold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:px-2 sm:text-sm " +
                    (picked !== null && option === "Not Given"
                      ? "border-brand-ink bg-brand/15"
                      : picked === option
                        ? "border-amber-400 bg-amber-400/10"
                        : "border-line-strong hover:border-brand-ink/60")}>
                  {option}
                </button>
              ))}
            </div>
          </fieldset>
          <div className={styles.response} data-open={picked !== null}>
            <div className={styles.responseClip}>
              <div role="status" aria-atomic="true">
                {picked !== null && (
                  <div key={picked} data-outcome={correct ? "correct" : "wrong"} className={styles.feedback + " mt-3 rounded-lg p-3"}>
                    <p className={`flex items-center gap-2 text-sm font-semibold ${correct ? "text-brand-ink" : "text-ink"}`}>
                      <Icon className={correct ? "size-4 shrink-0" : "size-4 shrink-0 text-amber-400"} aria-hidden="true" />
                      {correct ? t.correct : t.incorrect}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                      {picked === "True" ? t.trueHint + " " : picked === "False" ? t.falseHint + " " : ""}{t.explain}
                    </p>
                  </div>
                )}
              </div>
              {picked !== null && (
                <Link href="/try" className="av-press mt-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-semibold text-brand-ink hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-ink">
                  {t.next}<ArrowRight data-av-arrow className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
