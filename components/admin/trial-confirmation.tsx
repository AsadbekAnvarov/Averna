"use client";

import { useState } from "react";
import { CalendarCheck, Copy } from "lucide-react";
import type { AdminLeads } from "@/lib/admin-leads";

type Lead = AdminLeads["leads"][number];
type Props = { lead: Lead; busy: boolean; send: (body: Record<string, unknown>) => Promise<boolean> };
const field = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line-strong bg-background px-3 py-2 text-base text-ink";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

export function TrialConfirmation({ lead, busy, send }: Props) {
  const [copy, setCopy] = useState<"idle" | "done" | "fallback">("idle");
  const [manual, setManual] = useState("");
  if (lead.status !== "NEW" && lead.status !== "SCHEDULED") return null;
  const pass = lead.pass;
  const local = pass ? new Date(Date.parse(pass.starts) + 5 * 3600_000).toISOString() : "";
  const share = async () => {
    if (!pass) return;
    const url = new URL("/about/trial", window.location.origin);
    url.hash = pass.token;
    try {
      await navigator.clipboard.writeText(url.href);
      setCopy("done");
    } catch {
      setManual(url.href);
      setCopy("fallback");
    }
  };
  return (
    <div className="mt-3 border-t border-line pt-3 text-sm">
      {pass && <div className="mb-2 space-y-2">
        <p className="break-words font-medium text-ink">{local.slice(0, 10)} · {local.slice(11,16)} · {pass.duration} daq. · {pass.teacher}</p>
        <button className={button} type="button" onClick={() => void share()} disabled={busy}>
          <Copy className="h-4 w-4" aria-hidden /> {copy === "done" ? "Nusxalandi" : "Taklifnoma havolasini nusxalash"}
        </button>
        {copy === "fallback" && <input readOnly value={manual} aria-label="Taklifnoma havolasi" onFocus={e => e.target.select()} className={field} />}
        <p className="text-xs text-ink-muted">Havolani faqat shu oʻquvchiga yuboring. Xabar avtomatik yuborilmaydi.</p>
      </div>}
      <details>
        <summary className="cursor-pointer py-2 font-semibold text-brand-ink">
          {pass ? "Dars vaqtini oʻzgartirish" : "Sinov darsini tasdiqlash"}
        </summary>
        <form className="space-y-3" onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const ok = await send({
            action: "CONFIRM_TRIAL", id: lead.id, teacher: form.get("teacher"),
            date: form.get("date"), time: form.get("time"), duration: Number(form.get("duration")),
          });
          if (ok) { setCopy("idle"); setManual(""); }
        }}>
          <label className="block">Oʻqituvchining taklifnomadagi ismi
            <input className={field} name="teacher" required minLength={2} maxLength={70} defaultValue={pass?.teacher ?? ""} autoComplete="off" />
          </label>
          <label className="block">Kelish sanasi
            <input className={field} name="date" type="date" required defaultValue={local.slice(0,10) || lead.appointmentAt || ""} />
          </label>
          <label className="block">Boshlanish vaqti (Toshkent)
            <input className={field} name="time" type="time" required defaultValue={local.slice(11,16)} />
          </label>
          <label className="block">Dars davomiyligi (daqiqa)
            <input className={field} name="duration" type="number" min={15} max={240} required defaultValue={pass?.duration ?? ""} />
          </label>
          <p className="text-xs text-ink-muted">{pass ? "Qayta tasdiqlasangiz, avvalgi havola bekor boʻladi." : "Faqat kelishilgan vaqtni tasdiqlang."}</p>
          <button type="submit" className={button} disabled={busy}><CalendarCheck className="h-4 w-4" aria-hidden />Tasdiqlash</button>
        </form>
      </details>
    </div>
  );
}
