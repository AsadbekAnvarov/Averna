import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReadingWarmup } from "@/components/landing/reading-warmup";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe.each([
  ["uz", "Toʻgʻri javob: Not Given", "Toʻgʻri: Not Given", /kim moliyalashtirgani/, /fikrni rad etishi/],
  ["ru", "Правильный ответ: Not Given", "Верно: Not Given", /кто их оплатил/, /должен опровергать/],
  ["en", "The correct answer is Not Given", "Correct: Not Given", /who paid/, /must contradict/],
] as const)("Homepage example in %s", (lang, answer, corrected, explanation, contradiction) => {
  it("shows the missing fact and offers more Reading without an account or network write", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { container } = render(<ReadingWarmup lang={lang} />);
    const card = within(screen.getByRole("region"));
    expect(card.queryByText(explanation)).toBeNull();
    expect(card.queryByRole("link")).toBeNull();
    const status = card.getByRole("status");
    const response = status.closest("[data-open]");
    expect(response?.getAttribute("data-open")).toBe("false");
    expect(screen.getByRole("region").classList.contains("bg-surface-raised")).toBe(true);
    expect(card.getByText(/solar panels to supply/)).toBeTruthy();
    const falseAnswer = card.getByRole("button", { name: "False" });
    fireEvent.click(falseAnswer);
    expect(falseAnswer.getAttribute("aria-pressed")).toBe("true");
    expect(card.getByRole("status")).toBe(status);
    expect(response?.getAttribute("data-open")).toBe("true");
    expect(status.textContent).toContain(answer);
    expect(card.getByText(explanation)).toBeTruthy();
    expect(card.getByText(contradiction)).toBeTruthy();
    expect(container.querySelector("mark")?.textContent).toBe("to supply electricity to its classrooms");
    expect(falseAnswer.getAttribute("data-outcome")).toBe("wrong");
    expect(card.getByRole("button", { name: "Not Given" }).getAttribute("data-outcome")).toBe("correct");
    expect(falseAnswer.classList.contains("border-amber-400")).toBe(true);
    expect(card.getByRole("button", { name: "Not Given" }).classList.contains("border-brand-ink")).toBe(true);
    expect(card.getByRole("link").getAttribute("href")).toBe("/try");
    fireEvent.click(card.getByRole("button", { name: "Not Given" }));
    expect(falseAnswer.getAttribute("aria-pressed")).toBe("false");
    expect(status.textContent).toContain(corrected);
    expect(status.firstElementChild?.getAttribute("data-outcome")).toBe("correct");
    expect(card.queryByText(contradiction)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
