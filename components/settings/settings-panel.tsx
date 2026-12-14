"use client";

import { AMBIANCE_KEY, SEASONAL_KEY, decorOn } from "@/components/dashboard/decor-prefs";
import { useEffect, useId, useState, type ReactNode } from "react";
import { signOut } from "next-auth/react";
import {
  Check, Eye, EyeOff, Type, Snowflake, LogOut, Volume2, Music, Moon, Sun, Palette, Sparkles, Play, Pause, Headphones,
  Glasses, AlignJustify, Contrast, Ruler, Languages, BookOpenText,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
import { useSound } from "@/components/audio/sound-provider";
import { UI_PACKS, SCENES, SOUND_ROOT } from "@/components/audio/sound-library";
import { useComfortPrefs } from "@/components/comfort/use-comfort-prefs";
import { primeStudentLevel } from "@/components/l1/use-l1";
import { SettingsGroup } from "@/components/settings/settings-group";
import { DEFAULT_PREFS, type L1Choice } from "@/lib/comfort/prefs";
import { L1_NAME, l1Hint, type L1Lang } from "@/lib/l1/hints";
import { levelWantsHints, suggestL1 } from "@/lib/l1/level";
import { displaySummary, effectsSummary, hintsSummary, readingSummary, soundSummary } from "@/lib/settings/summary";
import { LANDING_LANG_COOKIE, type LandingLang } from "@/lib/landing-lang";
import { readClientLang } from "@/lib/public-copy";
import { cn } from "@/lib/utils";
import { wipeOfflineData } from "@/lib/offline/store";

/** What the student sees when hints are on: one real instruction and its hint. */
const SAMPLE_INSTRUCTION = "Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.";
const LANGUAGE_NAME: Record<L1Lang, string> = { uz: "Uzbek", ru: "Russian" };

/**
 * Device preferences in disclosure groups (components/settings/settings-group.tsx),
 * laid out in two columns from lg up (DOM order = reading order per column):
 *   left:  Display (theme, text size) → Reading comfort (font, spacing,
 *          contrast, ruler) → Native-language hints (students)
 *   right: `account` (the page's Account and Telegram groups) → Comfort &
 *          effects → Sound → Sign out
 * On phones it is one column in the same order, only Display open.
 * Text size and reading comfort go through lib/comfort/prefs.ts (the same keys
 * and <html> classes as the dashboard's quick "Customize" panel and the
 * pre-paint COMFORT_SCRIPT), so changes stay in sync everywhere:
 *   - averna_text_scale / _font / _line_spacing / _contrast / _ruler / _l1 / _l1_when
 *   - averna_focus_mode  -> body.focus-mode
 *   - averna_seasonal    -> seasonal decorations ("averna-seasonal" event)
 *   - averna_ambiance    -> time-of-day ambiance ("averna-ambiance" event)
 *   - averna_sound_*     -> components/audio/sound-provider.tsx
 */
export function SettingsPanel({
  student,
  account,
}: {
  /** Students only: their level and profile language (native-language hints). */
  student?: { level: string | null; nativeLanguage: string | null } | null;
  /** Groups rendered by the page at the top of the second column (Account, Telegram). */
  account?: ReactNode;
} = {}) {
  const { mode, setMode } = useTheme();
  const { prefs, setPrefs, preview, playback, previewFailed, playAmbient, pauseAmbient } = useSound();
  const activeScene = SCENES.find((scene) => scene.key === prefs.scene)!;
  const operating = playback === "playing" || playback === "loading";
  const { prefs: comfortPrefs, update: updateComfort } = useComfortPrefs();
  const comfort = comfortPrefs ?? DEFAULT_PREFS;
  const [focus, setFocus] = useState(false);
  const [seasonal, setSeasonal] = useState(false);
  const [ambiance, setAmbiance] = useState(false);
  const [notice, setNotice] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [uiLang, setUiLang] = useState<LandingLang>("en");

  useEffect(() => {
    try {
      setFocus(localStorage.getItem("averna_focus_mode") === "1");
      setUiLang(readClientLang("en"));
    } catch {
      setNotice("Storage is blocked. Some preferences may reset when you leave.");
    }
    setSeasonal(decorOn(SEASONAL_KEY));
    setAmbiance(decorOn(AMBIANCE_KEY));
  }, []);

  const applyUiLang = (next: LandingLang) => {
    try {
      // The signed-in interface stays in English. Do not relabel this document.
      document.cookie = `${LANDING_LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      if (!document.cookie.split(/;\s*/).includes(`${LANDING_LANG_COOKIE}=${next}`)) {
        setNotice("Allow cookies to remember your site language.");
        return;
      }
      setUiLang(next);
      setNotice("");
    } catch {
      setNotice("Allow cookies to remember your site language.");
    }
  };

  // The server already knows the student's level: hints elsewhere need not ask again.
  const studentLevel = student?.level ?? null;
  useEffect(() => {
    if (student) primeStudentLevel(studentLevel);
  }, [student, studentLevel]);

  const saveEffect = (key: string, value: boolean) => {
    try {
      localStorage.setItem(key, value ? "1" : "0");
      setNotice("");
    } catch {
      setNotice("Could not save these effects. Check your browser’s storage settings.");
    }
  };

  const applyFocus = (v: boolean) => {
    setFocus(v);
    document.body.classList.toggle("focus-mode", v);
    saveEffect("averna_focus_mode", v);
  };

  const applySeasonal = (v: boolean) => {
    setSeasonal(v);
    saveEffect(SEASONAL_KEY, v);
    window.dispatchEvent(new Event("averna-seasonal"));
  };

  const applyAmbiance = (v: boolean) => {
    setAmbiance(v);
    saveEffect(AMBIANCE_KEY, v);
    window.dispatchEvent(new Event("averna-ambiance"));
  };

  return (
    // grid-cols-1 (minmax(0, 1fr)), not an implicit auto track: the truncated header lines must not
    // widen the column past the screen.
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start lg:gap-5">
      {/* ================================================== first column */}
      <div className="min-w-0 space-y-3 lg:space-y-4">
        {notice && <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/5 px-3 py-2 text-sm text-amber-300">{notice}</p>}
        {/* ------------------------------------------------------ Display */}
        <SettingsGroup
          id="display"
          icon={<Palette />}
          title="Display"
          subtitle="How Averna looks on this device"
          summary={displaySummary(mode, comfort.textScale)}
          accent="text-averna-cyan"
          phoneOpen
        >
          <ThemePicker mode={mode} onChange={setMode} />
          <Row icon={Type} iconClass="text-averna-cyan" title="Text size">
            <Segmented
              label="Text size"
              value={comfort.textScale}
              onChange={(textScale) => updateComfort({ textScale })}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          </Row>
          <Row icon={Languages} iconClass="text-averna-neon" title="Site language" detail="Home, About and sign-in pages">
            <Segmented
              label="Site language"
              value={uiLang}
              onChange={applyUiLang}
              options={[
                { value: "uz", label: "Oʻzbek", lang: "uz" },
                { value: "ru", label: "Русский", lang: "ru" },
                { value: "en", label: "English", lang: "en" },
              ]}
            />
          </Row>
        </SettingsGroup>

        {/* ---------------------------------------------- Reading comfort */}
        <SettingsGroup
          id="reading-comfort"
          icon={<Glasses />}
          title="Reading comfort"
          subtitle="Easier reading on every page"
          summary={readingSummary(comfort)}
          accent="text-averna-cyan"
        >
          <ToggleRow
            icon={BookOpenText}
            title="Readable font"
            desc="Clearer letters · good for dyslexia"
            on={comfort.font === "readable"}
            onChange={(v) => updateComfort({ font: v ? "readable" : "default" })}
            tone="bg-averna-cyan/70"
            iconOn="text-averna-cyan"
          />
          <Row icon={AlignJustify} iconClass="text-averna-cyan" title="Line spacing">
            <Segmented
              label="Line spacing"
              value={comfort.lineSpacing}
              onChange={(lineSpacing) => updateComfort({ lineSpacing })}
              options={[
                { value: "normal", label: "Normal" },
                { value: "relaxed", label: "Relaxed" },
                { value: "loose", label: "Loose" },
              ]}
            />
          </Row>
          <ToggleRow
            icon={Contrast}
            title="High contrast"
            desc="Brighter text and stronger borders"
            on={comfort.contrast === "high"}
            onChange={(v) => updateComfort({ contrast: v ? "high" : "normal" })}
            tone="bg-averna-neon/70"
            iconOn="text-averna-neon"
          />
          <ToggleRow
            icon={Ruler}
            title="Reading ruler"
            desc="Highlights the line you read · Alt+R"
            on={comfort.ruler === "on"}
            onChange={(v) => updateComfort({ ruler: v ? "on" : "off" })}
            tone="bg-averna-purple/70"
            iconOn="text-averna-purple"
          />
          {/* Keep the sample visible at every font size and line spacing. */}
          <div className="p-3 sm:px-4">
            <div className="rounded-xl border-l-2 border-brand-ink bg-brand/5 px-3 py-2">
              <p className="mb-1 text-xs font-semibold text-brand-ink">Reading preview</p>
              <p className="text-sm text-ink">
                The museum opened in 1998. Today, over two million visitors come each year.
              </p>
            </div>
          </div>
        </SettingsGroup>

        {/* --------------------------------------- Native-language hints */}
        {student && <L1HintsGroup level={student.level} nativeLanguage={student.nativeLanguage} l1={comfort.l1} l1When={comfort.l1When} onChange={updateComfort} />}
      </div>

      {/* ================================================= second column */}
      <div className="min-w-0 space-y-3 lg:space-y-4">
        {account}

        {/* ------------------------------------------------------ Comfort */}
        <SettingsGroup
          id="effects"
          icon={<Sparkles />}
          title="Comfort & effects"
          subtitle="As calm or as lively as you like"
          summary={effectsSummary({ focus, seasonal, ambiance })}
          accent="text-averna-neon"
        >
          <ToggleRow
            icon={focus ? EyeOff : Eye}
            title="Focus mode"
            desc="Hide the study pet, quests and extras"
            on={focus}
            onChange={applyFocus}
            tone="bg-averna-neon/70"
            iconOn="text-averna-neon"
          />
          <ToggleRow
            icon={Snowflake}
            title="Seasonal effects"
            desc="Falling decorations on the dashboard"
            on={seasonal}
            onChange={applySeasonal}
            tone="bg-averna-cyan/70"
            iconOn="text-averna-cyan"
          />
          <ToggleRow
            icon={Moon}
            title="Time-of-day ambiance"
            desc="Warm mornings, starry nights"
            on={ambiance}
            onChange={applyAmbiance}
            tone="bg-averna-purple/70"
            iconOn="text-averna-purple"
          />
        </SettingsGroup>

        {/* -------------------------------------------------------- Sound */}
        <SettingsGroup
          id="sound"
          icon={<Headphones />}
          title="Sound"
          subtitle="Recorded sounds and acoustic music · off by default"
          summary={soundSummary({
            ui: prefs.ui,
            uiPackLabel: UI_PACKS.find((p) => p.key === prefs.uiPack)?.label,
            ambient: prefs.ambient,
            sceneLabel: SCENES.find((s) => s.key === prefs.scene)?.label,
          })}
          accent="text-averna-pink"
        >
          {/* Interface sounds */}
          <div data-no-sound>
            <ToggleRow
              icon={Volume2}
              title="Interface sounds"
              desc="Small recorded taps and chimes for buttons and alerts"
              on={prefs.ui}
              onChange={(ui) => setPrefs({ ui })}
              tone="bg-averna-pink/70"
              iconOn="text-averna-pink"
            />
            {prefs.ui && (
              <div className="space-y-3 px-3 pb-3 animate-fade-in sm:px-4">
                <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
                  {UI_PACKS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      data-no-sound
                      aria-pressed={prefs.uiPack === p.key}
                      onClick={() => setPrefs({ uiPack: p.key })}
                      className={cn(
                        "min-h-11 min-w-0 rounded-xl border px-2 py-2 text-center transition-colors [overflow-wrap:anywhere] focus-visible:ring-2 focus-visible:ring-brand-ink",
                        prefs.uiPack === p.key
                          ? "border-averna-pink/50 bg-averna-pink/10 text-white"
                          : "border-white/10 text-gray-300 hover:border-white/20 hover:text-white"
                      )}
                    >
                      <span className="block text-sm font-semibold">{p.label}</span>
                      <span className="mt-0.5 block text-xs leading-tight text-ink-muted">{p.desc}</span>
                    </button>
                  ))}
                </div>
                <VolumeSlider
                  label="Interface volume"
                  value={prefs.uiVolume}
                  onChange={(v) => setPrefs({ uiVolume: v })}
                  onTest={() => preview("notify")}
                />
                {previewFailed && (
                  <p role="status" className="text-sm text-ink-muted">This sample couldn’t play. Check your connection, then try again.</p>
                )}
              </div>
            )}
          </div>

          {/* Ambient atmosphere */}
          <div data-no-sound>
            <ToggleRow
              icon={Music}
              title="Study background"
              desc="Piano, rain and other quiet recordings. Press Play when you want to hear them."
              on={prefs.ambient}
              onChange={(v) => setPrefs({ ambient: v })}
              tone="bg-averna-purple/70"
              iconOn="text-averna-purple"
            />
            {prefs.ambient && (
              <div className="space-y-3 px-3 pb-3 animate-fade-in sm:px-4">
                <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                  {SCENES.map((s) => {
                    const active = prefs.scene === s.key;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          if (active) return;
                          setPrefs({ scene: s.key });
                          if (operating) playAmbient();
                        }}
                        className={cn(
                          "flex min-h-12 items-center gap-3 rounded-xl border p-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-brand-ink",
                          active
                            ? "border-averna-purple/50 bg-averna-purple/10"
                            : "border-white/10 hover:border-white/20"
                        )}
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5 text-lg" aria-hidden>
                          {s.emoji}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
                            {s.label}
                          </span>
                          <span className="block text-xs text-ink-muted">{s.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-2.5">
                  <p role="status" className="min-w-0 flex-1 text-xs leading-relaxed text-ink-muted">
                    {prefs.ambientVolume === 0 ? "Background muted. Raise the volume to play."
                      : playback === "loading" ? `Loading ${activeScene.label}…`
                      : playback === "playing" ? `Playing ${activeScene.label}`
                      : playback === "paused" ? "Background paused."
                      : playback === "error" ? "Couldn’t play this recording. Check your connection or try another sound."
                      : `${activeScene.label} selected. Nothing plays until you press Play.`}
                  </p>
                  <button
                    type="button"
                    disabled={prefs.ambientVolume === 0}
                    onClick={operating ? pauseAmbient : playAmbient}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-brand-ink/40 px-3 text-sm font-semibold text-brand-ink hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink disabled:opacity-45"
                  >
                    {operating ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                    {playback === "loading" ? "Cancel" : playback === "playing" ? "Pause" : playback === "error" ? "Try again" : "Play"}
                  </button>
                </div>
                <VolumeSlider
                  label="Ambient volume"
                  value={prefs.ambientVolume}
                  onChange={(v) => setPrefs({ ambientVolume: v })}
                />
              </div>
            )}
          </div>
          <p data-no-sound className="px-3 py-2.5 text-xs text-ink-muted sm:px-4">
            Playback pauses when you leave this tab. <a href={SOUND_ROOT + "credits.txt"} target="_blank" rel="noreferrer" className="font-medium text-brand-ink underline underline-offset-2">Sound credits &amp; licenses</a>
          </p>
        </SettingsGroup>

        {/* Sign out */}
        <button
          type="button"
          onClick={() => {
            setSigningOut(true);
            // Offline packs and waiting grades leave the device with the account (idea 7).
            void wipeOfflineData().finally(() => signOut({ callbackUrl: "/" }));
          }}
          disabled={signingOut}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 p-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ building blocks */

function ThemePicker({ mode, onChange }: { mode: "dark" | "light"; onChange: (mode: "dark" | "light") => void }) {
  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-2 gap-2 p-3 sm:px-4">
      {(["dark", "light"] as const).map((choice) => {
        const selected = mode === choice;
        const dark = choice === "dark";
        const Icon = dark ? Moon : Sun;
        return (
          <button
            key={choice}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(choice)}
            className={cn(
              "min-h-11 min-w-0 rounded-xl border p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink",
              selected ? "border-brand-ink bg-brand/10" : "border-line hover:border-line-strong"
            )}
          >
            {/* Show the two actual palettes side by side, independently of the selected theme. */}
            <span aria-hidden className={cn("mb-2 flex h-9 items-center gap-2 rounded-lg border px-2", dark ? "border-[#24303c] bg-[#0c121b]" : "border-[#dce4ec] bg-[#f5f7fa]")}>
              <span className={cn("h-5 w-1 rounded-full", dark ? "bg-[#34d399]" : "bg-[#067a52]")} />
              <span className="min-w-0 flex-1 space-y-1">
                <span className={cn("block h-1 w-2/3 rounded-full", dark ? "bg-[#d1d5db]" : "bg-[#334155]")} />
                <span className={cn("block h-1 w-5/6 rounded-full", dark ? "bg-[#475569]" : "bg-[#cbd5e1]")} />
              </span>
            </span>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Icon className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
              {dark ? "Dark" : "Light"}
              {selected && <Check className="ml-auto h-4 w-4 shrink-0 text-brand-ink" aria-hidden />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * A labelled control: label and control share one line when both fit (desktop,
 * Theme and Text size on most phones) and wrap to two lines when they don't.
 */
function Row({ icon: Icon, iconClass, title, detail, children }: { icon: LucideIcon; iconClass: string; title: string; detail?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-3 sm:px-4">
      <span className="flex min-w-0 items-center gap-3 text-sm font-medium text-ink">
        <Icon className={cn("h-5 w-5 shrink-0", iconClass)} aria-hidden="true" />
        <span>{title}{detail && <span className="mt-0.5 block text-xs font-normal text-ink-muted">{detail}</span>}</span>
      </span>
      <div className="min-w-0 flex-1 basis-56 sm:max-w-72">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({
  value, onChange, options, label,
}: { value: T; onChange: (v: T) => void; options: { value: T; label: string; lang?: string }[]; label?: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            // 44 px tall on phones; the label may wrap onto two lines.
            "min-h-11 min-w-0 rounded-lg px-1 py-1.5 text-sm font-medium leading-tight transition-colors [overflow-wrap:anywhere] focus-visible:ring-2 focus-visible:ring-brand-ink sm:min-h-9",
            value === o.value ? "bg-brand text-white shadow-sm" : "text-ink-muted hover:bg-white/5 hover:text-ink"
          )}
        >
          <span lang={o.lang}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Native-language hints (students): a short Uzbek or Russian line under the
 * exam's standard instructions, question types and task rubrics, plus "Explain
 * in …" on a result's wrong answers. Off by default; the profile's language
 * is only a suggestion.
 */
function L1HintsGroup({
  level, nativeLanguage, l1, l1When, onChange,
}: {
  level: string | null;
  nativeLanguage: string | null;
  l1: L1Choice;
  l1When: "level" | "always";
  onChange: (patch: { l1?: L1Choice; l1When?: "level" | "always" }) => void;
}) {
  const suggested = suggestL1(nativeLanguage);
  const lang = l1 === "off" ? null : l1;
  const shownAtLevel = levelWantsHints(level);
  const levelText = level?.trim() ? level.trim() : null;
  const status = !lang
    ? null
    : l1When === "always"
      ? "Hints show on every exam screen and result."
      : shownAtLevel
        ? levelText
          ? `Your level is ${levelText}, so hints show.`
          : "Your level isn't set yet, so hints show."
        : `Your level is ${levelText}, so hints are hidden. Choose Always to keep them.`;

  return (
    <SettingsGroup
      id="hints"
      icon={<Languages />}
      title="Native-language hints"
      subtitle="Uzbek or Russian lines under exam instructions"
      summary={hintsSummary(l1, l1When)}
      accent="text-averna-purple"
    >
      <Row icon={Languages} iconClass="text-averna-purple" title="Hint language">
        <Segmented
          label="Hint language"
          value={l1}
          onChange={(v) => onChange({ l1: v })}
          options={[
            { value: "off", label: "Off" },
            { value: "uz", label: L1_NAME.uz, lang: "uz" },
            { value: "ru", label: L1_NAME.ru, lang: "ru" },
          ]}
        />
      </Row>
      {!lang && suggested && (
        <p className="px-3 py-2.5 text-sm text-gray-300 sm:px-4">
          Your profile says {LANGUAGE_NAME[suggested]} — choose <span lang={suggested} className="font-semibold text-white">{L1_NAME[suggested]}</span> to turn hints on.
        </p>
      )}
      {lang && (
        <>
          <Row icon={Eye} iconClass="text-averna-purple" title="Show hints">
            <Segmented
              label="Show hints"
              value={l1When}
              onChange={(v) => onChange({ l1When: v })}
              options={[
                { value: "level", label: "At my level (A2–B1)" },
                { value: "always", label: "Always" },
              ]}
            />
          </Row>
          <div className="space-y-2.5 p-3 sm:px-4">
            <p role="status" className="text-sm text-gray-300">{status}</p>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <p className="text-sm font-semibold text-gray-100">{SAMPLE_INSTRUCTION}</p>
              <p className="mt-1 flex items-start gap-1.5 text-[13px] leading-snug text-gray-400 sm:text-sm">
                <span aria-hidden="true" className="mt-[0.1em] shrink-0 rounded border border-white/15 px-1 text-[11px] font-semibold leading-[1.45]">
                  {lang.toUpperCase()}
                </span>
                <span lang={lang}>{l1Hint(SAMPLE_INSTRUCTION, lang)}</span>
              </p>
            </div>
            <p className="text-xs text-gray-400">
              The exam itself stays in English. Hints cover question instructions, question types and the Writing and
              Speaking task wording. On a result, wrong answers get an “<span lang={lang}>{lang === "uz" ? "Explain in Oʻzbekcha" : "Объяснить по-русски"}</span>” button (AI,
              up to 40 a day). Text without a checked translation gets no hint.
            </p>
          </div>
        </>
      )}
    </SettingsGroup>
  );
}

function ToggleRow({
  icon: Icon, title, desc, on, onChange, tone, iconOn,
}: {
  icon: LucideIcon; title: string; desc: string; on: boolean; onChange: (v: boolean) => void;
  tone: string; iconOn: string;
}) {
  const descriptionId = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-label={title}
      aria-describedby={descriptionId}
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex min-h-11 w-full items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-ink sm:px-4"
    >
      <span className="flex min-w-0 items-center gap-3">
        <Icon className={cn("h-5 w-5 shrink-0", on ? iconOn : "text-gray-400")} aria-hidden="true" />
        <span className="min-w-0">
          <span className="block text-sm font-medium text-white">{title}</span>
          <span id={descriptionId} className="mt-0.5 block text-xs leading-4 text-ink-muted">{desc}</span>
        </span>
      </span>
      <span aria-hidden="true" className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? tone : "bg-white/15")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[calc(100%-1.375rem)]" : "left-0.5")} />
      </span>
    </button>
  );
}

function VolumeSlider({
  label, value, onChange, onTest,
}: { label: string; value: number; onChange: (v: number) => void; onTest?: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <Volume2 className="h-4 w-4 shrink-0 text-gray-400" aria-hidden />
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        aria-label={label}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="averna-range min-w-0 flex-1"
      />
      <span className="w-9 shrink-0 text-right text-xs tabular-nums text-gray-400">{Math.round(value * 100)}%</span>
      {onTest && (
        <button
          type="button"
          data-no-sound
          onClick={onTest}
          aria-label="Play a test sound"
          disabled={value === 0}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 text-ink-muted hover:border-brand-ink/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink disabled:opacity-45"
        >
          <Play className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
