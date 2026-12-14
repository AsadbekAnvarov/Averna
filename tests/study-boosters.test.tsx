import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildMockRematch } from "@/lib/study/mock-rematch";
import { summarizeClassMistakes } from "@/lib/study/class-mistakes";
import { nextFocusPlan } from "@/lib/study/next-session";
import { SessionDuration } from "@/components/study/session-duration";
import { MockRematchSession } from "@/components/study/mock-rematch-session";

afterEach(cleanup);

const evidence = { weakest: null, confidence: "insufficient", dataPoints: 0 } as const;

describe("session duration", () => {
  it("allocates all selected minutes with substantive changes to the exercises", () => {
    for (const n of [5, 15, 30] as const) {
      const plan = nextFocusPlan(evidence, 3, n);
      expect(plan.steps.reduce((sum, step) => sum + step.minutes, 0)).toBe(n);
      expect(plan.personalised).toBe(false);
      expect(plan.steps).toHaveLength(n === 5 ? 1 : n === 15 ? 3 : 4);
    }
  });
  it("changes the active step and timer from the same title when duration changes", () => {
    render(<SessionDuration plans={{ 5: nextFocusPlan(evidence, 0, 5), 15: nextFocusPlan(evidence, 0), 30: nextFocusPlan(evidence, 0, 30) }} />);
    fireEvent.click(screen.getByRole("button", { name: /5 minutes one focused/i }));
    expect(screen.getByRole("heading", { name: "Your next 5 minutes" })).toBeTruthy();
    expect(screen.getByText("05:00")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /30 minutes practice and/i }));
    expect(screen.getByRole("heading", { name: "Your next 30 minutes" })).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Session steps" })).getAllByRole("listitem")).toHaveLength(4);
  });
});

describe("rematch", () => {
  it("selects missed types and real teacher criteria, without using answers or heuristic estimates", () => {
    const plan = buildMockRematch([
      { module: "READING", aiAnalysis: { format: "exam-v2", items: [
        { kind: "tfng", correct: false, given: "private fixture" },
        { kind: "tfng", correct: true }, { kind: "mcq", correct: true },
      ] } },
      { module: "WRITING", aiAnalysis: { source: "heuristic", grammarAccuracy: 1 }, review: { criteria: { taskAchievement: 5, grammarAccuracy: 7 } } },
      { module: "SPEAKING", aiAnalysis: { source: "heuristic", fluency: 2, lexical: 7 } },
    ]);
    expect(plan.targeted).toBe(2);
    expect(plan.minutes).toBe(12);
    expect(plan.steps[0].drill.key).toBe("reading-inference");
    expect(plan.steps[0].reason).toMatch(/1 of 2/);
    expect(plan.steps[1].drill.key).toBe("writing-task");
    expect(JSON.stringify(plan)).not.toContain("private fixture");
    expect(new Set(plan.steps.map((s) => s.drill.key)).size).toBe(3);
  });
  it("never implies personalisation when no mistake evidence was stored", () => {
    const plan = buildMockRematch([]);
    expect(plan.targeted).toBe(0);
    expect(plan.steps.every((s) => s.reason.startsWith("Mixed practice"))).toBe(true);
  });
  it("shows explanation only after a choice and supports audio fallback", () => {
    render(<MockRematchSession plan={buildMockRematch([])} />);
    const check = screen.getByRole("button", { name: "Check answer" }) as HTMLButtonElement;
    expect(check.disabled).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "False" }));
    fireEvent.click(check);
    expect(screen.getByText("Here’s the better answer")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next example" }));
    fireEvent.click(screen.getByRole("button", { name: "Play practice audio" }));
    expect(screen.getByRole("status").textContent).toMatch(/No local English voice/);
    fireEvent.click(screen.getByRole("button", { name: "Show transcript" }));
    expect(screen.getByText(/move the group session to Wednesday/)).toBeTruthy();
  });
});

describe("shared class mistakes", () => {
  it("requires three different students and exposes no identifiable fields", () => {
    const data = summarizeClassMistakes([
      { studentId: "priv-one", errorTags: ["inference", "spelling", "unrecognized"] },
      { studentId: "priv-one", errorTags: ["spelling", "spelling"] },
      { studentId: "priv-two", errorTags: ["inference", "spelling"] },
      { studentId: "priv-three", errorTags: ["inference"] },
    ]);
    expect(data.map((x) => [x.tag, x.studentCount])).toEqual([["inference", 3]]);
    expect(JSON.stringify(data)).not.toContain("priv-");
  });
});
