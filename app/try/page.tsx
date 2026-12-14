import type { Metadata } from "next";
import publicTheme from "@/components/landing/public-theme.module.css";
import { cookies, headers } from "next/headers";
import { ArrowDown } from "lucide-react";
import { LANDING_COPY, LANDING_LANG_COOKIE, pickLandingLang } from "@/components/landing/copy";
import { PublicHeader, PublicFooter } from "@/components/landing/public-shell";
import { TRY_COPY } from "@/components/landing/try-copy";
import { Diagnostic } from "@/components/landing/diagnostic";
import { SampleReview } from "@/components/landing/sample-review";

async function language() {
  const [jar, request] = await Promise.all([cookies(), headers()]);
  return pickLandingLang(jar.get(LANDING_LANG_COOKIE)?.value, request.get("accept-language"));
}

export async function generateMetadata(): Promise<Metadata> {
  const { title, intro: description } = TRY_COPY[await language()];
  return {
    title, description,
    alternates: { canonical: "/try" },
    openGraph: { title, description, url: "/try", siteName: "Averna Learning Centre" },
    twitter: { card: "summary", title, description },
  };
}

export default async function TryPage() {
  const lang = await language();
  const t = TRY_COPY[lang];
  return (
    <div lang={lang} className={publicTheme.page + " min-h-screen"}>
      <PublicHeader lang={lang} />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.title}</h1>
        <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-ink-soft">{t.intro}</p>
        <a className="mt-2 inline-flex min-h-11 items-center gap-2 rounded text-sm font-semibold text-brand-ink underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2" href="#correction">
          {t.demo.title} <ArrowDown className="size-4" aria-hidden="true" />
        </a>
        <Diagnostic lang={lang} bookingLabel={LANDING_COPY[lang].hero.ctaPrimary} />
        <SampleReview lang={lang} />
      </main>
      <PublicFooter lang={lang} />
    </div>
  );
}
