/**
 * Optional private pack. Run with --source=<local CDI images directory> or
 * --fetch (project's existing pinned revision only). No credentials, DB or uploads.
 * With --check the bytes are verified but never written.
 */
const fs = require("node:fs/promises");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { commit, charts } = require("../lib/writing-images/registry.json");
const args = process.argv.slice(2);
const source = args.find(a => a.startsWith("--source="))?.slice(9);
const remote = args.includes("--fetch");
const check = args.includes("--check");
const output = path.join(__dirname, "..", "content", "private-writing-charts");
if (!!source === remote) throw Error("Use exactly one of --source=<directory> or --fetch");

async function get(chart) {
  if (source) return fs.readFile(path.join(source, chart.path));
  const response = await fetch("https://raw.githubusercontent.com/AsadbekAnvarov/Averna/" + commit + "/public/cdi/images/" + chart.path,
    { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (response.status !== 200 || response.headers.get("content-type")?.split(";")[0] !== "image/webp") throw Error("Unavailable: " + chart.path);
  return Buffer.from(await response.arrayBuffer());
}

async function main() {
  const pack = new Map();
  for (let i = 0; i < charts.length; i += 4) {
    await Promise.all(charts.slice(i, i + 4).map(async chart => {
      const bytes = await get(chart);
      const key = "cdi-" + chart.sha256.slice(0, 24) + ".webp";
      if (pack.has(key) || bytes.length !== chart.bytes || createHash("sha256").update(bytes).digest("hex") !== chart.sha256)
        throw Error("Integrity mismatch: " + chart.path);
      pack.set(key, bytes);
    }));
  }
  if (!check) {
    await fs.mkdir(output, { recursive: true });
    for (const [file, bytes] of pack) await fs.writeFile(path.join(output, file), bytes);
  }
  console.log((check ? "Verified" : "Packed") + " " + pack.size + " Task 1 charts, " +
    [...pack.values()].reduce((sum, image) => sum + image.length, 0) + " bytes.");
}
main().catch(err => { console.error(err.message); process.exitCode = 1; });
