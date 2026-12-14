"use client";

import { useEffect, useState } from "react";
import { matchesTrialGroup, trialLevels, type TrialGroup } from "@/lib/trial-options";
import type { LandingLang } from "@/lib/landing-lang";

const copy = {
  uz: {
    title: "Guruh va jadvalni tanlash", optional: "ixtiyoriy", level: "Ingliz tili darajasi", unsure: "Bilmayman",
    days: "Qaysi kunlar sizga qulay?", week: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
    groups: "Mos guruhlar · Toshkent vaqti", loading: "Jadval tekshirilmoqda…",
    empty: "Hozircha mos jadval eʼlon qilinmagan. Tanlovingizni administratorga yuborishingiz mumkin.",
    wait: "Kutish roʻyxati", ask: "Jadvalimga mos guruhni kutaman",
    noGuarantee: "Bu ariza. Joy va dars vaqtini administrator tasdiqlaydi.",
  },
  ru: {
    title: "Подобрать группу", optional: "необязательно", level: "Уровень английского", unsure: "Пока не знаю",
    days: "В какие дни вам удобно?", week: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    groups: "Подходящие группы · время Ташкента", loading: "Проверяем расписание…",
    empty: "Подходящих групп в открытом расписании пока нет. Можно отправить свои пожелания администратору.",
    wait: "Лист ожидания", ask: "Подожду группу с таким расписанием",
    noGuarantee: "Это заявка. Место и время урока подтвердит администратор.",
  },
  en: {
    title: "Find a group", optional: "optional", level: "English level", unsure: "Not sure yet",
    days: "Which days work for you?", week: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    groups: "Matching groups · Tashkent time", loading: "Checking the timetable…",
    empty: "No matching groups are published yet. You can still send us your preferred schedule.",
    wait: "Waiting list", ask: "Join the waiting list for my schedule",
    noGuarantee: "This is a request. Admissions will confirm the place and lesson time.",
  },
};

export function TrialChoices({ lang, time }: { lang: LandingLang; time: string }) {
  const t = copy[lang];
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState("");
  const [days, setDays] = useState<number[]>([]);
  const [groups, setGroups] = useState<TrialGroup[] | null>(null);
  const [selected, setSelected] = useState("");
  useEffect(() => {
    if (!open || groups !== null) return;
    const controller = new AbortController();
    fetch("/api/public/trial/groups", { signal: controller.signal })
      .then(r => r.ok ? r.json() : { groups: [] })
      .then(data => { if (!controller.signal.aborted) setGroups(Array.isArray(data.groups) ? data.groups : []); })
      .catch(() => { if (!controller.signal.aborted) setGroups([]); });
    return () => controller.abort();
  }, [open, groups]);
  const matches = groups?.filter(g => matchesTrialGroup(g, level, days, time)) ?? [];
  const chosen = matches.find(g => selected === g.code);
  return (
    <div className="space-y-2">
      <details onToggle={e => setOpen(e.currentTarget.open)} className="rounded-xl border border-line-strong p-3 text-sm text-ink">
        <summary className="cursor-pointer py-2 font-semibold">{t.title} <span className="font-normal text-ink-muted">· {t.optional}</span></summary>
        <div className="mt-2 space-y-4">
          <label className="block font-medium">{t.level}
            <select name="level" value={level} onChange={e => { setLevel(e.target.value); setSelected(""); }}
              className="mt-1.5 block min-h-11 w-full rounded-lg border border-line-strong bg-background px-3 text-base text-ink">
              <option value="">{t.unsure}</option>
              {trialLevels.map(l => <option key={l}>{l}</option>)}
            </select>
          </label>
          <fieldset>
            <legend className="font-medium">{t.days}</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {t.week.map((label, index) => {
                const n = index + 1;
                const active = days.includes(n);
                return <button key={n} type="button" aria-pressed={active}
                  onClick={() => { setDays(active ? days.filter(d => d !== n) : [...days, n]); setSelected(""); }}
                  className={`min-h-11 min-w-11 rounded-lg border text-center font-medium ${active ? "border-brand-ink bg-brand/15 text-brand-ink" : "border-line-strong"}`}>
                  {label}
                </button>;
              })}
              {days.map(d => <input key={d} name="days" value={d} type="hidden" />)}
            </div>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="font-medium">{t.groups}</legend>
            <p aria-live="polite" className="text-sm text-ink-muted">
              {groups === null ? t.loading : !matches.length ? t.empty : ""}
            </p>
            {matches.map(group => (
              <label key={group.code} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line-strong p-3">
                <input type="radio" name="groupChoice" value={group.code} checked={chosen?.code === group.code}
                  onChange={() => setSelected(group.code)} className="mt-1 h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">
                  <strong className="block">{group.name} · {group.level}</strong>
                  <span className="block">{group.days.map(d => t.week[d - 1]).join(", ")} · {group.time}</span>
                  <span className="block text-ink-soft">{group.teacher}</span>
                  {group.availability === "waitlist" && <span className="block font-semibold text-brand-ink">{t.wait}</span>}
                </span>
              </label>
            ))}
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" name="waitlist" className="h-4 w-4 shrink-0" checked={selected === "_wait"}
                onChange={e => setSelected(e.target.checked ? "_wait" : "")} />
              {t.ask}
            </label>
            {chosen && <input type="hidden" name="groupCode" value={chosen.code}/>}
          </fieldset>
        </div>
      </details>
      <p className="text-xs leading-relaxed text-ink-muted">{t.noGuarantee}</p>
    </div>
  );
}
