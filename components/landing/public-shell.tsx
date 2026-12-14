import Link from "next/link";
import { ArrowUpRight, Facebook, Instagram, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { LANDING_COPY, type LandingLang } from "./copy";
import { LangSwitch } from "./lang-switch";

// Public contacts supplied by the centre at https://taplink.cc/averna_lc.
// The Telegram channel publishes news; the manager handles admissions.
const contacts = {
  phone: "tel:+998913006600",
  manager: "https://t.me/avernalcmanager",
  map: "https://maps.app.goo.gl/nrrP1TPuxxkjaiPz5",
};
const socials = [
  { label: "Instagram", href: "https://www.instagram.com/averna_lc/", Icon: Instagram },
  { label: "Telegram", href: "https://t.me/averna_lc", Icon: Send },
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61583248401582", Icon: Facebook },
];

const copy = {
  uz: { contact: "Markaz bilan bogʻlanish", manager: "Administratorga yozish", map: "Xaritada koʻrish", follow: "Ijtimoiy tarmoqlar", home: "Bosh sahifa" },
  ru: { contact: "Связаться с центром", manager: "Написать администратору", map: "На карте", follow: "Averna в соцсетях", home: "Главная" },
  en: { contact: "Contact the centre", manager: "Message admissions", map: "Get directions", follow: "Follow Averna", home: "Home" },
};

const focus = "rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-ink";
const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export function PublicHeader({ lang, showSignIn = true }: { lang: LandingLang; showSignIn?: boolean }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 pt-[max(1rem,env(safe-area-inset-top))] min-[360px]:px-4 sm:px-6">
      <Link href="/" className={`flex min-h-11 min-w-11 items-center gap-1.5 ${focus}`} aria-label="Averna">
        <LogoMark size={28} />
        <span className="text-base font-semibold tracking-tight text-ink sm:text-lg">Averna</span>
      </Link>
      <div className="flex flex-wrap items-center gap-1 sm:gap-4">
        <LangSwitch current={lang} />
        {showSignIn && (
          <Link href="/auth/signin" className={`av-press inline-flex min-h-11 min-w-11 items-center justify-center border border-line-strong px-2 text-sm font-semibold text-ink hover:border-brand-ink/50 sm:px-5 ${focus}`}>
            {LANDING_COPY[lang].nav.signIn}
          </Link>
        )}
      </div>
    </header>
  );
}

export function CentreContacts({ lang }: { lang: LandingLang }) {
  const t = copy[lang];
  const items = [
    { Icon: Phone, text: "+998 91 300 66 00", href: contacts.phone },
    { Icon: MessageCircle, text: t.manager, href: contacts.manager },
    { Icon: MapPin, text: t.map, href: contacts.map },
  ];
  return (
    <nav aria-label={t.contact} className="mt-6 border-t border-line pt-5 text-left">
      <p className="mb-2 text-sm font-semibold text-ink">{t.contact}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {items.map(({ Icon, text, href }) => (
          <li key={href}>
            <a href={href} {...(href !== contacts.phone ? external : {})}
              className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-soft hover:text-brand-ink ${focus}`}>
              <Icon aria-hidden="true" className="size-4 shrink-0 text-brand-ink" />
              {text}
              {href === contacts.manager && <span className="sr-only"> (Telegram)</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function PublicFooter({ lang, about = false, showSignIn = true }: { lang: LandingLang; about?: boolean; showSignIn?: boolean }) {
  const t = LANDING_COPY[lang];
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="flex items-center gap-2 text-base font-semibold text-ink">
              <LogoMark size={30} /> Averna Learning Centre
            </p>
            <p className="mt-2 text-sm text-ink-muted">{t.footer.location}</p>
          </div>
          <nav aria-label={copy[lang].follow}>
            <p className="mb-2 text-sm font-semibold text-ink">{copy[lang].follow}</p>
            <ul className="flex flex-wrap gap-2">
              {socials.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a href={href} {...external}
                    className={`av-press group inline-flex min-h-11 items-center gap-2 border border-line px-3 text-sm font-medium text-ink transition-colors hover:border-brand-ink/50 hover:bg-brand/5 ${focus}`}>
                    <Icon aria-hidden="true" className="size-4 text-brand-ink" />
                    {label}
                    <ArrowUpRight data-av-arrow aria-hidden="true" className="size-3.5 text-ink-muted group-hover:text-brand-ink" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-6 flex flex-col-reverse justify-between gap-1 border-t border-line pt-4 text-sm text-ink-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Averna Learning Centre. {t.footer.rights}</p>
          <div className="flex gap-5">
            <Link href={about ? "/" : "/about"} className={`inline-flex min-h-11 items-center hover:text-ink ${focus}`}>{about ? copy[lang].home : t.nav.about}</Link>
            {showSignIn && <Link href="/auth/signin" className={`inline-flex min-h-11 items-center hover:text-ink ${focus}`}>{t.nav.signIn}</Link>}
          </div>
        </div>
      </div>
    </footer>
  );
}
