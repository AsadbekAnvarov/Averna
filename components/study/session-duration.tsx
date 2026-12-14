"use client";

import { useState } from "react";
import { FocusSession } from "./focus-session";
import { type FocusPlan, type FocusDuration } from "@/lib/study/next-session";

const options: { value: FocusDuration; title: string }[] = [
  { value: 5, title: "One focused exercise" },
  { value: 15, title: "Review, practise and apply" },
  { value: 30, title: "Practice and a transfer task" },
];

export function SessionDuration({ plans }: { plans: Record<FocusDuration, FocusPlan> }) {
  const [duration, setDuration] = useState<FocusDuration>(15);
  return (
    <>
      <fieldset className="mb-5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 pb-4">
        <legend className="px-2 font-semibold text-white">How much time do you have?</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {options.map(({ value, title }) => (
            <button
              key={value}
              type="button"
              aria-pressed={duration === value}
              className={`min-h-11 rounded-xl border px-3 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-averna-neon ${duration === value ? "border-averna-cyan/60 bg-averna-cyan/10 text-white" : "border-white/10 text-gray-300 hover:bg-white/5"}`}
              onClick={() => setDuration(value)}
            >
              <span className="block text-sm font-semibold">{value} minutes</span>
              <span className="block text-xs">{title}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-gray-400">Changing the duration resets this guide’s checklist and timer, not your saved work.</p>
      </fieldset>
      <FocusSession key={duration} plan={plans[duration]} />
    </>
  );
}
