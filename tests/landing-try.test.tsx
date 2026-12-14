import type { ComponentPropsWithoutRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import TryPage, { generateMetadata } from "@/app/try/page";
import { LANDING_LANGS } from "@/lib/landing-lang";
import { Diagnostic } from "@/components/landing/diagnostic";
import { SampleReview } from "@/components/landing/sample-review";
import { TRY_COPY, edits } from "@/components/landing/try-copy";

const choice = vi.hoisted(() => ({ lang: "uz" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: choice.lang }) }),
  headers: async () => ({ get: () => "en" }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: (props: ComponentPropsWithoutRef<"a">) => <a {...props} />,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function selectAnswer(index: number) {
  fireEvent.click(screen.getAllByRole("radio")[index]);
}

function click(label: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
}

describe.each(LANDING_LANGS)("public diagnostic in %s", (lang) => {
  it("works without login or network and explains False/Not Given confusion", async () => {
    choice.lang = lang;
    const noNetwork = vi.fn();
    vi.stubGlobal("fetch", noNetwork);
    const t = TRY_COPY[lang];
    const { container } = render(await TryPage());
    expect(container.querySelectorAll('[data-filled="true"]')).toHaveLength(1);
    expect((await generateMetadata()).title).toBe(t.title);
    expect(container.firstElementChild?.getAttribute("lang")).toBe(lang);
    expect(screen.getByRole("heading", { level: 1, name: t.title })).toBeTruthy();
    expect(screen.getByRole("link", { name: t.demo.title }).getAttribute("href")).toBe("#correction");
    expect((screen.getByRole("button", { name: t.next }) as HTMLButtonElement).disabled).toBe(true);
    selectAnswer(1);
    click(t.next);
    selectAnswer(2);
    click(t.back);
    expect((screen.getByRole("radio", { name: "6 pm" }) as HTMLInputElement).checked).toBe(true);
    click(t.next);
    expect((screen.getByRole("radio", { name: "Not Given" }) as HTMLInputElement).checked).toBe(true);
    click(t.next);
    selectAnswer(1);
    click(t.finish);
    expect(screen.getByRole("status").textContent).toContain(t.assessment.confusion);
    expect(screen.getByRole("status").textContent).toContain("1 / 3");
    for (const reason of t.why) expect(screen.getByText(reason)).toBeTruthy();
    expect(container.querySelector('a[href="/about#trial"]')).toBeTruthy();
    click(t.retry);
    expect((screen.getByRole("button", { name: t.next }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
    expect(noNetwork).not.toHaveBeenCalled();
  });
});

describe("honest question-specific feedback", () => {
  it.each([
    [[1, 1, 2], 3, "perfect", 3],
    [[0, 1, 2], 2, "fact", 0],
    [[1, 0, 2], 2, "contradiction", 1],
    [[1, 1, 0], 2, "unknown", 2],
    [[0, 0, 0], 0, "fact", 0],
  ] as const)("answers %j give %i correct", (choices, score, type, exercise) => {
    const t = TRY_COPY.en;
    render(<Diagnostic lang="en" bookingLabel="Book" />);
    choices.forEach((answer, i) => {
      selectAnswer(answer);
      click(i === 2 ? t.finish : t.next);
    });
    const report = screen.getByRole("status");
    expect(report.textContent).toContain(`${score} / 3`);
    expect(report.textContent).toContain(t.assessment[type]);
    expect(report.textContent).toContain(t.exercise[exercise]);
    expect(report.textContent).not.toMatch(/\bband\b/i);
  });

  it("preserves an in-progress answer when language changes", () => {
    const { rerender } = render(<Diagnostic lang="uz" bookingLabel="Book" />);
    selectAnswer(0);
    rerender(<Diagnostic lang="ru" bookingLabel="Book" />);
    expect((screen.getByRole("radio", { name: "8 pm" }) as HTMLInputElement).checked).toBe(true);
    click(TRY_COPY.ru.next);
    expect(screen.getByText(TRY_COPY.ru.classify)).toBeTruthy();
  });
});

describe("the 30-second text correction", () => {
  it("does not auto-start, supports pause, resume, finish, replay and direct seeking", () => {
    const t = TRY_COPY.ru.demo;
    vi.useFakeTimers();
    const { container } = render(<SampleReview lang="ru" />);
    const current = within(container.querySelector<HTMLElement>('[aria-live="polite"]')!);
    act(() => { vi.advanceTimersByTime(10000); });
    expect(current.getByText(edits[0])).toBeTruthy();
    click(t.play);
    act(() => { vi.advanceTimersByTime(7000); });
    expect(current.getByText(edits[1])).toBeTruthy();
    click(t.pause);
    act(() => { vi.advanceTimersByTime(30000); });
    expect(current.getByText(edits[1])).toBeTruthy();
    click(t.resume);
    act(() => { vi.advanceTimersByTime(23000); });
    expect(current.getByText(edits[3])).toBeTruthy();
    expect(screen.getByText("0:30 / 0:30")).toBeTruthy();
    click(t.replay);
    expect(current.getByText(edits[0])).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /0:15/ }));
    expect(current.getByText(edits[2])).toBeTruthy();
    expect(screen.getByRole("button", { name: t.resume })).toBeTruthy();
    const transcript = container.querySelector("details")!;
    expect(transcript.querySelectorAll("li")).toHaveLength(4);
    t.notes.forEach((note) => expect(transcript.textContent).toContain(note));
  });
});
