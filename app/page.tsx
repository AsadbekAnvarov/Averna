import type { Metadata } from "next";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { ArrowRight, BarChart3, CalendarCheck, Check, Gift, MessagesSquare, MonitorCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { LANDING_COPY, LANDING_LANG_COOKIE, pickLandingLang, type LandingLang } from "@/components/landing/copy";
import { LangSwitch } from "@/components/landing/lang-switch";
import { getLandingStats } from "@/lib/landing-stats";

/**
 * Public home page (Averna 2.0).
 *
 * One clear message — the first lesson is free — with sign-in for existing
 * students one tap away. (The trial request form, components/landing/trial-form.tsx,
 * is switched off for now; drop it back into the #trial card to re-enable.) Uzbek by default, Russian and English on the switch
 * (cookie, else the browser's language). Numbers come from the database and
 * are only shown when they are real (lib/landing-stats.ts). Calm single-hue
 * design on the shared app canvas; semantic colours keep both themes right.
 */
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
    // The home page owns its full title (no "· Averna" template).
    title: { absolute: m.title },
    description: m.description,
    // Prefer the primary domain rather than deployment aliases in search.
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

  const featureIcons = [MonitorCheck, MessagesSquare, CalendarCheck, BarChart3];
  const statItems = [
    stats.students !== null ? { value: `${stats.students.toLocaleString("en-US")}+`, label: t.stats.students } : null,
    stats.tests !== null ? { value: `${stats.tests.toLocaleString("en-US")}+`, label: t.stats.tests } : null,
    { value: t.stats.skillsValue, label: t.stats.skills },
  ].filter((s): s is { value: string; label: string } => s !== null);

  return (
    <div lang={lang} className="min-h-screen">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/50" aria-label="Averna">
          <Logo size={36} showText={false} />
          <span className="text-lg font-semibold tracking-tight text-ink">Averna</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <LangSwitch current={lang} />
          <Link
            href="/auth/signin"
            className="hidden min-h-10 items-center rounded-full border border-line-strong px-4 text-sm font-medium text-ink transition-colors hover:border-brand-ink/50 sm:inline-flex"
          >
            {t.nav.signIn}
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pb-16 sm:pt-20">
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
          {/* Number first, then its caption — in the DOM too, so screen readers read "70+ students". */}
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

        {/* How it starts + free first lesson */}
        <section id="trial" className="mx-auto max-w-6xl scroll-mt-6 px-4 pb-20 sm:px-6" aria-labelledby="steps-title">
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
            </div>

            <div className="glass relative rounded-2xl border border-line p-6 sm:p-8">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand-ink">
                <Gift className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl font-bold text-ink sm:text-2xl">{t.free.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t.free.body}</p>
              <ul className="mt-5 space-y-3">
                {t.free.points.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-sm text-ink">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
              <Link
                href="/auth/signin"
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 text-base font-semibold text-white transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/60 sm:w-auto"
              >
                {t.free.cta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-sm text-ink-subtle sm:flex-row sm:px-6">
          <p>
            © {year} Averna Learning Centre. {t.footer.rights}
          </p>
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
