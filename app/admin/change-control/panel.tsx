"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowRightLeft, CalendarClock, RotateCcw, ShieldCheck } from "lucide-react";
import type { GroupChoice, JournalEntry, Preview, Proposal, StudentChoice } from "@/lib/change-control/contracts";

const box = "av-panel min-w-0 rounded-2xl border border-line p-4 sm:p-6";
const field = "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-line-strong bg-background px-3 py-2 text-base text-ink";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong px-4 py-2 text-sm font-medium hover:bg-brand/10 disabled:opacity-50";
const errors: Record<string, string> = {
  same: "Oʻzgarish yoʻq. Boshqa guruh yoki vaqtni tanlang.",
  time: "Yangi vaqtni tekshiring. Dars bir kun ichida tugashi kerak.",
  schedule: "Jadvalda hafta kunlari, boshlanish va tugash vaqti aniq boʻlishi kerak.",
  inactive: "Oʻquvchi faol emas yoki guruhga biriktirilmagan.",
  no_lesson: "Tanlangan sanada bu guruhning muntazam darsi yoʻq.",
  window: "Ikkala vaqt ham kelgusi 90 kun ichida boʻlishi kerak.",
  stale: "Maʼlumot oʻzgargan yoki tasdiqlash muddati tugagan. Yangidan tekshiring.",
  forbidden: "Amal uchun administrator huquqi talab qilinadi.",
  limit: "Tekshiriladigan jadval juda katta. Oʻzgartirish bloklandi.",
  outdated_schedule: "Oldingi koʻchirishdan keyin haftalik jadval yoki oʻqituvchi oʻzgargan. Jadvalni tekshiring.",
  unavailable: "Hozir tekshirib boʻlmadi. Yana urinishdan oldin sahifani yangilang.",
};

type Props = {
  source: string; selected: string; groups: GroupChoice[]; students: StudentChoice[];
  events: JournalEntry[]; enabled: boolean;
};

