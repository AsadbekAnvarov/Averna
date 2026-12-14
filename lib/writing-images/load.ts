import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chartForFile, chartOrigin, type WritingImage } from "./registry";

// Only 52 immutable entries (1.68 MiB in total). No access decision or error is cached.
const cache = new Map<string, Promise<Uint8Array>>();

export function matchesImage(asset: WritingImage, data: Uint8Array) {
  return data.byteLength === asset.bytes && createHash("sha256").update(data).digest("hex") === asset.sha256;
}

async function load(asset: WritingImage, file: string): Promise<Uint8Array> {
  const packed = await readFile(join(process.cwd(), "content", "private-writing-charts", file)).catch(() => null);
  if (packed && matchesImage(asset, packed)) return packed;

  // Private pack absent or stale. Read only the project's pinned static resource.
  const response = await fetch(chartOrigin(asset), {
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (response.status !== 200 || !response.body || response.headers.get("content-type")?.split(";")[0] !== "image/webp") {
    await response.body?.cancel();
    throw new Error("chart_unavailable");
  }
  const reader = response.body.getReader();
  const data = new Uint8Array(asset.bytes);
  let offset = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.length > data.length) {
        await reader.cancel();
        throw new Error("chart_size");
      }
      data.set(value, offset);
      offset += value.length;
    }
  } finally { reader.releaseLock(); }
  if (offset !== data.length || !matchesImage(asset, data)) throw new Error("chart_mismatch");
  return data;
}

export function loadWritingImage(file: string) {
  const asset = chartForFile(file);
  if (!asset) throw new Error("chart_unknown");
  const existing = cache.get(file);
  if (existing) return existing;
  const pending = load(asset, file).catch(error => { cache.delete(file); throw error; });
  cache.set(file, pending);
  return pending;
}
