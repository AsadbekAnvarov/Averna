import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { LANDING_LANG_COOKIE, pickLandingLang } from "@/lib/landing-lang";
import { TrialPassCard } from "./trial-pass-card";

export const metadata: Metadata = {
  title: "Averna Learning Centre",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default async function TrialPassPage() {
  const [prefs, request] = await Promise.all([cookies(), headers()]);
  const lang = pickLandingLang(prefs.get(LANDING_LANG_COOKIE)?.value, request.get("accept-language"));
  return <TrialPassCard lang={lang} />;
}
