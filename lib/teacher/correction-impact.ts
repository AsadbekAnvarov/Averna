import { db } from "@/lib/db";
import { transferCategory, transferReceipt, TRANSFER_ACTION, TRANSFER_DELAY } from "@/lib/mistakes/transfer";

export const IMPACT_PAGE_SIZE = 12;
export const IMPACT_CARD_LIMIT = 100;

type Card = { studentId: string; id: string; createdAt: Date; wrong: string; right: string };
type Receipt = { studentId: string; id: string; createdAt: Date };
type Evidence = { category: string; saved: Date; due: Date; matched: Date | null; state: "matched" | "ready" | "waiting" };

/** A recall or a submitted essay cannot substitute for a new-context receipt. */
export function correctionEvidence(studentId: string, cards: Card[], receipts: Map<string, Receipt>, now: number) {
  const evidence: Evidence[] = [];
  let unsupported = 0;
  for (const card of cards) {
    if (card.studentId !== studentId || card.createdAt.getTime() > now) continue;
    const category = transferCategory(card);
    if (!category) {
      unsupported++;
      continue;
    }
    const id = transferReceipt(card);
    const receipt = receipts.get(id);
    const due = new Date(card.createdAt.getTime() + TRANSFER_DELAY);
    const matched = receipt?.studentId === studentId && receipt.id === id &&
      receipt.createdAt >= due && receipt.createdAt.getTime() <= now ? receipt.createdAt : null;
    const state = matched ? "matched" : due.getTime() > now ? "waiting" : "ready";
    evidence.push({ category, saved: card.createdAt, due, matched, state });
  }
  return {
    evidence, unsupported,
    matched: evidence.filter((e) => e.state === "matched").length,
    ready: evidence.filter((e) => e.state === "ready").length,
    waiting: evidence.filter((e) => e.state === "waiting").length,
  };
}

/** Server only. Group selection is never the authorization boundary. Scope
 * the enrolment and the receipt query independently to the current teacher.
 * Read only correction pairs needed by the v2 matcher; no essays or notes.
 */
export async function loadCorrectionImpact(userId: string, selected: string | undefined, page: number) {
  const teacher = await db.teacher.findFirst({
    where: { userId, user: { role: "TEACHER" } },
    select: { id: true, groups: { select: { id: true, name: true }, orderBy: [{ name: "asc" }, { id: "asc" }] } },
  });
  if (!teacher) return null;
  const groups = teacher.groups;
  const group = selected === undefined ? groups[0] : groups.find((g) => g.id === selected);
  if (!group) return selected === undefined ? { groups, group: null, students: [], hasNext: false } : null;
  const scope = {
    groupId: group.id,
    group: { teacherId: teacher.id, teacher: { userId, user: { role: "TEACHER" as const } } },
    user: { role: "STUDENT" as const },
  };
  const enrolled = await db.student.findMany({
    where: scope,
    select: {
      id: true,
      user: { select: { name: true } },
      mistakeEntries: {
        select: { id: true, studentId: true, createdAt: true, wrong: true, right: true },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: IMPACT_CARD_LIMIT,
      },
    },
    orderBy: [{ user: { name: "asc" } }, { id: "asc" }],
    take: IMPACT_PAGE_SIZE + 1,
    skip: page * IMPACT_PAGE_SIZE,
  });
  const visible = enrolled.slice(0, IMPACT_PAGE_SIZE);
  const ids = visible.flatMap((s) => s.mistakeEntries.filter((card) => card.studentId === s.id).map(transferReceipt));
  const receipts = ids.length ? await db.activityLog.findMany({
    where: {
      id: { in: ids }, studentId: { in: visible.map((s) => s.id) },
      student: scope, action: TRANSFER_ACTION,
    },
    select: { id: true, studentId: true, createdAt: true },
  }) : [];
  const byId = new Map(receipts.map((r) => [r.id, r]));
  const now = Date.now();
  const students = visible.map((s) => ({
    id: s.id, name: s.user.name || "Student",
    ...correctionEvidence(s.id, s.mistakeEntries, byId, now),
  }));
  return { groups, group, students, hasNext: enrolled.length > IMPACT_PAGE_SIZE };
}
