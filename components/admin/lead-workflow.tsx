"use client";

import type { AdminLeads } from "@/lib/admin-leads";

type Lead = AdminLeads["leads"][number];
type Props = {
  lead: Lead;
  owners: AdminLeads["owners"];
  busy: boolean;
  send: (body: Record<string, unknown>) => Promise<boolean>;
};

export function stage(lead: Lead) {
  if (lead.status === "NEW" && lead.progress.contactedAt) return "CONTACTED";
  if (lead.status === "TRIAL" && !lead.progress.attendedAt) return "CHECK";
  if (lead.status === "SCHEDULED" && !lead.trialEnd) return "CHECK";
  return lead.status;
}

const button = "inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong px-3 py-2 text-sm font-semibold text-brand-ink hover:bg-brand/10 disabled:opacity-50";
const input = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line-strong bg-background px-2 py-2 text-base text-ink";
const local = (iso: string) => new Date(Date.parse(iso) + 5 * 3600_000).toISOString().slice(0,16).replace("T", " ");

export function LeadWorkflow({ lead, owners, busy, send }: Props) {
  const p = lead.progress;
  const owner = owners.find(o => o.id === p.ownerId);
  const next = p.followUpAt ? local(p.followUpAt) : "";
  const open = ["NEW", "SCHEDULED", "TRIAL"].includes(lead.status);
  const update = (status: string, prompt: string) => {
    if (window.confirm(prompt)) void send({ action: "UPDATE_LEAD", id: lead.id, status });
  };
  return <div className="mt-3 space-y-3 border-t border-line pt-3 text-sm text-ink">
    {open && <>
      <div className="text-xs leading-relaxed text-ink-muted">
        <p>Masʼul: {owner ? owner.name || owner.username || "Admin" : p.ownerId ? "Qayta tanlash kerak" : "Belgilanmagan"}</p>
        {next && <p className="font-semibold text-ink">Keyingi aloqa: {next} · Toshkent</p>}
        {stage(lead) === "CHECK" && <p className="mt-1 text-amber-300">Eski yozuv. {lead.status === "TRIAL" ? "Darsga kelganini tekshiring." : "Sinov vaqti tasdiqlanmagan."}</p>}
        {lead.trialEnd && lead.canAttend && <p>Dars vaqti tugagan. Kelganini tekshiring.</p>}
      </div>
      <details>
        <summary className="cursor-pointer py-1 font-semibold text-brand-ink">Masʼul va keyingi aloqa</summary>
        <form className="mt-2 space-y-2" onSubmit={async e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          await send({
            action: "PLAN_LEAD", id: lead.id, ownerId: data.get("ownerId") || null,
            date: data.get("date") || null, time: data.get("time") || null,
          });
        }}>
          <label className="block">Masʼul admin
            <select name="ownerId" className={input} defaultValue={owner?.id ?? ""}>
              <option value="">Belgilanmagan</option>
              {owners.map(o => <option key={o.id} value={o.id}>{o.name || "Admin"}{o.username ? " · @" + o.username : ""}</option>)}
            </select>
          </label>
          <div className="grid gap-2 xl:grid-cols-2">
            <label className="min-w-0">Aloqa sanasi<input type="date" name="date" className={input} defaultValue={next.slice(0,10)} /></label>
            <label className="min-w-0">Vaqt · Toshkent<input type="time" name="time" className={input} defaultValue={next.slice(11)} /></label>
          </div>
          <p className="text-xs text-ink-muted">Eslatma uchun masʼul, sana va vaqtni tanlang. Eslatmani olib tashlash uchun ikkala vaqt maydonini tozalang. Xabar yuborilmaydi.</p>
          <button type="submit" className={button} disabled={busy}>Rejani saqlash</button>
        </form>
      </details>
    </>}
    {(p.contactedAt || p.confirmedAt || p.attendedAt || p.enrolledAt) && <details className="text-xs text-ink-muted">
      <summary className="cursor-pointer py-2">Belgilangan vaqtlar · Toshkent</summary>
      {p.contactedAt && <p>Aloqa: {local(p.contactedAt)}</p>}
      {p.confirmedAt && <p>Tasdiq: {local(p.confirmedAt)}</p>}
      {p.attendedAt && <p>Qatnashuv qaydi: {local(p.attendedAt)}</p>}
      {p.enrolledAt && <p>Qabul: {local(p.enrolledAt)}</p>}
    </details>}
    <div className="flex flex-wrap gap-2">
      {stage(lead) === "NEW" && <button className={button} disabled={busy} type="button" onClick={() => {
        if (window.confirm("Oʻquvchi bilan aloqa oʻrnatilganini tasdiqlaysizmi?")) void send({ action: "CONTACT_LEAD", id: lead.id });
      }}>Bogʻlandim</button>}
      {lead.canAttend && <button className={button} disabled={busy} type="button" onClick={() => update("TRIAL", "Oʻquvchi sinov darsida qatnashganini tasdiqlaysizmi?")}>Darsga keldi</button>}
      {stage(lead) === "TRIAL" && <button className={button} disabled={busy} type="button" onClick={() => update("ENROLLED", "Qabul qilinganini tasdiqlaysizmi? Saytda hisob yoki toʻlov yaratilmaydi.")}>Qabul qilindi</button>}
      {open && <button className={button} disabled={busy} type="button" onClick={() => update("LOST", "Arizani yopasizmi? Taklifnoma va eslatma bekor qilinadi.")}>Arizani yopish</button>}
      {lead.status === "LOST" && <button className={button} disabled={busy} type="button" onClick={() => update("NEW", "Yangi qabul jarayonini boshlaysizmi? Avvalgi taklifnoma qayta ochilmaydi.")}>Qayta ochish</button>}
    </div>
  </div>;
}
