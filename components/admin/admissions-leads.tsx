"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Check, Copy, Phone, Search } from "lucide-react";
import type { AdminLeads } from "@/lib/admin-leads";
import { TrialConfirmation } from "./trial-confirmation";

import { LeadWorkflow } from "./lead-workflow";

const NAMES = {
  ALL: "Barchasi",
  NEW: "Yangi",
  CONTACTED: "Bogʻlanildi",
  SCHEDULED: "Tasdiqlandi",
  TRIAL: "Darsga keldi",
  CHECK: "Tekshirish kerak",
  ENROLLED: "Qabul qilingan",
  LOST: "Yopilgan",
};

const BADGE_TONE: Record<string, string> = {
  NEW: "border-averna-neon/40 bg-averna-neon/15 text-averna-neon",
  CONTACTED: "border-sky-400/40 bg-sky-400/15 text-sky-300",
  CHECK: "border-amber-400/40 bg-amber-400/15 text-amber-300",
  SCHEDULED: "border-averna-cyan/40 bg-averna-cyan/15 text-averna-cyan",
  TRIAL: "border-amber-400/40 bg-amber-400/15 text-amber-300",
  ENROLLED: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  LOST: "border-white/15 bg-white/5 text-gray-400",
};

const FIELD =
  "min-h-[44px] w-full rounded-xl border border-white/15 bg-surface-well px-3 py-2 text-sm text-white placeholder:text-gray-400 focus:border-averna-neon/50 focus:outline-none";
const PRIMARY_BTN =
  "inline-flex min-h-[44px] items-center justify-center rounded-xl bg-averna-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-averna-light disabled:opacity-50";

/**
 * Admissions & trial-lesson CRM panel for the Uzbek-speaking administrator.
 * Surfaces incoming #trial website leads clearly with status filter tabs,
 * server-side search, one-tap phone call and one-tap copy.
 */
