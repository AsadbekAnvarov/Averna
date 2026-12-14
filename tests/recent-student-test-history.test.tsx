import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { recentTestFeedback, type HistoryAttempt } from "@/lib/progress/recent-test";
import { TestHistory } from "@/components/dashboard/test-history";

const db = vi.hoisted(() => ({ iELTSTest: { findMany: vi.fn() } }));
vi.mock("@/lib/db", () => ({ db }));

const base: HistoryAttempt = {
  id: "test-1", module: "READING", score: 6.5, completedAt: new Date("2026-12-15T03:00:00Z"),
  answers: { format: "exam-v2", examId: "paper-1", title: "Revision paper" },
  aiAnalysis: { totalQuestions: 13, correctCount: 9 }, review: null,
};

describe("student attempt journal", () => {
  afterEach(cleanup);

  it("links only supported review formats and does not turn a legacy score into a dead link", () => {
    expect(recentTestFeedback(base)).toMatchObject({
      href: "/learning/reading/result/test-1", title: "Revision paper", status: "Marked by answer key", band: 6.5,
    });
    expect(recentTestFeedback({ ...base, id: "test/2", module: "LISTENING" }).href).toBe("/learning/listening/result/test%2F2");
    expect(recentTestFeedback({ ...base, module: "LISTENING", answers: { testId: "legacy" } }).href).toBeNull();
    expect(recentTestFeedback({ ...base, module: "READING", answers: { testId: "legacy" }, aiAnalysis: null }).href).toBeNull();
    expect(recentTestFeedback({ ...base, module: "READING", answers: { testId: "legacy" }, aiAnalysis: {
      correctCount: 9, totalQuestions: 13, percentage: 69.2,
    } }).href).toBe("/learning/reading/result/test-1");
  });

  it("distinguishes teacher bands from estimates and doesn't link incomplete Writing", () => {
    const essay = { ...base, module: "WRITING", answers: { essay: "Short sample", taskType: "task2", promptTitle: "Technology" } };
    expect(recentTestFeedback(essay).href).toBeNull();
    const assessed = { ...essay, aiAnalysis: {
      overallBand: 6.5, taskAchievement: 7, coherenceCohesion: 7, lexicalResource: 6, grammarAccuracy: 6,
      strengths: ["Clear argument"], weaknesses: [], recommendations: [],
    } };
    expect(recentTestFeedback(assessed)).toMatchObject({ href: "/learning/writing/result/test-1", status: "Estimated band" });
    expect(recentTestFeedback({ ...assessed, review: { band: 7 } })).toMatchObject({ status: "Teacher-reviewed band", band: 7 });
    const speech = { ...base, module: "SPEAKING", answers: { question: "Weekend plans", transcript: "I like to read." } };
    expect(recentTestFeedback(speech)).toMatchObject({ href: "/learning/speaking-test/result/test-1", status: "Estimated band" });
    expect(recentTestFeedback({ ...speech, answers: {} }).href).toBeNull();
  });

  it("queries only the current learner, caps the feed, and renders visible action text", async () => {
    db.iELTSTest.findMany.mockResolvedValueOnce([base, { ...base, id: "legacy-id", module: "LISTENING", answers: { legacy: true } }]);
    render(await TestHistory({ studentId: "self-only" }));
    expect(db.iELTSTest.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { studentId: "self-only" },
      take: 8,
      orderBy: [{ completedAt: "desc" }, { id: "desc" }],
    }));
    expect(screen.getByRole("link", { name: /open reading result.*band 6.5.*answer key/i }).getAttribute("href")).toBe("/learning/reading/result/test-1");
    expect(screen.getByText("Open result")).toBeTruthy();
    expect(screen.getByText("Detailed result not stored for this practice.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /open listening result/i })).toBeNull();
  });
});
