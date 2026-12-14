/** Landing-page language (UZ / RU / EN). Pure and edge-safe: middleware imports it. */
export const LANDING_LANGS = ["uz", "ru", "en"] as const;
export type LandingLang = (typeof LANDING_LANGS)[number];
export const LANDING_LANG_COOKIE = "averna_lang";

export function isLandingLang(v: unknown): v is LandingLang {
  return typeof v === "string" && (LANDING_LANGS as readonly string[]).includes(v);
}

/** Saved choice first, then the browser's languages, then Uzbek. */
export function pickLandingLang(cookie: string | undefined, acceptLanguage: string | null): LandingLang {
  if (isLandingLang(cookie)) return cookie;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLandingLang(code)) return code;
  }
  return "uz";
}


/** Request header middleware sets on "/" so the root layout can render <html lang>. */
export const HTML_LANG_HEADER = "x-averna-lang";
