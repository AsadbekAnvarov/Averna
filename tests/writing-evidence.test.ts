import { describe, expect, it } from "vitest";
import { beforeAfter, comparison, sourceSentence } from "@/lib/mistakes/writing-evidence";
import { checkTransfer, transferChallenge, transferReceipt, transferView, TRANSFER_DELAY } from "@/lib/mistakes/transfer";

const base = {
  id: "c1", studentId: "s1", createdAt: new Date("2026-01-01T00:00:00Z"),
  wrong: "People is friendly.", right: "People are friendly.",
};
const due = +base.createdAt + TRANSFER_DELAY;
describe("Applying a correction to a new example", () => {
  it("unlocks on the server after two days, without sending the solution", () => {
    expect(transferView(base, undefined, due - 1)).toEqual({ state: "waiting", dueAt: "2026-01-03T00:00:00.000Z" });
    const exercise = transferChallenge(base)!;
    expect(checkTransfer(base, exercise.answer, due - 1)).toBeNull();
    expect(transferView(base, undefined, due)).toEqual({ state: "ready", prompt: exercise.prompt });
    expect(checkTransfer(base, base.right, due)).toBe(false);
    expect(checkTransfer(base, exercise.prompt, due)).toBe(false);
    expect(checkTransfer(base, exercise.answer, due)).toBe(true);
    expect(transferView(base, new Date(due), due)?.state).toBe("passed");
  });
  it("does not reuse the same sentence, guess an unsupported rule or accept an unchanged error", () => {
    const a = transferChallenge(base)!;
    const b = transferChallenge({ wrong: a.prompt, right: a.answer });
    expect(b?.prompt).not.toBe(a.prompt);
    expect(transferChallenge({ wrong: "This essay is short", right: "This essay is concise" })).toBeNull();
    expect(transferChallenge({ wrong: "People is here", right: "People is here and children are too" })).toBeNull();
    expect(transferChallenge({ wrong: "Despite of the cost", right: "Despite the cost" })).not.toBeNull();
  });
  it("uses an opaque, account- and generation-specific receipt", () => {
    expect(transferReceipt(base)).not.toContain("People");
    expect(transferReceipt(base)).not.toBe(transferReceipt({ ...base, studentId: "s2" }));
    expect(transferReceipt(base)).not.toBe(transferReceipt({ ...base, createdAt: new Date(due) }));
  });
});

const row = (id: string, essay: string, taskType = "task1") => ({
  id, completedAt: new Date("2026-01-01"), answers: { essay, taskType }, review: null,
});
describe("Evidence in the Writing result", () => {
  it("only uses text present in the original answer", () => {
    expect(sourceSentence("Earlier. People is moving away. Later.", "People is")).toBe("People is moving away.");
    expect(sourceSentence("A submitted essay.", "not in the essay")).toBeNull();
  });
  it("does not compare incompatible submissions, blank answers or one attempt with itself", () => {
    const first = row("a", "Sales were 30%.");
    expect(beforeAfter(first, first, "task1")).toBeNull();
    expect(beforeAfter(first, row("b", "Really, really.", "task2"), "task1")).toBeNull();
    expect(beforeAfter(first, row("b", "  "), "task1")).toBeNull();
    expect(beforeAfter(first, null, "task1")).toBeNull();
  });
  it("quotes the two real answers and identifies the wording, not a fabricated score", () => {
    const evidence = beforeAfter(row("a", "Exports were 20%."), row("b", "Exports fell by 10%."), "task1")!;
    expect(evidence.before.right).toBe("Exports were 20%.");
    expect(evidence.after.marker).toBe("fell");
    expect(evidence.after.left + evidence.after.marker + evidence.after.right).toBe("Exports fell by 10%.");
    expect(evidence.before.criterion).toBeNull();
    expect(beforeAfter(row("a", "The first essay.", "task2"), row("b", "For instance, there are libraries.", "task2"), "task2")?.after.marker).toBe("For instance");
  });
  const review = { aiBand: 6, band: 6.5, comment: "Clarify the trend.", criteria: { taskAchievement: 6.5, grammarAccuracy: 6 } };
  const ai = { source: "ai", overallBand: 6, taskAchievement: 6, grammarAccuracy: 6, detailedFeedback: "Add a comparison." };
  it("compares only real matching assessment records and explicitly rated criteria", () => {
    const result = comparison(ai, review, "task1")!;
    expect(result.rows).toHaveLength(2);
    expect(result.aiNote).toBe(ai.detailedFeedback);
    expect(result.teacherNote).toBe(review.comment);
    expect(result.rows[1].initial).toBe(result.rows[1].reviewed);
    expect(comparison({ ...ai, source: "heuristic" }, review, "task1")).toBeNull();
    expect(comparison(ai, { ...review, aiBand: 5 }, "task1")).toBeNull();
    expect(comparison(ai, { ...review, comment: null }, "task1")?.teacherNote).toBe("");
    expect(comparison(ai, null, "task1")).toBeNull();
  });
});
