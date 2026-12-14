"use client";

import Link from "next/link";
import { ArrowRight, Check, Lightbulb } from "lucide-react";
import { useState } from "react";
import type { LandingLang } from "@/lib/landing-lang";
import styles from "./reading-motion.module.css";

const copy = {
  uz: { title: "IELTS Reading: bir savol", tag: "30 soniya · ro‘yxatdan o‘tmasdan", instruction: "Matnni o‘qing va javobni tanlang.", answer: "Javob: Not Given", correct: "To‘g‘ri: Not Given", explain: "Matnda muzey qachon yopilishi aytilgan, lekin kirish narxi haqida hech narsa yo‘q.", next: "Mini-diagnostikani boshlash" },
  ru: { title: "IELTS Reading: один вопрос", tag: "30 секунд · без регистрации", instruction: "Прочитай текст и выбери ответ.", answer: "Ответ: Not Given", correct: "Верно: Not Given", explain: "В тексте сказано, когда закрывается музей, но о цене входа ничего нет.", next: "Начать мини-диагностику" },
  en: { title: "IELTS Reading: one question", tag: "30 seconds · no sign-up", instruction: "Read the text and choose an answer.", answer: "Answer: Not Given", correct: "Correct: Not Given", explain: "The text tells us when the museum closes, but it says nothing about the price of admission.", next: "Start the mini diagnostic" },
} as const;

const options = ["True", "False", "Not Given"] as const;
const passage = "On Fridays, the museum closes at 8 pm instead of 6 pm.";

export function ReadingWarmup({ lang }: { lang: LandingLang }) {
  const t = copy[lang];
  const [picked, setPicked] = useState<(typeof options)[number] | null>(null);
  const correct = picked === "Not Given";
  const Icon = correct ? Check : Lightbulb;

  return (
    <section id="reading-warmup" className="min-w-0 scroll-mt-6 rounded-2xl border border-line bg-surface" aria-labelledby="warmup-title">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pt-4 sm:px-6 sm:pt-5">
        <h2 id="warmup-title" className="text-sm font-semibold text-ink">
          {t.title}
        </h2>
        <p className="text-xs font-medium text-ink-muted">{t.tag}</p>
      </header>
      <div className="space-y-3 p-4 sm:px-6 sm:pb-5">
        <p lang="en" className="border-l-2 border-brand-ink/40 pl-3 text-sm leading-relaxed text-ink-soft">
          {picked === null ? passage : <mark className={styles.evidence + " rounded-sm bg-brand/15 text-ink"}>{passage}</mark>}
        </p>
        <p id="warmup-instruction" className="sr-only">{t.instruction}</p>
        <fieldset className="min-w-0" aria-describedby="warmup-instruction">
          <legend lang="en" className="text-base font-semibold leading-snug text-ink">Entry to the museum is free on Fridays.</legend>
          <div className="mt-2.5 grid grid-cols-3 gap-2" lang="en">
            {options.map((option) => (
              <button key={option} type="button" aria-pressed={picked === option} onClick={() => setPicked(option)}
                className={styles.choice + " av-press min-h-11 rounded-xl border px-1 py-2 text-xs font-semibold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink sm:px-2 sm:text-sm " +
                  (picked === option ? "border-brand-ink bg-brand/15" : "border-line-strong hover:border-brand-ink/60")}>
                {option}
              </button>
            ))}
          </div>
        </fieldset>
        <div role="status" aria-atomic="true" className={picked === null ? "sr-only" : "border-t border-line pt-3"}>
          {picked !== null && (
            <div key={picked} className={styles.feedback}>
              <p className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
                <Icon className="size-4 shrink-0" aria-hidden="true" />{correct ? t.correct : t.answer}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t.explain}</p>
            </div>
          )}
        </div>
        <Link href="/try" className="av-press inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-brand-ink hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink">
          {t.next}<ArrowRight data-av-arrow className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
