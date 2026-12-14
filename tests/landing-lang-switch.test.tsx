import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

import { LangSwitch } from "@/components/landing/lang-switch";

afterEach(() => {
  cleanup();
  refresh.mockReset();
  vi.useRealTimers();
});

const pressed = () => screen.getAllByRole("button").find((b) => b.getAttribute("aria-pressed") === "true")?.textContent;

describe("landing UZ / RU / EN switch", () => {
  it("moves the pill at once and refreshes once for fast clicks", () => {
    vi.useFakeTimers();
    render(<LangSwitch current="uz" />);
    fireEvent.click(screen.getByRole("button", { name: "Русский" }));
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(pressed()).toBe("EN");
    expect(document.documentElement.lang).toBe("en");
    expect(document.cookie).toContain("averna_lang=en");
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("ignores a late page for an earlier language", () => {
    vi.useFakeTimers();
    const { rerender } = render(<LangSwitch current="uz" />);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    rerender(<LangSwitch current="ru" />);
    expect(pressed()).toBe("EN");
    rerender(<LangSwitch current="en" />);
    expect(pressed()).toBe("EN");
  });
});
