// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ teacher: vi.fn(), enrolled: vi.fn(), receipts: vi.fn() }));
vi.mock("@/lib/db", () => ({
  db: {
    teacher: { findFirst: mock.teacher },
    student: { findMany: mock.enrolled },
    activityLog: { findMany: mock.receipts },
  },
}));
import { transferReceipt, TRANSFER_DELAY, TRANSFER_ACTION } from "@/lib/mistakes/transfer";
import { correctionEvidence, loadCorrectionImpact, IMPACT_PAGE_SIZE, IMPACT_CARD_LIMIT } from "@/lib/teacher/correction-impact";

const now = Date.now();
const card = {
  id: "private-card", studentId: "s1", createdAt: new Date(now - 2 * TRANSFER_DELAY),
  wrong: "People is tired after a long day.", right: "People are tired after a long day.",
  practiceCount: 90, note: "private note",
};
const receipt = { id: transferReceipt(card), studentId: "s1", createdAt: new Date(now - TRANSFER_DELAY) };
const student = { id: "s1", user: { name: "Student One" }, mistakeEntries: [card] };

beforeEach(() => {
  vi.resetAllMocks();
  mock.teacher.mockResolvedValue({ id: "t1", groups: [{ id: "g1", name: "Group One" }] });
  mock.enrolled.mockResolvedValue([student]);
  mock.receipts.mockResolvedValue([receipt]);
});

describe("teacher correction transfer evidence", () => {
  it("separates matched, ready, waiting and unsupported edits without assuming recall is transfer", () => {
    const result = correctionEvidence("s1", [
      card, { ...card, id: "ready" }, { ...card, id: "waiting", createdAt: new Date(now - 1) },
      { ...card, id: "recall", wrong: "too broad", right: "more specific" },
      { ...card, studentId: "s2" },
    ], new Map([[receipt.id, receipt]]), now);
    expect(result).toMatchObject({ matched: 1, ready: 1, waiting: 1, unsupported: 1 });
    expect(result.evidence[0]).toMatchObject({ category: "Plural agreement · be", matched: receipt.createdAt });
    expect(result.evidence).toHaveLength(3);
    expect(JSON.stringify(result)).not.toMatch(/People|private|practiceCount|s1|new library/);
  });
  it("rejects another account's, early, future and re-created card receipts", () => {
    for (const invalid of [
      { ...receipt, studentId: "s2" }, { ...receipt, createdAt: new Date(now - TRANSFER_DELAY - 1) },
      { ...receipt, createdAt: new Date(now + 1) }, { ...receipt, id: "different" },
    ]) {
      expect(correctionEvidence("s1", [card], new Map([[receipt.id, invalid]]), now).matched).toBe(0);
    }
    const replaced = { ...card, createdAt: new Date(card.createdAt.getTime() + 1) };
    expect(correctionEvidence("s1", [replaced], new Map([[receipt.id, receipt]]), now).matched).toBe(0);
  });
  it("never opens a foreign group or a missing teacher profile", async () => {
    expect(await loadCorrectionImpact("u1", "foreign", 0)).toBeNull();
    mock.teacher.mockResolvedValueOnce(null);
    expect(await loadCorrectionImpact("u2", undefined, 0)).toBeNull();
    expect(mock.enrolled).not.toHaveBeenCalled();
    expect(mock.receipts).not.toHaveBeenCalled();
  });
  it("scopes both enrolment and matching receipts, returning no student text or notes", async () => {
    const result = await loadCorrectionImpact("u1", "g1", 1);
    expect(mock.teacher.mock.calls[0][0].where).toEqual({ userId: "u1", user: { role: "TEACHER" } });
    const query = mock.enrolled.mock.calls[0][0];
    expect(query).toMatchObject({
      where: { groupId: "g1", group: { teacherId: "t1", teacher: { userId: "u1" } }, user: { role: "STUDENT" } },
      take: IMPACT_PAGE_SIZE + 1, skip: IMPACT_PAGE_SIZE,
      select: { mistakeEntries: { take: IMPACT_CARD_LIMIT } },
    });
    expect(JSON.stringify(query.select)).not.toMatch(/email|note|ieltsTests|answers/);
    expect(mock.receipts.mock.calls[0][0].where).toEqual({
      student: query.where, action: TRANSFER_ACTION, studentId: { in: ["s1"] }, id: { in: [receipt.id] },
    });
    expect(result?.students[0]).toMatchObject({ name: "Student One", matched: 1, ready: 0 });
    expect(JSON.stringify(result)).not.toMatch(/private|People|practiceCount|wrong|right/);
  });
  it("does not query the next page's receipts, and does not turn a storage error into zero evidence", async () => {
    const rows = Array.from({ length: IMPACT_PAGE_SIZE }, (_, i) => ({
      ...student, id: "visible-" + i, mistakeEntries: [],
    }));
    mock.enrolled.mockResolvedValueOnce([...rows, student]);
    const result = await loadCorrectionImpact("u1", undefined, 0);
    expect(result?.hasNext).toBe(true);
    expect(result?.students).toHaveLength(IMPACT_PAGE_SIZE);
    expect(mock.receipts).not.toHaveBeenCalled();
    mock.receipts.mockRejectedValueOnce(new Error("storage unavailable"));
    await expect(loadCorrectionImpact("u1", undefined, 0)).rejects.toThrow("storage unavailable");
  });
});
