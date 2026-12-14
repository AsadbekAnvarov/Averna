// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  reserve: vi.fn(),
  findFirst: vi.fn(),
  create: vi.fn(),
  findAdmins: vi.fn(),
  notifyUsers: vi.fn(),
}));
vi.mock("@/lib/security/rate-limit", () => ({ reserveLimits: mocks.reserve }));
vi.mock("@/lib/notifications", () => ({ notifyUsers: mocks.notifyUsers }));
vi.mock("@/lib/db", () => ({
  db: {
    financeLead: { findFirst: mocks.findFirst, create: mocks.create },
    user: { findMany: mocks.findAdmins },
  },
}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { floorFriendly, toLandingStats } from "@/lib/landing-stats";
import { LANDING_COPY, LANDING_LANGS, pickLandingLang } from "@/components/landing/copy";
import { normalizePhone, validateTrialRequest } from "@/lib/trial-lead";
import { POST } from "@/app/api/public/trial/route";

describe("honest landing stats", () => {
  it("rounds down to a friendly floor", () => {
    expect(floorFriendly(73)).toBe(70);
    expect(floorFriendly(710)).toBe(700);
    expect(floorFriendly(1284)).toBe(1200);
    expect(floorFriendly(15_640)).toBe(15_000);
    expect(floorFriendly(0)).toBe(0);
    expect(floorFriendly(Number.NaN)).toBe(0);
  });

  it("hides figures that are too small to show", () => {
    expect(toLandingStats({ students: 70, tests: 710 })).toEqual({ students: 70, tests: 700 });
    expect(toLandingStats({ students: 12, tests: 40 })).toEqual({ students: null, tests: null });
  });
});

describe("landing language", () => {
  it("prefers the saved choice, then the browser, then Uzbek", () => {
    expect(pickLandingLang("en", "ru-RU,ru;q=0.9")).toBe("en");
    expect(pickLandingLang(undefined, "ru-RU,ru;q=0.9,en;q=0.8")).toBe("ru");
    expect(pickLandingLang(undefined, "de-DE,en;q=0.5")).toBe("en");
    expect(pickLandingLang("xx", null)).toBe("uz");
  });

  it("has the same copy keys in every language", () => {
    const shape = (o: unknown): unknown =>
      o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.length : shape(v)])) : typeof o;
    for (const lang of LANDING_LANGS) expect(shape(LANDING_COPY[lang])).toEqual(shape(LANDING_COPY.uz));
  });

  it("writes Uzbek oʻ/gʻ with the modifier letter, not an apostrophe", () => {
    const text = JSON.stringify(LANDING_COPY.uz);
    expect(text).not.toMatch(/[oOgG]['‘’`]/);
  });
});

describe("trial request validation", () => {
  it("normalises Uzbek and international phone numbers", () => {
    expect(normalizePhone("+998 90 123-45-67")).toBe("+998901234567");
    expect(normalizePhone("90 123 45 67")).toBe("+998901234567");
    expect(normalizePhone("(+7) 916 123 45 67")).toBe("+79161234567");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("call me maybe")).toBeNull();
  });

  it("accepts names in any script and rejects links or digits", () => {
    expect(validateTrialRequest({ name: "Oʻgʻiloy", phone: "901234567" }).ok).toBe(true);
    expect(validateTrialRequest({ name: "Азиза", phone: "+998901234567", time: "evening" }).ok).toBe(true);
    expect(validateTrialRequest({ name: "http://spam.example", phone: "901234567" })).toEqual({ ok: false, error: "invalid_name" });
    expect(validateTrialRequest({ name: "Ali", phone: "12" })).toEqual({ ok: false, error: "invalid_phone" });
    expect(validateTrialRequest({ name: "Ali", phone: "901234567", extra: 1 })).toEqual({ ok: false, error: "invalid" });
  });
});

describe("POST /api/public/trial", () => {
  const request = (body: unknown, headers: Record<string, string> = {}) =>
    new Request("https://averna.uz/api/public/trial", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://averna.uz", host: "averna.uz", "x-forwarded-proto": "https", ...headers },
      body: JSON.stringify(body),
    }) as unknown as Parameters<typeof POST>[0];

  beforeEach(() => {
    vi.resetAllMocks();
    mocks.reserve.mockResolvedValue({ ok: true });
    mocks.findFirst.mockResolvedValue(null);
    mocks.create.mockResolvedValue({});
    mocks.findAdmins.mockResolvedValue([{ id: "admin-1" }]);
    mocks.notifyUsers.mockResolvedValue(undefined);
  });

  it("stores a new admissions lead and notifies admins", async () => {
    const res = await POST(request({ name: "Aziza", phone: "90 123 45 67", time: "morning" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(mocks.create).toHaveBeenCalledWith({
      data: { fullName: "Aziza", phone: "+998901234567", note: "Manba: bosh sahifa (bepul sinov darsi) · Qulay vaqt: ertalab" },
    });
    expect(mocks.notifyUsers).toHaveBeenCalledWith(["admin-1"], expect.objectContaining({ link: "/admin/dashboard?tab=people#leads" }));
  });

  it("does not store the same phone twice in a day", async () => {
    mocks.findFirst.mockResolvedValue({ id: "lead-1" });
    const res = await POST(request({ name: "Aziza", phone: "+998901234567" }));
    expect(res.status).toBe(200);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("answers bots that fill the honeypot with a silent success", async () => {
    const res = await POST(request({ name: "Bot", phone: "+998901234567", website: "http://x" }));
    expect(res.status).toBe(200);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.reserve).not.toHaveBeenCalled();
  });

  it("rejects cross-site posts and rate-limits by address", async () => {
    expect((await POST(request({ name: "Ali", phone: "901234567" }, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    mocks.reserve.mockResolvedValue({ ok: false, retryAfterSeconds: 60 });
    const limited = await POST(request({ name: "Ali", phone: "901234567" }));
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ ok: false, error: "rate_limited" });
  });

  it("returns a field code for invalid input", async () => {
    const res = await POST(request({ name: "Ali", phone: "1" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: "invalid_phone" });
  });
});
