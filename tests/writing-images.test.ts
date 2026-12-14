// @vitest-environment node
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ user: vi.fn(), limit: vi.fn(), local: vi.fn(), remote: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: m.user }));
vi.mock("@/lib/security/rate-limit", () => ({ reserveLimits: m.limit }));
vi.mock("node:fs/promises", () => ({ readFile: m.local }));

import manifest from "@/lib/writing-images/registry.json";
import { chartFile, chartForFile, chartOrigin, writingImageUrl } from "@/lib/writing-images/registry";
import * as loader from "@/lib/writing-images/load";
import { GET } from "@/app/api/writing/charts/[file]/route";

const first = manifest.charts[0];
const file = chartFile(first);
const root = "/api/writing/charts/";
const blob = "https://store.public.blob.vercel-storage.com/";
const request = (name = file) => GET(new Request("https://averna.test" + root + file), { params: Promise.resolve({ file: name }) });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", m.remote);
  m.user.mockResolvedValue({ id: "student", role: "STUDENT" });
  m.limit.mockResolvedValue({ ok: true });
  m.local.mockRejectedValue(new Error("pack not installed"));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("Task 1 chart identity", () => {
  it("maps all supplied chart bytes and HTML provenance independently of catalog positions", () => {
    expect(manifest.charts).toHaveLength(52);
    expect(new Set(manifest.charts.map(chartFile)).size).toBe(52);
    expect(new Set(manifest.charts.map(a => a.sourceSha256)).size).toBe(52);
    expect(manifest.charts.reduce((n, a) => n + a.bytes, 0)).toBe(1758382);
    for (const a of manifest.charts) {
      expect(a.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(a.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(a.path).toMatch(/^(?:writing\/)?(?:mock|writing)[\da-z.-]+\.webp$/);
      expect(a.bytes).toBeLessThan(100000);
      expect(chartForFile(chartFile(a))).toEqual(a);
      expect(writingImageUrl(blob + chartFile(a))).toBe(root + chartFile(a));
      expect(writingImageUrl(undefined, a.sourceSha256)).toBe(root + chartFile(a));
    }
    expect(manifest.charts[3].path).toBe("writing4-task1.1.webp");
    expect(manifest.charts[43].path).toBe("writing44-task1v2.webp");
    expect(manifest.charts[51].path).toBe("writing/writing52-task1-white.webp");
    expect(manifest.charts.some(a => a.path === "mock4-task1.webp")).toBe(true);
  });
  it("does not substitute different charts, generated tasks, or unrelated URL hosts", () => {
    expect(writingImageUrl(blob + file, manifest.charts[1].sourceSha256)).toBe(blob + file);
    expect(writingImageUrl(undefined, "f".repeat(64))).toBeUndefined();
    for (const url of ["https://example.test/" + file, blob + "cdi-" + "0".repeat(24) + ".webp", blob + "future.webp"]) {
      expect(writingImageUrl(url)).toBe(url);
    }
  });
  it("requires both byte count and exact SHA, including for a private offline pack", () => {
    const data = Buffer.from("synthetic");
    const a = { ...first, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
    expect(loader.matchesImage(a, data)).toBe(true);
    expect(loader.matchesImage(a, Buffer.from("different"))).toBe(false);
    expect(loader.matchesImage({ ...a, bytes: 100 }, data)).toBe(false);
  });
});

describe("Authenticated Task 1 visual route", () => {
  it("checks the account and the allowlist before any IO", async () => {
    m.user.mockResolvedValueOnce(null);
    expect((await request()).status).toBe(401);
    for (const name of ["constructor", "unknown.webp", first.path, "https://example.test/" + file, "../" + file]) {
      expect((await request(name)).status).toBe(404);
    }
    expect(m.limit).not.toHaveBeenCalled();
    expect(m.local).not.toHaveBeenCalled();
    expect(m.remote).not.toHaveBeenCalled();
  });
  it("returns only private image bytes and respects rate limits", async () => {
    m.limit.mockResolvedValueOnce({ ok: false });
    expect((await request()).status).toBe(429);
    const data = Uint8Array.from([12, 13, 14]);
    vi.spyOn(loader, "loadWritingImage").mockResolvedValueOnce(data);
    const r = await request();
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect(r.headers.get("content-type")).toBe("image/webp");
    expect(r.headers.get("cross-origin-resource-policy")).toBe("same-origin");
    expect(r.headers.has("location")).toBe(false);
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(data);
  });
  it("uses a fixed HTTPS origin only, bounds reads, rejects redirects, bad data and failed responses, and can retry", async () => {
    const response = (size: number) => new Response(new Uint8Array(size), { headers: { "content-type": "image/webp" } });
    m.local.mockResolvedValue(Buffer.from("wrong chart"));
    m.remote.mockResolvedValueOnce(response(first.bytes + 1)).mockResolvedValueOnce(response(first.bytes))
      .mockResolvedValueOnce(response(12)).mockResolvedValueOnce(new Response("secret", { status: 403 }))
      .mockRejectedValueOnce(new Error("secret"));
    for (let i = 0; i < 5; i++) {
      const r = await request();
      expect(r.status).toBe(503);
      expect(await r.text()).toBe("");
    }
    expect(m.remote).toHaveBeenCalledTimes(5);
    expect(m.remote).toHaveBeenCalledWith(chartOrigin(first), expect.objectContaining({ redirect: "error", signal: expect.any(AbortSignal) }));
    expect(chartOrigin(first)).toMatch(/^https:\/\/raw\.githubusercontent\.com\/AsadbekAnvarov\/Averna\/[a-f0-9]{40}\/public\/cdi\/images\//);
  });
});
