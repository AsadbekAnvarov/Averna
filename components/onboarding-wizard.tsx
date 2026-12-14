"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Loader2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { examDateKey, storeExamDate } from "@/components/forecast/use-exam-date";
import { OnboardingTour } from "./onboarding-tour";

const GOALS = ["IELTS 7.5+", "Study Abroad", "Work Opportunities", "Immigration", "Personal Development"];
const BANDS = ["5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5+"];
const CONTROL = "mt-1.5 block min-h-11 w-full min-w-0 rounded-xl border border-line-strong bg-background px-3 py-2.5 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink";

/** The server already loaded this learner. Don't fetch the entire profile again. */
export function OnboardingWizard({ userId, hasGoal }: { userId: string; hasGoal: boolean }) {
  const router = useRouter();
  const setupKey = `averna_setup_done_v2:${userId}`;
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState("");
  const [band, setBand] = useState("");
  const [examDate, setExamDate] = useState("");
  const [dateEdited, setDateEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dateWarning, setDateWarning] = useState(false);

  useEffect(() => {
    if (!userId || hasGoal) return;
    try {
      if (localStorage.getItem(setupKey)) return;
      setExamDate(localStorage.getItem(examDateKey(userId)) || "");
    } catch {
      // Blocked storage shouldn't prevent setting a goal.
    }
    setOpen(true);
  }, [userId, hasGoal, setupKey]);

  const dismiss = (remember: boolean) => {
    if (remember) {
      try { localStorage.setItem(setupKey, "1"); } catch { /* device restrictions */ }
    }
    setOpen(false);
  };

  const save = async () => {
    if (saving || !goal || !band) return;
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personalGoal: goal, targetBand: band, forUserId: userId }),
      });
      if (!response.ok || (await response.json())?.success !== true) throw new Error();
      if (dateEdited && !storeExamDate(userId, examDate)) setDateWarning(true);
      dismiss(true);
      router.refresh();
    } catch {
      setError("We couldn't save your goal. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {dateWarning && <p role="status" className="mx-auto max-w-md p-4 text-sm text-ink">Goal saved. This browser could not store your exam date.</p>}
      <Dialog.Root open={open} onOpenChange={(next) => { if (!next && !saving) dismiss(false); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <Dialog.Content className="av-modal-panel w-full max-w-md rounded-3xl border border-line-strong bg-surface-raised p-5 shadow-xl sm:p-6">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-brand-ink"><Target className="h-5 w-5" aria-hidden /> Your study plan</div>
            <Dialog.Title className="text-2xl font-bold tracking-tight text-ink">Set your IELTS goal</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-ink-muted">Choose a target for your daily practice. You can change it in Profile.</Dialog.Description>
            <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
              <label className="block text-sm font-medium text-ink">
                Main goal
                <select required value={goal} disabled={saving} onChange={(e) => setGoal(e.target.value)} className={CONTROL}>
                  <option value="" disabled>Choose a goal</option>
                  {GOALS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-ink">
                Target IELTS band
                <select required value={band} disabled={saving} onChange={(e) => setBand(e.target.value)} className={CONTROL}>
                  <option value="" disabled>Choose a band</option>
                  {BANDS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-ink">
                Exam date (optional)
                <input type="date" className={CONTROL} value={examDate} disabled={saving} onChange={(e) => { setExamDate(e.target.value); setDateEdited(true); }} />
              </label>
              <p className="text-xs text-ink-muted">The date is saved only for your account on this device.</p>
              {error && <p role="alert" className="text-sm font-medium text-ink">{error}</p>}
              <div className="flex items-center justify-between gap-2">
                <Button type="button" variant="ghost" className="text-ink-muted" disabled={saving} onClick={() => dismiss(!error)}>Skip</Button>
                <Button type="submit" className="min-h-11 bg-brand text-white hover:brightness-110" disabled={saving || !goal || !band}>
                  {saving && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />}
                  {saving ? "Saving…" : error ? "Try again" : "Save goal"}
                </Button>
              </div>
            </form>
            <div className="mt-2 border-t border-line pt-1 text-center"><OnboardingTour /></div>
          </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
