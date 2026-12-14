"use client";

import { useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";

const groups = [
  { id: "display", label: "Display", detail: "Theme, text size and site language", aliases: "dark light appearance English русский язык тема размер экран Oʻzbek til rang matn" },
  { id: "reading-comfort", label: "Reading comfort", detail: "Font, spacing, contrast and ruler", aliases: "accessible dyslexia line readable шрифт интервал чтение линейка контраст shrift o‘qish" },
  { id: "hints", label: "Native-language hints", detail: "Uzbek or Russian exam hints", aliases: "translations explain русский перевод подсказки til tarjima Oʻzbek" },
  { id: "account", label: "Account", detail: "Edit profile and view notifications", aliases: "name avatar photo alerts browser allow permission email профиль аккаунт уведомления profil bildirishnoma" },
  { id: "telegram", label: "Telegram", detail: "Connect your account and choose alerts", aliases: "bot notifications homework reminders телеграм бот уведомления xabar" },
  { id: "effects", label: "Comfort & effects", detail: "Focus mode, seasonal effects and ambiance", aliases: "decorations time of day motion фокус эффекты diqqat" },
  { id: "sound", label: "Sound", detail: "Volume, interface sounds and ambient music", aliases: "notifications chime audio mute play pause piano rain ocean background звук музыка громкость тишина пауза шум дождь пианино ovoz musiqa toʻxtatish yomgʻir" },
];

const normalize = (s: string) => s.toLowerCase().replace(/['‘’ʻ`]/g, "").trim();

/** Matches public setting labels only. No account data or queries leave the device. */
export function SettingsFinder({ isStudent }: { isStudent: boolean }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const term = normalize(query);
  const matches = term ? groups
    .filter((g) => g.id !== "hints" || isStudent)
    .map((g) => g.id === "account" && isStudent
      ? { ...g, detail: "Profile, notifications and offline library", aliases: g.aliases + " downloads офлайн yuklash" }
      : g)
    .filter((g) => {
      const index = normalize([g.label, g.detail, g.aliases].join(" "));
      return term.split(/\s+/).every((word) => index.includes(word));
    }) : [];

  const jump = (id: string) => {
    const section = document.getElementById(id);
    const heading = section?.querySelector<HTMLButtonElement>("h2 button");
    if (!section || !heading) return;
    setQuery("");
    heading.focus({ preventScroll: true });
    if (window.location.hash !== "#" + id) {
      // SettingsGroup opens on hashchange, including when Back / Forward is used.
      window.location.hash = id;
    } else {
      // Selecting the current fragment again does not fire a hashchange.
      if (heading.getAttribute("aria-expanded") === "false") heading.click();
      section.scrollIntoView?.({ block: "start" });
    }
  };

  return (
    <form
      role="search"
      aria-label="Find a setting"
      onSubmit={(event) => { event.preventDefault(); if (matches[0]) jump(matches[0].id); }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && query) {
          event.preventDefault();
          setQuery("");
          input.current?.focus();
        }
      }}
      className="mb-4 min-w-0 lg:mb-5"
    >
      <div className="flex min-h-12 items-center rounded-xl border border-line-strong bg-surface-raised px-3 shadow-sm focus-within:border-brand-ink focus-within:ring-2 focus-within:ring-brand-ink/20">
        <Search className="mr-2.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
        <input
          ref={input}
          type="search"
          aria-label="Search settings"
          placeholder="Search settings"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          className="min-h-11 w-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => { setQuery(""); input.current?.focus(); }}
            className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-brand-ink"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      <p role="status" aria-atomic="true" className={!term || matches.length ? "sr-only" : "mt-2 px-1 text-sm text-ink-muted"}>
        {!term ? null : matches.length ? `${matches.length} matching ${matches.length === 1 ? "section" : "sections"}. Press Enter to open the first.` : "No settings found. Try “theme”, “Telegram” or “sound”."}
      </p>
      {matches.length > 0 && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-raised">
          {matches.map((group) => (
            <li key={group.id}>
              <button
                type="button"
                onClick={() => jump(group.id)}
                className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-ink"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{group.label}</span>
                  <span className="block text-xs leading-5 text-ink-muted">{group.detail}</span>
                </span>
                <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-brand-ink" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
