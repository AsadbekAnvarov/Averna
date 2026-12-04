/**
 * The public address of the site, for canonical URLs, the sitemap and Open
 * Graph. Previews and aliases still point search engines at the real domain.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://averna.uz").replace(/\/+$/, "");
