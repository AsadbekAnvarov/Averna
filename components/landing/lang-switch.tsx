"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import publicTheme from "./public-theme.module.css";
import { LANDING_LANG_COOKIE, LANDING_LANGS, type LandingLang } from "./copy";

const SHORT: Record<LandingLang, string> = { uz: "UZ", ru: "RU", en: "EN" };
const FULL: Record<LandingLang, string> = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };
/** Quick UZ → RU → EN clicks become one page refresh. */
const REFRESH_DELAY_MS = 120;

/**
 * UZ · RU · EN segmented switch. Saves the choice in a cookie and re-renders
 * the server page.
 *
 * The pill follows the click at once (not the slower server round trip), and
 * fast clicks are coalesced into one refresh for the last choice, so a late
 * response for an earlier language can't move the pill back or cut a request.
 */
export function LangSwitch({ current }: { current: LandingLang }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<LandingLang>(current);
  const wanted = useRef<LandingLang>(current);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The server caught up with the last choice. A late page for an earlier click is ignored.
  useEffect(() => {
    if (current === wanted.current) setSelected(current);
  }, [current]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const choose = (lang: LandingLang) => {
    if (lang === wanted.current) return;
    wanted.current = lang;
    setSelected(lang);
    document.cookie = `${LANDING_LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = lang;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      start(() => router.refresh());
    }, REFRESH_DELAY_MS);
  };

  return (
    <div
      role="group"
      aria-label="Language"
      aria-busy={pending || undefined}
      className="inline-flex rounded-full border border-line bg-white/[0.03] p-0.5"
    >
      {LANDING_LANGS.map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          aria-label={FULL[lang]}
          aria-pressed={lang === selected}
          onClick={() => choose(lang)}
          className={cn(
            "av-press min-h-11 min-w-11 rounded-full px-2.5 text-xs font-semibold tracking-wide",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/60",
            lang === selected ? publicTheme.languageActive : "text-ink-muted hover:text-ink"
          )}
        >
          {SHORT[lang]}
        </button>
      ))}
    </div>
  );
}
