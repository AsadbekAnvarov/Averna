"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, CheckCircle2, MapPin, Share2 } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { trialCalendar, trialMap, type TrialCard } from "@/lib/trial-calendar";
import type { LandingLang } from "@/lib/landing-lang";

const copy = {
  uz: {
    locale: "uz-UZ", title: "Birinchi dars", confirmed: "Dars tasdiqlandi", teacher: "Oʻqituvchi",
    zone: "Toshkent vaqti", calendar: "Taqvimga qoʻshish", map: "Xaritada koʻrish", share: "Ulashish",
    unavailable: "Taklifnoma amal qilmaydi. Dars vaqti oʻzgargan yoki dars tugagan boʻlishi mumkin.",
    loading: "Taklifnoma tekshirilmoqda…", contact: "Administratorga yozish", retry: "Qayta tekshirish",
    failed: "Ulanib boʻlmadi. Qayta urinib koʻring.", copied: "Havola nusxalandi", min: "daq.",
  },
  ru: {
    locale: "ru-RU", title: "Первый урок", confirmed: "Запись подтверждена", teacher: "Преподаватель",
    zone: "Время Ташкента", calendar: "Добавить в календарь", map: "Показать на карте", share: "Поделиться",
    unavailable: "Пропуск недоступен. Возможно, урок перенесли или он уже закончился.",
    loading: "Проверяем пропуск…", contact: "Написать администратору", retry: "Проверить снова",
    failed: "Не удалось проверить пропуск. Попробуйте ещё раз.", copied: "Ссылка скопирована", min: "мин",
  },
  en: {
    locale: "en-GB", title: "First lesson", confirmed: "Lesson confirmed", teacher: "Teacher",
    zone: "Tashkent time", calendar: "Add to calendar", map: "Get directions", share: "Share",
    unavailable: "Pass unavailable. Your lesson may have been rescheduled or finished.",
    loading: "Checking your pass…", contact: "Message admissions", retry: "Check again",
    failed: "Could not check the pass. Please try again.", copied: "Link copied", min: "min",
  },
};

const action = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-center text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink";
export function TrialPassCard({ lang }: { lang: LandingLang }) {
  const t = copy[lang];
  const [state, setState] = useState<TrialCard | "loading" | "failed" | "unavailable">("loading");
  const [refresh, setRefresh] = useState(0);
  const [share, setShare] = useState<"idle" | "copied" | "manual">("idle");

  useEffect(() => {
    const reload = () => setRefresh(n => n + 1);
    const visible = () => { if (document.visibilityState === "visible") reload(); };
    window.addEventListener("hashchange", reload);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("hashchange", reload);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  useEffect(() => {
    const token = location.hash.slice(1);
    setShare("idle");
    if (!token) { setState("unavailable"); return; }
    const controller = new AbortController();
    setState("loading");
    fetch("/api/public/trial/pass", {
      method: "POST", cache: "no-store", signal: controller.signal,
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
    }).then(async r => {
      const result = r.ok ? await r.json() as TrialCard : r.status === 404 ? "unavailable" : "failed";
      if (!controller.signal.aborted) setState(result);
    }).catch(() => { if (!controller.signal.aborted) setState("failed"); });
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    if (typeof state === "string") return;
    const left = Date.parse(state.starts) + state.duration * 60_000 - Date.now();
    const timer = window.setTimeout(() => setRefresh(n => n + 1), Math.min(2_000_000_000, Math.max(60_000, left)));
    return () => clearTimeout(timer);
  }, [state]);

  const shareLink = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Averna", url: location.href });
      else { await navigator.clipboard.writeText(location.href); setShare("copied"); }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setShare("manual");
    }
  };

  const zone = { timeZone: "Asia/Tashkent" };
  return <main lang={lang} className="grid min-h-screen place-items-center bg-background px-4 py-10 text-ink">
    <article className="w-full min-w-0 max-w-md overflow-hidden rounded-3xl border border-line-strong bg-surface-raised shadow-xl">
      <div className="flex items-center gap-2 border-b border-line p-5 font-semibold">
        <LogoMark size={30} /> Averna Learning Centre
      </div>
      {typeof state === "string" ? (
        <div className="p-6">
          <p role="status">{t[state]}</p>
          {state !== "loading" && <button className={action + " mt-5 border border-line-strong"} onClick={() => setRefresh(n => n + 1)}>{t.retry}</button>}
        </div>
      ) : (
        <>
          <section className="bg-brand/10 p-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-ink"><CheckCircle2 size={18} aria-hidden />{t.confirmed}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">{t.title}</h1>
            <time dateTime={state.starts} className="mt-6 block">
              <span className="block text-base font-medium">{new Date(state.starts).toLocaleDateString(t.locale, { ...zone, weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
              <span className="mt-1 block text-5xl font-bold tabular-nums">{new Date(state.starts).toLocaleTimeString(t.locale, { ...zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</span>
            </time>
            <p className="mt-1 text-sm text-ink-muted">{t.zone} · {state.duration} {t.min}</p>
            <p className="mt-5 break-words text-sm">{t.teacher}: <strong>{state.teacher}</strong></p>
          </section>
          <div className="space-y-3 border-t border-dashed border-line-strong p-5">
            <a href={"data:text/calendar;charset=utf-8," + encodeURIComponent(trialCalendar(state, t.title))}
              download="Averna.ics" className={action + " bg-brand text-white"}><CalendarPlus size={18} aria-hidden />{t.calendar}</a>
            <a href={trialMap} target="_blank" rel="noopener noreferrer" className={action + " border border-line-strong"}>
              <MapPin size={18} aria-hidden />{t.map}
            </a>
            <button type="button" onClick={() => void shareLink()} className={action + " text-brand-ink"}>
              <Share2 size={18} aria-hidden />{share === "copied" ? t.copied : t.share}
            </button>
            {share === "manual" && <input readOnly aria-label={t.share} value={location.href} onFocus={e => e.target.select()} className="w-full rounded-lg border border-line-strong bg-background p-2" />}
          </div>
        </>
      )}
      <a className={action + " border-t border-line text-ink-muted"} href="https://t.me/avernalcmanager" target="_blank" rel="noopener noreferrer">{t.contact}</a>
    </article>
  </main>;
}
