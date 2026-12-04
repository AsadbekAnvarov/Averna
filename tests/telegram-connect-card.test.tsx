import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { TelegramConnect, toLinkStatus } from "@/components/settings/telegram-connect";

vi.mock("@/components/ui/toast", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const LINKED = {
  available: true,
  linked: true,
  active: true,
  role: "student",
  username: "averna_student",
  firstName: "Ali",
  linkedAt: "2026-11-01T10:00:00.000Z",
  prefs: { homework: true, reminders: true, reviews: true, reports: false },
  prefKeys: ["homework", "reviews", "reminders"],
  botUrl: "https://t.me/AvernaSchoolBot",
};

describe("Settings → Telegram card", () => {
  it("shows the connection instead of an endless Loading…", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(LINKED), { status: 200 })));
    render(<TelegramConnect />);
    expect(await screen.findByText("@averna_student", { selector: "span.font-semibold" })).toBeTruthy();
    expect(screen.queryByText("Loading…")).toBeNull();
  });

  it("renders a partial status (no prefKeys / prefs) without crashing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ available: true, linked: true, active: true }), { status: 200 }))
    );
    render(<TelegramConnect />);
    expect(await screen.findByText("your Telegram", { selector: "span.font-semibold" })).toBeTruthy();
  });

  it("ends in an error with Try again when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    render(<TelegramConnect />);
    expect(await screen.findByRole("button", { name: /try again/i, hidden: true })).toBeTruthy();
  });

  it("normalises the API body", () => {
    expect(toLinkStatus({})).toBeNull();
    const s = toLinkStatus({ linked: false, available: true });
    expect(s?.prefKeys).toEqual([]);
    expect(s?.prefs.homework).toBe(false);
    expect(s?.botUrl).toBeNull();
  });
});