export function ChangePanel({ source, selected, groups, students, events, enabled }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"transfer" | "lesson">("transfer");
  const [group, setGroup] = useState(source);
  const [chosenGroup, setChosenGroup] = useState(source);
  const [preview, setPreview] = useState<{ request: Proposal; card: Preview } | null>(null);
  const [ack, setAck] = useState(false);
  const [notice, setNotice] = useState("");
  const result = useRef<HTMLDivElement>(null);
  const options = groups.map(g => <option key={g.id} value={g.id}>{g.name} · {g.teacher}</option>);
  const disabled = busy || !!preview;
  useEffect(() => {
    if (notice || preview) result.current?.focus();
  }, [notice, preview]);

  async function submit(request: Proposal, token?: string) {
    if (busy || (token && !ack)) return;
    setNotice("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/change-control", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(token
          ? { intent: "confirm", proposal: request, token, acknowledged: ack }
          : { intent: "preview", proposal: request }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPreview(null);
        setNotice(errors[data.error] || "Tanlangan maʼlumotlarni tekshiring.");
      } else if (data.saved) {
        setPreview(null);
        setNotice("Oʻzgarish jurnalga saqlandi. Bildirishnoma yuborilmadi.");
        router.refresh();
      } else if (data.preview) {
        setPreview({ request, card: data.preview });
      }
    } catch {
      setPreview(null);
      setNotice("Javob olinmadi. Amalni takrorlashdan oldin jurnalni yangilang.");
    } finally { setAck(false); setBusy(false); }
  }

  return <>
    <section className={box + " space-y-4"}>
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" disabled={disabled} aria-pressed={mode === "transfer"} className={button + " aria-pressed:bg-brand/15 aria-pressed:text-brand-ink"}
          onClick={() => { setMode("transfer"); setNotice(""); }}><ArrowRightLeft size={16} />Guruhni almashtirish</button>
        <button type="button" disabled={disabled} aria-pressed={mode === "lesson"} className={button + " aria-pressed:bg-brand/15 aria-pressed:text-brand-ink"}
          onClick={() => { setMode("lesson"); setNotice(""); }}><CalendarClock size={16} />Bitta darsni koʻchirish</button>
      </div>
      <fieldset className="min-w-0 space-y-4 text-sm" disabled={disabled}>
        {mode === "transfer" ? <>
          <form className="grid items-end gap-3 sm:grid-cols-[1fr_auto]" action="/admin/change-control" method="get">
            <label className="min-w-0">Hozirgi guruh
              <select name="group" key={source} className={field} value={chosenGroup} onChange={e => setChosenGroup(e.target.value)} required>
                <option value="">Guruhni tanlang</option>{options}
              </select>
            </label>
            <button className={button}>Oʻquvchilarni ochish</button>
          </form>
          {source && chosenGroup === source && <form className="space-y-4" onSubmit={e => {
            e.preventDefault(); const data = new FormData(e.currentTarget);
            void submit({ kind: "transfer", studentId: String(data.get("student")), fromId: source, toId: String(data.get("destination")) });
          }}>
            <p className="text-ink-muted">Faol hisoblar · {groups.find(g => g.id === source)?.name || "Tanlangan guruh"} ({students.length})</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="min-w-0">Oʻquvchi
                <select className={field} name="student" defaultValue={selected} required>
                  <option value="">Oʻquvchini tanlang</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.name} · #{s.id.slice(-6)}</option>)}
                </select>
              </label>
              <label className="min-w-0">Yangi guruh
                <select className={field} name="destination" required defaultValue=""><option value="">Guruhni tanlang</option>
                  {groups.filter(g => g.id !== source).map(g => <option key={g.id} value={g.id}>{g.name} · {g.teacher}</option>)}
                </select>
              </label>
            </div>
            <button className={button} disabled={!students.length}>Oʻtkazishni tekshirish <ArrowRight size={16} /></button>
          </form>}
        </> : <form className="space-y-4" onSubmit={e => {
          e.preventDefault(); const data = new FormData(e.currentTarget);
          void submit({ kind: "lesson", groupId: group, day: String(data.get("day")), nextDay: String(data.get("nextDay")), nextTime: String(data.get("nextTime")) });
        }}>
          {!enabled && <p className="rounded-xl bg-brand/10 p-3">Hozir faqat jadvalni tekshirish mumkin. Saqlash yoqilmagan.</p>}
          <label className="block">Guruh
            <select className={field} value={group} required onChange={e => setGroup(e.target.value)}>
              <option value="">Guruhni tanlang</option>{options}
            </select>
          </label>
          <p className="break-words text-ink-soft">Jadval: {groups.find(g => g.id === group)?.schedule || "—"}</p>
          <p className="text-ink-muted">Masalan: Dush, Chor, Jum · 18:00–20:00. Davomiylik oʻzgarmaydi. Faqat kelgusi 90 kun.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="min-w-0">Dars sanasi<input className={field} type="date" name="day" required /></label>
            <label className="min-w-0">Yangi sana<input className={field} type="date" name="nextDay" required /></label>
            <label className="min-w-0">Yangi vaqt<input className={field} type="time" name="nextTime" required /></label>
          </div>
          <button className={button}>Vaqtni tekshirish <ArrowRight size={16} /></button>
        </form>}
      </fieldset>
      <div ref={result} tabIndex={-1} className="outline-none" aria-live="polite">
        {busy && <p role="status">Tekshirilmoqda…</p>}
        {notice && <p role="status" className="rounded-xl bg-brand/10 p-3 text-sm">{notice}</p>}
        {preview && <section className="space-y-4 rounded-xl border border-brand-ink/40 p-4">
          <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="shrink-0 text-brand-ink" size={18} />{preview.card.title}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[["Hozir", preview.card.before], ["Keyin", preview.card.after]].map(([title, text]) =>
              <div key={title} className="min-w-0 break-words rounded-xl bg-brand/5 p-3"><p className="text-xs text-ink-muted">{title}</p>{text}</div>)}
          </div>
          <p className="text-sm text-ink-soft">{preview.card.effect}</p>
          {preview.card.blockers.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">
            {preview.card.blockers.map(b => <li key={b}>{b}</li>)}
          </ul>}
          {preview.card.token && <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5 shrink-0" checked={ack} disabled={busy} onChange={e => setAck(e.target.checked)} />
            {preview.request.kind === "lesson" ? "Xonani alohida tekshirdim. " : "Oʻzgarishni tekshirdim. "}Avtomatik xabar yuborilmaydi.
          </label>}
          <div className="flex flex-wrap gap-3">
            {preview.card.token && <button type="button" className={button + " bg-brand/15 text-brand-ink"} disabled={!ack || busy}
              onClick={() => void submit(preview.request, preview.card.token!)}>Tasdiqlash</button>}
            <button type="button" className={button} disabled={busy} onClick={() => { setPreview(null); setAck(false); }}>Bekor qilish</button>
          </div>
        </section>}
      </div>
      <p className="text-xs text-ink-muted">Tekshiruv 5 daqiqa amal qiladi. Avtomatik xabar yuborilmaydi.</p>
    </section>
    <section className={box}>
      <h2 className="font-semibold">Soʻnggi amallar</h2>
      <p className="my-2 text-sm text-ink-muted">Qabul, guruh va darslar boʻyicha oxirgi 40 amal. Guruhga qaytarish faqat yozuvlar oʻzgarmagan boʻlsa mumkin.</p>
      {!events.length && <p className="py-3 text-sm">Hozircha bu turdagi amallar yoʻq.</p>}
      <ol className="divide-y divide-line">
        {events.map(event => <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="min-w-0 break-words text-sm">
            <p className="font-medium text-ink">{event.action}</p>
            {event.summary && <p className="mt-1 text-ink-soft">{event.summary}</p>}
            <p className="mt-1 text-xs text-ink-muted">{event.actor} · {event.date}</p>
          </div>
          {event.reversible && <button className={button} disabled={disabled} type="button"
            onClick={() => void submit({ kind: "undo", eventId: event.id })}><RotateCcw size={15} />Qaytarishni tekshirish</button>}
        </li>)}
      </ol>
    </section>
  </>;
}
