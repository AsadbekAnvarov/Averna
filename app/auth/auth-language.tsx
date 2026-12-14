import { LANDING_LANGS, type LandingLang } from "@/lib/landing-lang";
import publicTheme from "@/components/landing/public-theme.module.css";

const names: Record<LandingLang, string> = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };

export function AuthLanguage({ current, onChange }: { current: LandingLang; onChange: (lang: LandingLang) => void }) {
  return (
    <div className="mb-4 flex justify-end">
      <div role="group" aria-label="Language" className="inline-flex items-center rounded-full border border-line p-0.5">
        {LANDING_LANGS.map((lang) => (
          <button
            key={lang}
            lang={lang}
            type="button"
            aria-label={names[lang]}
            aria-pressed={current === lang}
            className={`av-press min-h-11 min-w-11 rounded-full px-2.5 text-xs font-semibold uppercase text-ink-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink ${current === lang ? publicTheme.languageActive : ""}`}
            onClick={() => onChange(lang)}
          >
            {lang}
          </button>
        ))}
      </div>
    </div>
  );
}
