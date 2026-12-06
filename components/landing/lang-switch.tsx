"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { LANDING_LANG_COOKIE, LANDING_LANGS, type LandingLang } from "./copy";

const SHORT: Record<LandingLang, string> = { uz: "UZ", ru: "RU", en: "EN" };
const FULL: Record<LandingLang, string> = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };

/** UZ · RU · EN segmented switch. Saves the choice in a cookie and re-renders the server page. */
export function LangSwitch({ current }: { current: LandingLang }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const choose = (lang: LandingLang) => {
    if (lang === current) return;
    document.cookie = `${LANDING_LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
    start(() => router.refresh());
  };

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn("inline-flex rounded-full border border-line bg-white/[0.03] p-0.5", pending && "opacity-70")}
    >
      {LANDING_LANGS.map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          aria-label={FULL[lang]}
          aria-pressed={lang === current}
          onClick={() => choose(lang)}
          className={cn(
            "min-h-9 min-w-10 rounded-full px-2.5 text-xs font-semibold tracking-wide transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/60",
            lang === current ? "bg-brand text-white" : "text-ink-muted hover:text-ink"
          )}
        >
          {SHORT[lang]}
        </button>
      ))}
    </div>
  );
}
