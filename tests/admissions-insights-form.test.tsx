import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LANDING_COPY } from "@/components/landing/copy";
import { TrialForm } from "@/components/landing/trial-form";
import { POST } from "@/app/api/public/trial/route";
import { trialPreferences, trialSources } from "@/lib/trial-preferences";

const mocks = vi.hoisted(() => ({ create: vi.fn(), notify: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: {
  financeLead: { findFirst: async () => null, create: mocks.create },
  user: { findMany: async () => [{ id: "admin" }] },
} }));
vi.mock("@/lib/notifications", () => ({ notifyUsers: mocks.notify }));
vi.mock("@/lib/security/rate-limit", () => ({ reserveLimits: async () => ({ ok: true }) }));

function submit(body: string) {
  return POST(new Request("https://averna.test/api/public/trial", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://averna.test", host: "averna.test", "x-forwarded-proto": "https" },
    body,
  }) as Parameters<typeof POST>[0]);
}

beforeEach(() => { vi.clearAllMocks(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("optional, coarse attribution on the trial request", () => {
  it.each([
    ["uz", "Averna haqida qayerdan bildingiz?", "instagram"],
    ["ru", "Как вы узнали об Averna?", "telegram"],
    ["en", "How did you hear about Averna?", "site"],
    ["en", "How did you hear about Averna?", "other"],
    ["ru", "Как вы узнали об Averna?", ""],
  ] as const)("sends only an explicit choice in %s (%s / %s)", async (lang, label, source) => {
    const send = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe("/api/public/trial");
      return submit(String(init.body));
    });
    vi.stubGlobal("fetch", send);
    const copy = LANDING_COPY[lang].form;
    render(<TrialForm lang={lang} copy={copy} />);
    fireEvent.change(screen.getByLabelText(copy.name), { target: { value: "Sample" } });
    fireEvent.change(screen.getByLabelText(copy.phone), { target: { value: "900000000" } });
    const select = screen.getByLabelText(label) as HTMLSelectElement;
    expect(select.required).toBe(false);
    expect(select.value).toBe("");
    expect(Array.from(select.options, opt => opt.value)).toEqual(["", ...trialSources]);
    if (source) fireEvent.change(select, { target: { value: source } });
    fireEvent.click(screen.getByRole("button", { name: copy.submit }));
    expect((await screen.findByRole("status")).textContent).toContain(copy.successTitle);
    expect(JSON.parse(String(send.mock.calls[0][1].body))).toEqual({
      name: "Sample", phone: "900000000", website: "", ...(source ? { source } : {}),
    });
    expect(trialPreferences(mocks.create.mock.calls[0][0].data.note)?.source).toBe(source || "unknown");
    expect(JSON.stringify(mocks.notify.mock.calls)).not.toMatch(/Instagram|Telegram|Boshqa|Sayt|Qayerdan bildi/i);
  });

  it("keeps contact details, preferences and attribution out of the entire forwarded notice", async () => {
    const response = await submit(JSON.stringify({
      name: "Sample", phone: "900000000", time: "evening", source: "telegram",
      level: "B2", days: [1, 3], waitlist: true,
    }));
    expect(response.status).toBe(200);
    expect(mocks.create.mock.calls[0][0].data).toMatchObject({
      fullName: "Sample", phone: "+998900000000", note: expect.stringContaining("Telegram"),
    });
    expect(mocks.notify).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalledWith(["admin"], {
      type: "system",
      title: "Yangi ariza: bepul sinov darsi",
      message: "Arizani koʻrish uchun qabul roʻyxatini oching.",
      link: "/admin/dashboard?tab=people#leads",
    });
  });

  it("rejects tracking data, arbitrary labels and extra source fields before storing anything", async () => {
    for (const extra of [{ source: "Instagram" }, { source: "ad-123" }, { source: ["site"] }, { source: "site", utm: "query" }]) {
      const response = await submit(JSON.stringify({ name: "Sample", phone: "900000000", ...extra }));
      expect(response.status).toBe(400);
    }
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });
});
