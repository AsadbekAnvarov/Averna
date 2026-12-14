import registry from "./registry.json";

export type WritingImage = (typeof registry.charts)[number];

// The CDI uploader uses a prefix of the *image* SHA-256, independent of the
// HTML source SHA. Do not rely on display numbers: the catalog renumbers tasks.
const byFile = new Map<string, WritingImage>();
const bySource = new Map<string, WritingImage>();
export function chartFile(asset: WritingImage) {
  return "cdi-" + asset.sha256.slice(0, 24) + ".webp";
}
for (const chart of registry.charts) {
  byFile.set(chartFile(chart), chart);
  bySource.set(chart.sourceSha256, chart);
}
export function chartForFile(file: string) { return byFile.get(file) ?? null; }

export function chartOrigin(asset: WritingImage) {
  return "https://raw.githubusercontent.com/AsadbekAnvarov/Averna/" + registry.commit + "/public/cdi/images/" + asset.path;
}

/** Map only original CDI diagrams. Never fetch the URL stored in a task or supplied by a request. */
export function writingImageUrl(original?: string, sourceSha256?: string): string | undefined {
  const source = sourceSha256 ? bySource.get(sourceSha256) : undefined;
  if (!original) return source ? "/api/writing/charts/" + chartFile(source) : undefined;
  let url: URL;
  try { url = new URL(original); } catch { return original; }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".blob.vercel-storage.com") ||
      url.username || url.password || url.port) return original;
  const filename = url.pathname.split("/").pop() ?? "";
  const image = chartForFile(filename);
  // A contradictory content address is not a safe match even when the HTML once used this chart.
  if ((image && source && image !== source) || (!image && /^cdi-[0-9a-f]{24}\.webp$/.test(filename))) return original;
  const match = image ?? source;
  return match ? "/api/writing/charts/" + chartFile(match) : original;
}
