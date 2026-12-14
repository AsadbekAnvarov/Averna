import type { Metadata } from "next";
import publicTheme from "@/components/landing/public-theme.module.css";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { ArrowRight, BookOpen, Brain, CalendarCheck, GraduationCap, Mic, Target, Trophy, Users } from "lucide-react";
import { CentreContacts, PublicFooter, PublicHeader } from "@/components/landing/public-shell";
import { LANDING_COPY, LANDING_LANG_COOKIE, pickLandingLang } from "@/components/landing/copy";

const cardIcons = [Brain, Mic, Users, Trophy, CalendarCheck, Target];

async function language() {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  return pickLandingLang(cookieStore.get(LANDING_LANG_COOKIE)?.value, headerList.get("accept-language"));
}

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = LANDING_COPY[await language()].about;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/about" },
    openGraph: { title, description, url: "/about", siteName: "Averna Learning Centre" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function AboutPage() {
  const lang = await language();
  const { features: { items: cards }, hero: { ctaPrimary } } = LANDING_COPY[lang];
  const { about, free } = LANDING_COPY[lang];
  const lessons = [
    { title: about.group, body: about.groupBody, Icon: GraduationCap },
    { title: about.personal, body: about.personalBody, Icon: BookOpen },
  ];

  return (
    <div lang={lang} className={publicTheme.page + " min-h-screen"}>
      <PublicHeader lang={lang} />
      <main className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        <section aria-labelledby="about-title">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-ink">Averna Learning Centre</p>
          <h1 id="about-title" className="mt-4 text-balance text-4xl font-bold tracking-tight text-ink sm:text-5xl">{about.title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">{about.description}</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {lessons.map(({ title, body, Icon }) => (
              <article key={title} className="rounded-2xl border border-line bg-white/[0.025] p-6">
                <Icon className="mb-4 size-6 text-amber-400" aria-hidden="true" />
                <h2 className="text-xl font-semibold tracking-tight text-ink">{title}</h2>
                <p className="mt-2 leading-relaxed text-ink-soft">{body}</p>
              </article>
            ))}
          </div>
        </section>
        <section aria-labelledby="tools-title">
          <h2 id="tools-title" className="text-2xl font-bold tracking-tight text-ink">{about.tools}</h2>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card, i) => {
              const Icon = cardIcons[i % cardIcons.length];
              return (
                <li key={card.title} className="border-t border-line pt-5">
                  <Icon aria-hidden="true" className="mb-3 size-5 text-brand-ink" />
                  <h3 className="text-base font-semibold text-ink">{card.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{card.body}</p>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="rounded-3xl border border-line-strong bg-brand/5 p-5 sm:p-8" aria-labelledby="book-title">
          <h2 id="book-title" className="text-2xl font-bold text-ink">{free.title}</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">{free.body}</p>
          <Link href="/#trial" className="av-press mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-center font-semibold text-white hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink">
            {ctaPrimary} <ArrowRight data-av-arrow className="size-4 shrink-0" aria-hidden="true" />
          </Link>
          <CentreContacts lang={lang} />
        </section>
      </main>
      <PublicFooter lang={lang} about />
    </div>
  );
}
