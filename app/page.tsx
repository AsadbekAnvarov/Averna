import type { Metadata } from "next";
import publicTheme from "@/components/landing/public-theme.module.css";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  Download,
  Gift,
  PenLine,
  MessagesSquare,
  Monitor,
  MonitorCheck,
} from "lucide-react";
import { PublicHeader, PublicFooter, CentreContacts } from "@/components/landing/public-shell";
import { LANDING_COPY, LANDING_LANG_COOKIE, pickLandingLang, type LandingLang } from "@/components/landing/copy";
import { ReadingWarmup } from "@/components/landing/reading-warmup";
import { TRY_COPY } from "@/components/landing/try-copy";
import { TrialForm } from "@/components/landing/trial-form";
import { getLandingStats } from "@/lib/landing-stats";
import studio from "@/components/landing/hero-studio.module.css";

const DESKTOP_RELEASES = "https://github.com/AsadbekAnvarov/averna-desktop/releases/latest";
const DESKTOP_WIN_URL = "https://github.com/AsadbekAnvarov/averna-desktop/releases/download/v1.1.0/Averna-Setup-1.1.0.exe";
const DESKTOP_MAC_URL = "https://github.com/AsadbekAnvarov/averna-desktop/releases/download/v1.1.0/Averna-Mac-arm64-1.1.0.dmg";

const META: Record<LandingLang, { title: string; description: string; locale: string }> = {
  uz: {
    title: "Averna — Fargʻonadagi IELTS oʻquv markazi",
    description: LANDING_COPY.uz.about.description,
    locale: "uz_UZ",
  },
  ru: {
    title: "Averna — IELTS-центр в Фергане",
    description: LANDING_COPY.ru.about.description,
    locale: "ru_RU",
  },
  en: {
    title: "Averna — IELTS Learning Centre in Fergana",
    description: LANDING_COPY.en.about.description,
    locale: "en_US",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const lang = pickLandingLang(cookieStore.get(LANDING_LANG_COOKIE)?.value, headerList.get("accept-language"));
  const m = META[lang];
  return {
    title: { absolute: m.title },
    description: m.description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      siteName: "Averna Learning Centre",
      title: m.title,
      description: m.description,
      locale: m.locale,
      alternateLocale: Object.values(META).map((x) => x.locale).filter((l) => l !== m.locale),
    },
    twitter: { card: "summary_large_image", title: m.title, description: m.description },
  };
}

