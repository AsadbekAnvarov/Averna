"use client";

import { useId, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LandingCopy, LandingLang } from "./copy";
import { TrialChoices } from "./trial-choices";
import { trialSources } from "@/lib/trial-preferences";

const sourceCopy = {
  uz: { label: "Averna haqida qayerdan bildingiz?", skip: "Ixtiyoriy", site: "Sayt", other: "Boshqa" },
  ru: { label: "Как вы узнали об Averna?", skip: "Необязательно", site: "Сайт", other: "Другое" },
  en: { label: "How did you hear about Averna?", skip: "Optional", site: "Website", other: "Other" },
};

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; message: string; field?: "name" | "phone" };
type Time = "" | "morning" | "afternoon" | "evening";

const fieldClass =
  "mt-1.5 block h-12 w-full rounded-xl border border-line-strong bg-white/[0.03] px-4 text-base text-ink placeholder:text-ink-subtle " +
  "transition-colors focus:border-brand-ink/60 focus:outline-none focus:ring-2 focus:ring-brand-ink/25 aria-[invalid=true]:border-red-400";

/** Free trial lesson request → POST /api/public/trial. */
export function TrialForm({ copy, lang = "uz" }: { copy: LandingCopy["form"]; lang?: LandingLang }) {
  const id = useId();
  const source = sourceCopy[lang];
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [time, setTime] = useState<Time>("");
  const sending = useRef(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    const data = new FormData(e.currentTarget);
    const body = {
      name: String(data.get("name") ?? ""),
      phone: String(data.get("phone") ?? ""),
      ...(time ? { time } : {}),
      ...(data.get("source") ? { source: data.get("source") } : {}),
      ...(data.get("level") ? { level: data.get("level") } : {}),
      ...(data.has("days") ? { days: data.getAll("days").map(Number) } : {}),
      ...(data.get("groupCode") ? { groupCode: data.get("groupCode") } : {}),
      ...(data.has("waitlist") ? { waitlist: true } : {}),
      website: String(data.get("website") ?? ""),
    };
    sending.current = true;
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/public/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (res.ok && json?.ok) {
        setStatus({ kind: "done" });
        return;
      }
      const code = json?.error;
      if (code === "invalid_name") setStatus({ kind: "error", message: copy.errors.invalid_name, field: "name" });
      else if (code === "invalid_phone") setStatus({ kind: "error", message: copy.errors.invalid_phone, field: "phone" });
      else if (code === "rate_limited") setStatus({ kind: "error", message: copy.errors.rate_limited });
      else setStatus({ kind: "error", message: copy.errors.generic });
    } catch {
      setStatus({ kind: "error", message: copy.errors.generic });
    } finally {
      sending.current = false;
    }
  }

  if (status.kind === "done") {
    return (
      <div role="status" className="flex flex-col items-center py-8 text-center">
        <CheckCircle2 className="h-12 w-12 text-brand-ink" aria-hidden="true" />
        <p className="mt-4 text-xl font-semibold text-ink">{copy.successTitle}</p>
        <p className="mt-1 text-ink-muted">{copy.successBody}</p>
      </div>
    );
  }

  const err = status.kind === "error" ? status : null;
  const times: { value: Time; label: string }[] = [
    { value: "", label: copy.timeAny },
    { value: "morning", label: copy.times.morning },
    { value: "afternoon", label: copy.times.afternoon },
    { value: "evening", label: copy.times.evening },
  ];

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={status.kind === "sending"} className="space-y-4">
      <div>
        <label htmlFor={`${id}-name`} className="text-sm font-medium text-ink">
          {copy.name}
        </label>
        <input
          id={`${id}-name`}
          name="name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          placeholder={copy.namePlaceholder}
          aria-invalid={err?.field === "name" || undefined}
          aria-describedby={err?.field === "name" ? `${id}-error` : undefined}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-phone`} className="text-sm font-medium text-ink">
          {copy.phone}
        </label>
        <input
          id={`${id}-phone`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          maxLength={24}
          placeholder="+998 90 123 45 67"
          aria-invalid={err?.field === "phone" || undefined}
          aria-describedby={err?.field === "phone" ? `${id}-error` : undefined}
          className={fieldClass}
        />
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink">{copy.time}</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {times.map((t) => (
            <button
              key={t.value || "any"}
              type="button"
              aria-pressed={time === t.value}
              onClick={() => setTime(t.value)}
              className={cn(
                "min-h-11 rounded-xl border px-3 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/40",
                time === t.value ? "border-brand-ink/60 bg-brand/15 text-ink" : "border-line text-ink-muted hover:border-line-strong hover:text-ink"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <TrialChoices lang={lang} time={time} />

      <div>
        <label htmlFor={`${id}-source`} className="text-sm font-medium text-ink">{source.label}</label>
        <select id={`${id}-source`} name="source" defaultValue=""
          className="mt-1.5 block h-12 w-full rounded-xl border border-line-strong bg-background px-3 text-base text-ink focus-visible:ring-2 focus-visible:ring-brand-ink/40">
          <option value="">{source.skip}</option>
          {trialSources.map(key => (
            <option key={key} value={key}>
              {key === "instagram" ? "Instagram" : key === "telegram" ? "Telegram" : source[key]}
            </option>
          ))}
        </select>
      </div>

      {/* Honeypot — hidden from people and assistive tech; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {err && (
        <p id={`${id}-error`} role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {err.message}
        </p>
      )}

      <button
        type="submit"
        disabled={status.kind === "sending"}
        className={cn(
          "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-3 py-3 text-base font-semibold text-white",
          "transition-[filter,transform] hover:brightness-110 active:scale-[0.99] disabled:opacity-70",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )}
      >
        {status.kind === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {status.kind === "sending" ? copy.sending : copy.submit}
      </button>
      <p className="text-center text-xs text-ink-muted">{copy.privacy}</p>
    </form>
  );
}