export function AdmissionsLeads({ initial }: { initial: AdminLeads }) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState(initial.filters.q);
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const retry = useRef<{ body: Record<string, unknown>; signature: string } | null>(null);
  const locked = useRef(false);

  async function refresh(filters = data.filters) {
    const r = data.focus
      ? await fetch("/api/admin/leads?lead=" + encodeURIComponent(data.focus), { cache: "no-store" })
      : await fetch("/api/admin/leads", {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SEARCH_LEADS", ...filters }),
      });
    const updated = await r.json();
    if (!r.ok) throw new Error(updated.error || "Qabul roʻyxatini yangilab boʻlmadi.");
    setData(updated as AdminLeads);
  }

  async function search(filters: AdminLeads["filters"]) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(null);
    try { await refresh(filters); }
    catch (e) { setError(e instanceof Error ? e.message : "Qayta urinib koʻring."); }
    finally { locked.current = false; setBusy(false); }
  }

  async function send(body: Record<string, unknown>) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body.action === "ADD_LEAD" ? body : {
          ...body, version: data.leads.find(l => l.id === body.id)?.version,
        }),
      });
      const x = await r.json();
      if (!r.ok) throw new Error(x.error || "Saqlash tasdiqlanmadi.");
      if (!data.focus) setConfirmed(body.action === "CONFIRM_TRIAL" && typeof body.id === "string" ? body.id : null);
      try { await refresh(); }
      catch { setError("Oʻzgarish saqlandi, lekin roʻyxat yangilanmadi. Sahifani yangilang."); }
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Qayta urinib koʻring.");
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const copyPhone = async (id: string, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="space-y-5">
      <section className="glass rounded-2xl border border-white/10 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Qabul va sinov darslari</h2>
            <p className="mt-1 text-sm text-gray-400">
              Faqat tekshirilgan bosqichni belgilang. Avtomatik xabar yuborilmaydi.
            </p>
          </div>
        </div>

        {!data.focus && <>
          <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={e => {
            e.preventDefault();
            void search({ ...data.filters, q: draft.trim(), page: 1 });
          }}>
            <label className="min-w-0 flex-1 basis-40 text-sm text-gray-300">
              Ism yoki telefon
              <input type="search" value={draft} maxLength={100} onChange={e => setDraft(e.target.value)}
                disabled={busy} className={FIELD + " mt-1"} />
            </label>
            <label className="min-w-0 flex-1 basis-32 text-sm text-gray-300">
              Ariza bosqichi
              <select value={data.filters.stage} disabled={busy} className={FIELD + " mt-1"} onChange={e =>
                void search({ ...data.filters, stage: e.target.value as AdminLeads["filters"]["stage"], q: draft.trim(), page: 1 })}>
                {Object.entries(NAMES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </label>
            <button type="submit" className={PRIMARY_BTN + " gap-2"} disabled={busy}>
              <Search className="h-4 w-4" aria-hidden /> Qidirish
            </button>
          </form>
          <p role="status" className="mt-3 text-sm text-gray-300">
            {busy ? "Yuklanmoqda…" : data.matched + " ta mos ariza · " + data.filters.page + " / " + data.pages + "-sahifa"}
          </p>
        </>}

        {confirmed && <p className="mt-3 text-sm text-brand-ink" role="status">
          Sinov darsi tasdiqlandi.{" "}
          <Link className="inline-flex min-h-11 items-center font-semibold underline" prefetch={false}
            href={"/admin/operations?lead=" + encodeURIComponent(confirmed)}>Taklifnoma kartasini ochish</Link>
        </p>}

        {/* Lead cards */}
        <div className={data.focus ? "mt-4" : "mt-4 grid gap-3 sm:grid-cols-2"}>
          {data.leads.map((l) => {
            const fromWebsite = Boolean(l.note?.toLowerCase().includes("bosh sahifa") || l.note?.toLowerCase().includes("sinov darsi"));
            const cleanTel = l.phone.replace(/[^\d+]/g, "");
            return (
              <article
                key={l.id}
                className={`min-w-0 rounded-xl border p-4 transition-colors ${
                  l.stage === "NEW" ? "border-averna-neon/35 bg-averna-neon/[0.04]" : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-white">{l.fullName}</h3>
                    <p className="mt-0.5 text-xs text-gray-400">{l.groupName || "Guruh belgilanmagan"}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1">
                    {fromWebsite && (
                      <span className="rounded-full border border-averna-neon/35 bg-averna-neon/10 px-2 py-0.5 text-[10px] font-semibold text-averna-neon">
                        Saytdan
                      </span>
                    )}
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${BADGE_TONE[l.stage] ?? BADGE_TONE.NEW}`}>
                      {NAMES[l.stage] ?? l.status}
                    </span>
                  </div>
                </div>

                {/* One-tap phone + copy */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${cleanTel}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-averna-neon/30 bg-averna-neon/10 px-2.5 text-xs font-semibold text-averna-neon hover:bg-averna-neon/20"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden />
                    {l.phone}
                  </a>
                  <button
                    type="button"
                    onClick={() => void copyPhone(l.id, l.phone)}
                    aria-label={`${l.fullName} telefonini nusxalash`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-xs text-gray-300 hover:text-white"
                  >
                    {copiedId === l.id ? <Check className="h-3.5 w-3.5 text-averna-neon" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === l.id ? "Nusxalandi" : "Nusxalash"}
                  </button>
                </div>

                {l.appointmentAt && (
                  <p className="mt-2 text-xs text-gray-300">Kelish sanasi: {l.appointmentAt}</p>
                )}
                {l.note && <p className="mt-2 break-words text-xs leading-relaxed text-gray-400">{l.note}</p>}

                <LeadWorkflow key={l.version} lead={l} owners={data.owners} busy={busy} send={send} />
                <TrialConfirmation key={l.pass?.token ?? "pending"} lead={l} busy={busy} send={send} />
              </article>
            );
          })}
        </div>

        {!busy && !data.leads.length && (
          <p className="mt-4 rounded-xl border border-white/10 p-4 text-center text-sm text-gray-400">
            {data.filters.stage === "ALL" && !data.filters.q ? "Hozircha ariza yoʻq." : "Bu filtr boʻyicha ariza topilmadi."}
          </p>
        )}
        {!data.focus && data.pages > 1 && (
          <nav className="mt-4 flex flex-wrap gap-2" aria-label="Arizalar sahifalari">
            <button type="button" className={PRIMARY_BTN} disabled={busy || data.filters.page <= 1}
              onClick={() => void search({ ...data.filters, page: data.filters.page - 1 })}>Oldingi</button>
            <button type="button" className={PRIMARY_BTN} disabled={busy || data.filters.page >= data.pages}
              onClick={() => void search({ ...data.filters, page: data.filters.page + 1 })}>Keyingi</button>
          </nav>
        )}
      </section>

      {!data.focus && <section className="glass rounded-2xl border border-white/10 p-4 sm:p-5">
        <h2 className="text-lg font-bold text-white">Yangi lid qoʻshish</h2>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (locked.current) return;
            const form = e.currentTarget;
            const f = new FormData(form);
            const body = {
              action: "ADD_LEAD",
              fullName: String(f.get("fullName") || ""),
              phone: String(f.get("phone") || ""),
              groupName: String(f.get("groupName") || ""),
              appointmentDate: String(f.get("appointmentDate") || ""),
              note: String(f.get("note") || ""),
            };
            const signature = JSON.stringify(body);
            const command = retry.current?.signature === signature ? retry.current.body : { ...body, id: crypto.randomUUID() };
            retry.current = { body: command, signature };
            if (await send(command)) {
              retry.current = null;
              form.reset();
            }
          }}
        >
          {(
            [
              ["Ism-familiya", "fullName", "text", 250, true],
              ["Telefon", "phone", "tel", 80, true],
              ["Guruh / qiziqish", "groupName", "text", 250, false],
              ["Kelish sanasi", "appointmentDate", "date", undefined, false],
              ["Izoh", "note", "text", 2000, false],
            ] as const
          ).map(([label, name, type, max, required]) => (
            <label key={name} className="text-xs font-medium text-gray-300">
              {label}
              <input
                className={FIELD + " mt-1"}
                name={name}
                type={type}
                maxLength={max}
                required={required}
                disabled={busy}
              />
            </label>
          ))}
          <button className={PRIMARY_BTN + " sm:self-end"} disabled={busy}>
            {busy ? "Saqlanmoqda…" : "Lidni saqlash"}
          </button>
        </form>
      </section>}

      {error && (
        <p role="alert" className="sticky bottom-5 z-20 rounded-xl border border-red-400/35 bg-surface-well p-4 text-sm text-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