export default async function HomePage() {
  const [cookieStore, headerList, stats] = await Promise.all([cookies(), headers(), getLandingStats()]);
  const lang = pickLandingLang(cookieStore.get(LANDING_LANG_COOKIE)?.value, headerList.get("accept-language"));
  const t = LANDING_COPY[lang];

  const featureIcons = [MonitorCheck, MessagesSquare, CalendarCheck, BarChart3];
  const statItems = [
    stats.students !== null ? { value: `${stats.students.toLocaleString("en-US")}+`, label: t.stats.students } : null,
    stats.tests !== null ? { value: `${stats.tests.toLocaleString("en-US")}+`, label: t.stats.tests } : null,
    { value: t.stats.skillsValue, label: t.stats.skills },
  ].filter((s): s is { value: string; label: string } => s !== null);

  return (
    <div lang={lang} className={publicTheme.page + " min-h-screen"}>
      <PublicHeader lang={lang} />
      <main>
        <section aria-labelledby="averna-home-title" className={studio.stage + " mx-auto grid max-w-6xl gap-6 px-4 pb-9 pt-8 sm:px-6 sm:pb-12 sm:pt-12 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-16 lg:py-16"}>
          <svg aria-hidden="true" focusable="false" className={studio.ribbons} viewBox="0 0 660 376" fill="none">
            <path pathLength="1" d="M11 359C141 300 214 95 400 78C496 70 565 119 656 25" />
            <path pathLength="1" d="M66 371C201 314 244 106 426 96C513 91 589 127 659 57" />
            <path pathLength="1" d="M145 369C277 290 289 132 451 114C531 105 619 134 659 88" />
            <circle cx="426" cy="96" r="4" />
            <circle cx="613" cy="65" r="2.5" />
            <path className={studio.glint} pathLength="1" d="M11 359C141 300 214 95 400 78C496 70 565 119 656 25" />
          </svg>
          <div className={studio.intro + " min-w-0 lg:pt-7"}>
            <h1 id="averna-home-title" className="max-w-xl text-balance text-[clamp(2rem,6vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-ink">
              {t.hero.titleLead}{" "}<span className={studio.accent + " text-brand-ink"}>{t.hero.titleAccent}</span>
            </h1>
            <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-ink-soft sm:text-base">{t.hero.subtitle}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a href="#trial" data-av-public-action="trial" className={studio.bookAction + " av-press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink"}>
                {t.hero.ctaPrimary}<ArrowRight data-av-arrow className="size-4 shrink-0" aria-hidden="true" />
              </a>
              <Link href="/try" data-av-public-action="quiz" className={studio.quizAction + " av-press inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink hover:border-brand-ink/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink"}>
                {TRY_COPY[lang].link}
              </Link>
            </div>
          </div>

          <div className={studio.cardFrame}>
            <ReadingWarmup lang={lang} />
          </div>
        </section>

        {/* Honest numbers */}
        <section aria-label="Averna" className="mx-auto max-w-6xl px-4 sm:px-6">
          <ul className={`grid grid-cols-1 divide-y divide-line border-y border-line sm:divide-x sm:divide-y-0 ${statItems.length === 3 ? "sm:grid-cols-3" : statItems.length === 2 ? "sm:grid-cols-2" : ""}`}>
            {statItems.map((s) => (
              <li key={s.label} className="flex flex-col items-center px-5 py-5 text-center">
                <span className="text-3xl font-bold tabular-nums tracking-tight text-ink">{s.value}</span>
                <span className="mt-1 text-sm text-ink-muted">{s.label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="features-title">
          <h2 id="features-title" className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t.features.title}
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.features.items.map((f, i) => {
              const Icon = featureIcons[i % featureIcons.length];
              return (
                <li key={f.title} className="glass rounded-2xl border border-line p-6">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand-ink">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-ink">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{f.body}</p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* How it starts + real free trial booking form */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20" aria-labelledby="trial-title">
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
            <div id="trial" tabIndex={-1} className="relative min-w-0 scroll-mt-6 rounded-2xl border border-line-strong bg-white/[0.025] p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink sm:p-7">
              <h2 id="trial-title" className="text-xl font-bold text-ink sm:text-2xl">{t.form.title}</h2>
              <p className="mb-6 mt-1.5 text-sm leading-relaxed text-ink-muted">{t.form.subtitle}</p>
              <TrialForm copy={t.form} />
              <CentreContacts lang={lang} />
            </div>
            <div>
              <h2 id="steps-title" className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {t.steps.title}
              </h2>
              <ol className="mt-8 space-y-6">
                {t.steps.items.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-ink/40 text-sm font-bold text-brand-ink" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold text-ink">{s.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-8 rounded-2xl border border-line glass p-5">
                <div className="flex items-center gap-2.5">
                  <Gift className="h-5 w-5 text-brand-ink" aria-hidden="true" />
                  <h3 className="font-semibold text-ink">{t.free.title}</h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{t.free.body}</p>
                <ul className="mt-4 space-y-2">
                  {t.free.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-ink">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

          </div>
        </section>

        {/* Averna Desktop App download block */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6" aria-labelledby="desktop-title">
          <div className="glass rounded-2xl border border-line p-6 sm:p-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-ink/25 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand-ink">
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                {t.desktop.badge}
              </span>
              <h2 id="desktop-title" className="mt-3 text-xl font-bold text-ink sm:text-2xl">
                {t.desktop.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{t.desktop.body}</p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-3 lg:max-w-sm">
              <a
                href={DESKTOP_WIN_URL}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t.desktop.winBtn}
              </a>
              <a
                href={DESKTOP_MAC_URL}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition-colors hover:border-brand-ink/50"
              >
                <Download className="h-4 w-4 text-brand-ink" aria-hidden="true" />
                {t.desktop.macBtn}
              </a>
              <a
                href={DESKTOP_RELEASES}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink-muted hover:text-ink underline-offset-4 hover:underline"
              >
                {t.desktop.allReleases}
              </a>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-3xl px-4 pb-12 sm:px-6 sm:pb-16">
          {/* A synthetic teaching example, never a student's answer or score. */}
          <figure className="min-w-0 overflow-hidden rounded-3xl border border-line-strong bg-white/[0.025]">
            <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-7">
              <span lang="en" className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                <PenLine className="size-4 text-brand-ink" aria-hidden="true" /> Writing · Task 1
              </span>
              <span className="text-xs font-medium text-ink-muted">{t.sample.title}</span>
            </figcaption>
            <div className="space-y-5 p-5 sm:p-7">
              <div className="grid gap-2 text-xs font-medium tabular-nums text-ink-soft" aria-hidden="true">
                <div className="flex items-center gap-3"><span>2019</span><span className="h-2 w-1/3 rounded-full bg-amber-400" />20%</div>
                <div className="flex items-center gap-3"><span>2024</span><span className="h-2 w-7/12 rounded-full bg-brand-ink" />35%</div>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-muted">{t.sample.before}</p>
                <p lang="en" className="mt-1 text-base text-ink">The share of online sales <span className="border-b-2 border-amber-400/70">increased a lot</span>.</p>
                <p className="mt-3 border-l-2 border-amber-400/70 pl-3 text-sm leading-relaxed text-ink-soft">{t.sample.why}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-brand-ink">{t.sample.after}</p>
                <p lang="en" className="mt-1 text-base leading-relaxed text-ink">The share of online sales rose <strong>from 20% in 2019 to 35% in 2024</strong>.</p>
              </div>
              <p className="border-t border-line pt-4 text-sm leading-relaxed text-ink-soft">
                <span className="font-semibold text-ink">{t.sample.task}: </span>{t.sample.next}
              </p>
            </div>
          </figure>
        </section>
      </main>

      <PublicFooter lang={lang} />
    </div>
  );
}
