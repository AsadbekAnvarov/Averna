import type { Metadata } from "next";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck,
  Check,
  Clock,
  Download,
  Gift,
  MapPin,
  MessagesSquare,
  Monitor,
  MonitorCheck,
  Send,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { LANDING_COPY, LANDING_LANG_COOKIE, pickLandingLang, type LandingLang } from "@/components/landing/copy";
import { LangSwitch } from "@/components/landing/lang-switch";
import { TrialForm } from "@/components/landing/trial-form";
import { getLandingStats } from "@/lib/landing-stats";

const DESKTOP_RELEASES = "https://github.com/AsadbekAnvarov/averna-desktop/releases/latest";
const DESKTOP_WIN_URL = "https://github.com/AsadbekAnvarov/averna-desktop/releases/download/v1.1.0/Averna-Setup-1.1.0.exe";
const DESKTOP_MAC_URL = "https://github.com/AsadbekAnvarov/averna-desktop/releases/download/v1.1.0/Averna-Mac-arm64-1.1.0.dmg";

const META: Record<LandingLang, { title: string; description: string; locale: string }> = {
  uz: {
    title: "Averna — Fargʻonadagi IELTS oʻquv markazi",
    description:
      "Band 8.0+ ustozlar, 2 soatdan ortiq darslar va AI tekshiruvli IELTS platformasi: Reading, Listening, Writing, Speaking va mock imtihonlar. Birinchi dars — bepul.",
    locale: "uz_UZ",
  },
  ru: {
    title: "Averna — IELTS-центр в Фергане",
    description:
      "Преподаватели с Band 8.0+, уроки от 2 часов и платформа с AI-проверкой: Reading, Listening, Writing, Speaking и пробные экзамены. Первый урок — бесплатно.",
    locale: "ru_RU",
  },
  en: {
    title: "Averna — IELTS Learning Centre in Fergana",
    description:
      "Band 8.0+ teachers, 2-hour lessons and an AI-checked IELTS platform: Reading, Listening, Writing, Speaking and mock exams. Your first lesson is free.",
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
  const year = new Date().getFullYear();
  const telegramUrl = process.env.NEXT_PUBLIC_TELEGRAM_URL?.trim() || "";

  const featureIcons = [MonitorCheck, MessagesSquare, CalendarCheck, BarChart3];
  const statItems = [
    stats.students !== null ? { value: `${stats.students.toLocaleString("en-US")}+`, label: t.stats.students } : null,
    stats.tests !== null ? { value: `${stats.tests.toLocaleString("en-US")}+`, label: t.stats.tests } : null,
    { value: t.stats.skillsValue, label: t.stats.skills },
  ].filter((s): s is { value: string; label: string } => s !== null);

  return (
    <div lang={lang} className="min-h-screen">
      {/* Top bar — Sign in visible on both mobile and desktop */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <Link href="/" className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/50" aria-label="Averna">
          <Logo size={34} showText={false} />
          <span className="text-lg font-semibold tracking-tight text-ink">Averna</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <LangSwitch current={lang} />
          <Link
            href="/auth/signin"
            className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-ink transition-colors hover:border-brand-ink/50"
          >
            {t.nav.signIn}
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-12 text-center sm:px-6 sm:pb-16 sm:pt-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-ink/25 bg-brand/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-ink" aria-hidden="true" />
            {t.hero.eyebrow}
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            {t.hero.titleLead} <span className="text-brand-ink">{t.hero.titleAccent}</span>
            {t.hero.titleTail ? ` ${t.hero.titleTail}` : ""}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">{t.hero.subtitle}</p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <a
              href="#trial"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-base font-semibold text-white shadow-[0_8px_24px_-10px_rgb(var(--c-averna-primary)/0.8)] transition-[filter,transform] hover:brightness-110 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {t.hero.ctaPrimary}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href="/auth/signin"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-line-strong px-6 text-base font-medium text-ink transition-colors hover:border-brand-ink/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/50"
            >
              {t.hero.ctaSecondary}
            </Link>
          </div>
        </section>

        {/* Honest numbers */}
        <section aria-label="Averna" className="mx-auto max-w-4xl px-4 sm:px-6">
          <ul className={`grid grid-cols-1 divide-y divide-line overflow-hidden rounded-2xl border border-line glass sm:divide-x sm:divide-y-0 ${statItems.length === 3 ? "sm:grid-cols-3" : statItems.length === 2 ? "sm:grid-cols-2" : ""}`}>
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

        {/* Key differentiators + comparison (brought forward from /about) */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20" aria-labelledby="diff-title">
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="diff-title" className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {t.difference.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-ink-muted">{t.difference.subtitle}</p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <article className="glass rounded-2xl border border-line p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/12 text-amber-400">
                  <Award className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
                  {t.difference.teachersBadge}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-ink">{t.difference.teachersTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t.difference.teachersBody}</p>
            </article>

            <article className="glass rounded-2xl border border-line p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand-ink">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full border border-brand-ink/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand-ink">
                  {t.difference.lessonsBadge}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-ink">{t.difference.lessonsTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t.difference.lessonsBody}</p>
            </article>
          </div>

          <div className="mt-6 glass rounded-2xl border border-line p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-ink sm:text-xl">{t.difference.tableTitle}</h3>
              <Link href="/about" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
                {t.difference.moreLink}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
                    <th className="py-2.5 pr-4 font-medium">{t.difference.colFeature}</th>
                    <th className="py-2.5 px-4 text-center font-medium">{t.difference.colTypical}</th>
                    <th className="py-2.5 pl-4 text-center font-semibold text-brand-ink">{t.difference.colAverna}</th>
                  </tr>
                </thead>
                <tbody>
                  {t.difference.rows.map(([feature, typical, averna]) => (
                    <tr key={feature} className="border-b border-line/60 last:border-0">
                      <td className="py-3 pr-4 font-medium text-ink">{feature}</td>
                      <td className="py-3 px-4 text-center text-ink-soft">{typical}</td>
                      <td className="py-3 pl-4 text-center font-semibold text-brand-ink">{averna}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* How it starts + real free trial booking form */}
        <section id="trial" className="mx-auto max-w-6xl scroll-mt-6 px-4 pb-16 sm:px-6 sm:pb-20" aria-labelledby="steps-title">
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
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
                {telegramUrl && (
                  <a
                    href={telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-semibold text-ink transition-colors hover:border-brand-ink/50"
                  >
                    <Send className="h-4 w-4 text-brand-ink" aria-hidden="true" />
                    {t.free.telegramCta}
                  </a>
                )}
              </div>
            </div>

            <div className="glass relative rounded-2xl border border-line p-6 sm:p-8">
              <h2 className="text-xl font-bold text-ink sm:text-2xl">{t.form.title}</h2>
              <p className="mt-1.5 mb-6 text-sm leading-relaxed text-ink-muted">{t.form.subtitle}</p>
              <TrialForm copy={t.form} />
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
            <div className="flex flex-wrap items-center gap-3 shrink-0">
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
                className="text-xs font-medium text-ink-muted hover:text-ink underline-offset-4 hover:underline"
              >
                {t.desktop.allReleases}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-sm text-ink-subtle sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <MapPin className="h-3.5 w-3.5 text-brand-ink" aria-hidden="true" />
              {t.footer.location}
            </p>
            <p>
              © {year} Averna Learning Centre. {t.footer.rights}
            </p>
          </div>
          <nav className="flex gap-5">
            <Link href="/about" className="hover:text-ink">
              {t.nav.about}
            </Link>
            <Link href="/auth/signin" className="hover:text-ink">
              {t.nav.signIn}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
