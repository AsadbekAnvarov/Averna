"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BookOpen, ChevronRight, Mic, PenTool, CalendarClock, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const STEPS = [
  { icon: PenTool, title: "Start with today’s session", text: "Use Start or Continue on Today to practise your next skill. Your plan adapts as you finish tasks." },
  { icon: Mic, title: "Practise speaking together", text: "In Speaking, choose Find a partner to work with a student near your level. The timer guides each turn." },
  { icon: CalendarClock, title: "Keep track of lessons", text: "Check Schedule and Calendar for lessons, deadlines and attendance. Use Progress to review your practice." },
];

/** An optional tour, available again on the dashboard without reopening setup. */
export function OnboardingTour() {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const Icon = current.icon;
  return (
    <Dialog.Root onOpenChange={(open) => { if (open) setStep(0); }}>
      <Dialog.Trigger asChild>
        <button type="button" className="mx-auto flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-medium text-ink-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-ink">
          <BookOpen aria-hidden className="h-4 w-4" /> Take a tour
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[130] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <Dialog.Content className="av-modal-panel w-full max-w-md rounded-3xl border border-line-strong bg-surface-raised p-5 shadow-xl sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-brand-ink"><Icon className="h-5 w-5" aria-hidden /> Tour · {step + 1} of {STEPS.length}</span>
              <Dialog.Close className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:text-ink" aria-label="Close tour"><X className="h-5 w-5" /></Dialog.Close>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <Dialog.Title className="text-2xl font-bold tracking-tight text-ink">{current.title}</Dialog.Title>
              <Dialog.Description className="mt-2 text-base leading-relaxed text-ink-soft">{current.text}</Dialog.Description>
            </div>
            <div className="mt-6 flex items-center justify-between gap-3">
              {step > 0 ? (
                <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>
              ) : (
                <Dialog.Close asChild><Button type="button" variant="ghost">Skip</Button></Dialog.Close>
              )}
              {step === STEPS.length - 1 ? (
                <Dialog.Close asChild><Button type="button" className="min-h-11 bg-brand text-white">Done</Button></Dialog.Close>
              ) : (
                <Button type="button" className="min-h-11 bg-brand text-white" onClick={() => setStep(step + 1)}>Next <ChevronRight className="ml-1 h-4 w-4" aria-hidden /></Button>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
