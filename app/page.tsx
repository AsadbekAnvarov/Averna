import type { Metadata } from "next";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { ArrowRight, MapPin } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/landing/public-shell";
import { LANDING_COPY, LANDING_LANG_COOKIE, pickLandingLang, type LandingLang } from "@/components/landing/copy";
import studio from "@/components/landing/hero-studio.module.css";
import publicTheme from "@/components/landing/public-theme.module.css";

const META: Record<LandingLang, { title: string; description: string; locale: string }> = {
  uz: {
    title: "Averna — Fargʻonadagi IELTS oʻquv markazi",
    description: LANDING_COPY.uz.hero.subtitle,
    locale: "uz_UZ",
  },
  ru: {
    title: "Averna — IELTS-центр в Фергане",
    description: LANDING_COPY.ru.hero.subtitle,
    locale: "ru_RU",
  },
  en: {
    title: "Averna — IELTS Learning Centre in Fergana",
    description: LANDING_COPY.en.hero.subtitle,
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
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const lang = pickLandingLang(cookieStore.get(LANDING_LANG_COOKIE)?.value, headerList.get("accept-language"));
  const t = LANDING_COPY[lang];

  return (
    <div lang={lang} className={publicTheme.page + " flex min-h-screen flex-col"}>
      <PublicHeader lang={lang} showSignIn={false} />
      <main className="flex flex-1 flex-col justify-center">
        <section
          aria-labelledby="averna-home-title"
          className={studio.stage + " mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.14fr_1fr] lg:gap-16 lg:py-24"}
        >
          <svg aria-hidden="true" focusable="false" className={studio.ribbons} viewBox="0 0 660 376" fill="none">
            <path pathLength="1" d="M11 359C141 300 214 95 400 78C496 70 565 119 656 25" />
            <path pathLength="1" d="M66 371C201 314 244 106 426 96C513 91 589 127 659 57" />
            <path pathLength="1" d="M145 369C277 290 289 132 451 114C531 105 619 134 659 88" />
            <circle cx="426" cy="96" r="4" />
            <circle cx="613" cy="65" r="2.5" />
            <path className={studio.glint} pathLength="1" d="M11 359C141 300 214 95 400 78C496 70 565 119 656 25" />
          </svg>
          <div className={studio.intro + " min-w-0"}>
            <h1 id="averna-home-title" className="max-w-xl text-balance text-[clamp(2rem,6vw,4rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-ink">
              {t.hero.titleLead}{" "}<span className={studio.accent + " text-emerald-300"}>{t.hero.titleAccent}</span>
            </h1>
            <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">{t.hero.subtitle}</p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link href="/auth/signup" data-av-public-action="signup" className={studio.bookAction + " av-press inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink"}>
                {t.nav.signUp}<ArrowRight data-av-arrow className="size-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link href="/auth/signin" data-av-public-action="signin" className={studio.quizAction + " av-press inline-flex min-h-12 items-center justify-center rounded-xl border border-line-strong px-4 py-2.5 text-center text-sm font-semibold text-ink hover:border-brand-ink/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink"}>
                {t.nav.signIn}
              </Link>
            </div>
          </div>
          <div className={studio.cardFrame + " self-center"}>
            <section aria-labelledby="centre-info-title" className="rounded-2xl border border-line bg-surface-raised px-5 py-6 sm:p-7">
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {t.footer.location}
              </p>
              <h2 id="centre-info-title" className="mt-2 text-balance text-xl font-semibold tracking-tight text-ink sm:text-2xl">{t.about.title}</h2>
              <div className="mt-4 divide-y divide-line">
                <div className="pb-4">
                  <h3 className="text-sm font-semibold text-ink">{t.about.group}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{t.about.groupBody}</p>
                </div>
                <div className="pt-4">
                  <h3 className="text-sm font-semibold text-ink">{t.about.personal}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{t.about.personalBody}</p>
                </div>
              </div>
            </section>
          </div>
        </section>
      </main>
      <PublicFooter lang={lang} showSignIn={false} />
    </div>
  );
}
