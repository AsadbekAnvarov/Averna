import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReadingWarmup } from "@/components/landing/reading-warmup";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe.each([
  ["uz", "Javob: Not Given", "To‘g‘ri: Not Given", /kirish narxi/],
  ["ru", "Ответ: Not Given", "Верно: Not Given", /о цене входа/],
  ["en", "Answer: Not Given", "Correct: Not Given", /price of admission/],
] as const)("Homepage example in %s", (lang, answer, corrected, explanation) => {
  it("shows the missing fact and offers more Reading without an account or network write", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { container } = render(<ReadingWarmup lang={lang} />);
    const card = within(screen.getByRole("region"));
    expect(card.queryByText(explanation)).toBeNull();
    const falseAnswer = card.getByRole("button", { name: "False" });
    fireEvent.click(falseAnswer);
    expect(falseAnswer.getAttribute("aria-pressed")).toBe("true");
    expect(card.getByRole("status").textContent).toContain(answer);
    expect(card.getByText(explanation)).toBeTruthy();
    expect(container.querySelector("mark")?.textContent).toMatch(/closes at 8 pm/);
    expect(card.getByRole("link").getAttribute("href")).toBe("/try");
    fireEvent.click(card.getByRole("button", { name: "Not Given" }));
    expect(falseAnswer.getAttribute("aria-pressed")).toBe("false");
    expect(card.getByRole("status").textContent).toContain(corrected);
    expect(fetch).not.toHaveBeenCalled();
  });
});
