import type { Metadata } from "next";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { LangSwitch } from "@/components/landing/lang-switch";
import { LANDING_LANG_COOKIE, pickLandingLang } from "@/lib/landing-lang";
import { ABOUT_COPY } from "@/lib/public-copy";
import {
  Award,
  Clock,
  Sparkles,
  Brain,
  Users,
  Trophy,
  Mic,
  CalendarCheck,
  Target,
  CheckCircle2,
  Star,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Why Averna is Different",
  description:
    "Band 8.0+ teachers (one perfect 9.0), 2-hour lessons, AI feedback, daily speaking practice and live progress tracking — see why Averna students reach their target band faster.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "Why Averna is Different",
    description:
      "Band 8.0+ teachers, longer lessons, AI feedback and daily speaking practice — built to get you to your target IELTS band faster.",
    url: "/about",
  },
};

const CARD_ICONS = [
  <Brain key="brain" className="h-6 w-6 text-averna-neon" />,
  <Mic key="mic" className="h-6 w-6 text-averna-cyan" />,
  <Users key="users" className="h-6 w-6 text-amber-400" />,
  <Trophy key="trophy" className="h-6 w-6 text-amber-400" />,
  <CalendarCheck key="cal" className="h-6 w-6 text-averna-neon" />,
  <Target key="target" className="h-6 w-6 text-averna-cyan" />,
];

export default async function AboutPage() {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const lang = pickLandingLang(cookieStore.get(LANDING_LANG_COOKIE)?.value, headerList.get("accept-language"));
  const t = ABOUT_COPY[lang];

  return (
    <div lang={lang} className="min-h-screen premium-gradient">
      <div className="container mx-auto px-4 py-6 sm:py-10 max-w-5xl">
        <header className="flex items-center justify-between gap-3 mb-12">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg" aria-label="Averna">
            <Logo size={36} showText={false} />
            <span className="text-lg font-semibold tracking-tight text-white">Averna</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <LangSwitch current={lang} />
            <Button asChild className="bg-averna-primary hover:bg-averna-light text-white rounded-full px-4">
              <Link href="/auth/signin">{t.getStarted}</Link>
            </Button>
          </div>
        </header>

        <main>
          {/* Hero — clean, no duplicate floating logo or harsh neon glow */}
          <div className="text-center mb-14 animate-fade-in">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white mb-4">
              {t.heroLead} <span className="text-averna-neon">{t.heroAccent}</span> {t.heroTail}
            </h1>
            <p className="text-gray-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              {t.heroSubtitle}
            </p>
          </div>

          {/* Key differentiators */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5 mb-14">
            <div className="glass rounded-2xl p-6 sm:p-8 border border-averna-neon/25">
              <div className="flex items-center gap-3 mb-4">
                <Award className="h-9 w-9 text-amber-400 shrink-0" />
                <h2 className="text-2xl font-bold text-white">{t.teachersTitle}</h2>
              </div>
              <p className="text-gray-300 text-sm sm:text-base mb-4 leading-relaxed">{t.teachersBody}</p>
              <ul className="space-y-2.5 text-sm text-gray-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-averna-neon shrink-0 mt-0.5" />
                  <span>{t.teachersPoints[0]}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Star className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <span className="font-semibold text-amber-300">{t.teachersPoints[1]}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-averna-neon shrink-0 mt-0.5" />
                  <span>{t.teachersPoints[2]}</span>
                </li>
              </ul>
            </div>

            <div className="glass rounded-2xl p-6 sm:p-8 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <Clock className="h-9 w-9 text-averna-neon shrink-0" />
                <h2 className="text-2xl font-bold text-white">{t.lessonsTitle}</h2>
              </div>
              <p className="text-gray-300 text-sm sm:text-base mb-4 leading-relaxed">{t.lessonsBody}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-center">
                  <p className="text-xs text-gray-300">{t.typicalLabel}</p>
                  <p className="text-3xl font-bold text-gray-300 mt-1">1.5h</p>
                  <p className="text-xs text-gray-400 mt-0.5">{t.perLesson}</p>
                </div>
                <div className="rounded-xl bg-averna-neon/10 border border-averna-neon/35 p-4 text-center">
                  <p className="text-xs text-averna-neon font-medium">{t.avernaLabel}</p>
                  <p className="text-3xl font-bold text-averna-neon mt-1">2h+</p>
                  <p className="text-xs text-gray-300 mt-0.5">{t.perLesson}</p>
                </div>
              </div>
              <p className="text-sm text-gray-300 mt-4 leading-relaxed">{t.lessonsFootnote}</p>
            </div>
          </div>

          {/* Comparison table — improved contrast */}
          <div className="glass rounded-2xl p-6 sm:p-8 border border-white/10 mb-14">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">{t.tableTitle}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs uppercase tracking-wider border-b border-white/10">
                    <th className="py-3 pr-4 text-gray-300 font-medium">{t.colFeature}</th>
                    <th className="py-3 px-4 text-gray-300 font-medium text-center">{t.colTypical}</th>
                    <th className="py-3 pl-4 text-averna-neon font-semibold text-center">{t.colAverna}</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {t.rows.map(([feature, typical, averna]) => (
                    <tr key={feature} className="border-b border-white/[0.06] last:border-0">
                      <td className="py-3 pr-4 text-white font-medium">{feature}</td>
                      <td className="py-3 px-4 text-gray-300 text-center">{typical}</td>
                      <td className="py-3 pl-4 text-averna-neon text-center font-semibold">{averna}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Balanced 6-card grid (3x2 desktop, 2x3 tablet — zero orphan card) */}
          <h2 className="text-2xl font-bold text-white mb-6 text-center">{t.moreTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5 mb-14">
            {t.cards.map((card, i) => (
              <div
                key={card.title}
                className="glass rounded-2xl p-6 border border-white/10 hover:border-averna-neon/35 transition-colors"
              >
                <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.05]">
                  {CARD_ICONS[i % CARD_ICONS.length]}
                </div>
                <h3 className="text-base font-semibold text-white mb-1.5">{card.title}</h3>
                <p className="text-sm text-gray-300 leading-relaxed">{card.text}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="glass rounded-3xl p-8 sm:p-10 text-center border border-averna-neon/25">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">{t.ctaTitle}</h2>
            <p className="text-gray-300 mb-6 max-w-xl mx-auto">{t.ctaBody}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild className="bg-averna-primary hover:bg-averna-light text-white px-7 py-6 text-base rounded-xl">
                <Link href="/#trial">
                  <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" /> {t.ctaPrimary}
                </Link>
              </Button>
              <Button asChild variant="outline" className="border-white/20 text-white hover:bg-white/5 px-7 py-6 text-base rounded-xl">
                <Link href="/">{t.ctaSecondary}</Link>
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
