import type { MetadataRoute } from "next";

import { SITE_URL as siteUrl } from "@/lib/site";

/**
 * Only public pages belong in the sitemap — authenticated app routes are
 * intentionally excluded (see robots.ts).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: { path: string; priority: number }[] = [
    { path: "", priority: 1 },
    { path: "/about", priority: 0.8 },
    { path: "/try", priority: 0.8 },
  ];

  return routes.map(({ path, priority }) => ({
    url: `${siteUrl}${path || "/"}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority,
  }));
}
