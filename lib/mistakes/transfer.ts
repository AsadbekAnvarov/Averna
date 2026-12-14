import { createHash } from "node:crypto";
import { correctionMatches, normalizeCorrection } from "./rules";

type Pair = readonly [prompt: string, answer: string];
type Trap = { label: string; from: RegExp; to: RegExp; examples: readonly Pair[] };

// A deliberately finite bank: never use an AI label as evidence the learner
// corrected a known pattern. A new topic must exercise the same edit.
const TRAPS: Trap[] = [
  { label: "Plural agreement · be", from: /\b(?:people|they|children) is\b/, to: /\b(?:people|they|children) are\b/, examples: [
    ["People is moving to smaller towns.", "People are moving to smaller towns."],
    ["Children is reading more books at home.", "Children are reading more books at home."],
  ] },
  { label: "Plural agreement · have", from: /\b(?:people|children|they) has\b/, to: /\b(?:people|children|they) have\b/, examples: [
    ["People has more transport options today.", "People have more transport options today."],
    ["Children has access to a new library.", "Children have access to a new library."],
  ] },
  { label: "Agreement with a quantity", from: /\b(?:the number of|the proportion of|the percentage of)\b.{1,70}\b(?:are|were|have)\b/, to: /\b(?:the number of|the proportion of|the percentage of)\b.{1,70}\b(?:is|was|has)\b/, examples: [
    ["The number of commuters were higher in May.", "The number of commuters was higher in May."],
    ["The proportion of graduates have doubled.", "The proportion of graduates has doubled."],
  ] },
  { label: "Past participles", from: /\b(?:have|has|had) went\b/, to: /\b(?:have|has|had) (?:gone|been)\b/, examples: [
    ["Most of the funding has went to hospitals.", "Most of the funding has gone to hospitals."],
    ["Three research teams have went abroad.", "Three research teams have gone abroad."],
  ] },
  { label: "Modal verbs", from: /\b(?:can|may|must|should|could|would) to \w+/, to: /\b(?:can|may|must|should|could|would) (?!to\b)\w+/, examples: [
    ["Recycling can to reduce waste.", "Recycling can reduce waste."],
    ["Schools should to teach financial skills.", "Schools should teach financial skills."],
  ] },
  { label: "Uncountable nouns", from: /\b(?:informations|advices|equipments|homeworks|researches)\b/, to: /\b(?:information|advice|equipment|homework|research)\b/, examples: [
    ["The guide gives useful advices.", "The guide gives useful advice."],
    ["The lab requires new equipments.", "The lab requires new equipment."],
  ] },
  { label: "Despite + noun", from: /\bdespite of\b/, to: /\bdespite (?!of\b)/, examples: [
    ["Despite of the rain, attendance rose.", "Despite the rain, attendance rose."],
    ["Sales fell despite of the discount.", "Sales fell despite the discount."],
  ] },
  { label: "Discuss + object", from: /\bdiscuss(?:ed|ing|es)? about\b/, to: /\bdiscuss(?:ed|ing|es)?(?: (?!about\b)|$)/, examples: [
    ["The report discusses about energy use.", "The report discusses energy use."],
    ["Residents discussed about rent prices.", "Residents discussed rent prices."],
  ] },
  { label: "Double comparatives", from: /\bmore (?:better|easier|cheaper|higher|faster|lower|worse)\b/, to: /\b(?:better|easier|cheaper|higher|faster|lower|worse)\b/, examples: [
    ["The new route is more faster than the old one.", "The new route is faster than the old one."],
    ["Solar panels became more cheaper last year.", "Solar panels became cheaper last year."],
  ] },
  { label: "Comparisons with than", from: /\b(?:higher|lower|more|less|better|worse|faster|greater) then\b/, to: /\b(?:higher|lower|more|less|better|worse|faster|greater) than\b/, examples: [
    ["Bus fares are lower then train fares.", "Bus fares are lower than train fares."],
    ["Rice exports were higher then imports.", "Rice exports were higher than imports."],
  ] },
  { label: "Fewer + countable noun", from: /\bless (?:cars|people|students|books|children|jobs|workers|hours|visitors|tickets)\b/, to: /\bfewer\b/, examples: [
    ["The airport handled less flights this year.", "The airport handled fewer flights this year."],
    ["The college offered less courses in winter.", "The college offered fewer courses in winter."],
  ] },
  { label: "Depend on", from: /\b(?:depend|depends|depending|depended) (?:from|of)\b/, to: /\bdepend(?:s|ing|ed)? on\b/, examples: [
    ["The harvest depends from the weather.", "The harvest depends on the weather."],
    ["The final price depends of demand.", "The final price depends on demand."],
  ] },
  { label: "According to", from: /\baccording (?!to\b)\w+/, to: /\baccording to\b/, examples: [
    ["According the chart, rents doubled.", "According to the chart, rents doubled."],
    ["According scientists, sea levels rose.", "According to scientists, sea levels rose."],
  ] },
];

export const TRANSFER_ACTION = "WRITING_TRANSFER_MATCH";
export const TRANSFER_DELAY = 48 * 60 * 60 * 1000;
type Stored = { id: string; studentId: string; createdAt: Date; wrong: string; right: string };
export function transferReceipt(card: Stored) {
  // No essay, answer, name or raw card identifier goes into the activity log.
  return "tr_" + createHash("sha256")
    .update(JSON.stringify([card.studentId, card.id, card.createdAt.toISOString()])).digest("hex");
}

function findExample(card: Pick<Stored, "wrong" | "right">) {
  const before = normalizeCorrection(card.wrong);
  const after = normalizeCorrection(card.right);
  for (const trap of TRAPS) {
    if (!trap.from.test(before) || trap.from.test(after) || !trap.to.test(after)) continue;
    const pair = trap.examples.find(([prompt, answer]) =>
      !before.includes(normalizeCorrection(prompt)) && !after.includes(normalizeCorrection(answer)));
    if (pair) return { label: trap.label, prompt: pair[0], answer: pair[1] };
  }
  return null;
}

export function transferChallenge(card: Pick<Stored, "wrong" | "right">) {
  const example = findExample(card);
  return example ? { prompt: example.prompt, answer: example.answer } : null;
}

/** Same matcher, but never return a learner's text or the answer to a teacher view. */
export function transferCategory(card: Pick<Stored, "wrong" | "right">) {
  return findExample(card)?.label ?? null;
}

export function transferView(card: Stored, passedAt: Date | undefined, now = Date.now()) {
  const task = transferChallenge(card);
  if (!task) return null;
  const due = card.createdAt.getTime() + TRANSFER_DELAY;
  if (passedAt) return { state: "passed" as const, passedAt: passedAt.toISOString() };
  if (now < due) return { state: "waiting" as const, dueAt: new Date(due).toISOString() };
  return { state: "ready" as const, prompt: task.prompt };
}

export function checkTransfer(card: Stored, answer: unknown, now = Date.now()) {
  const task = transferChallenge(card);
  if (!task || now < card.createdAt.getTime() + TRANSFER_DELAY) return null;
  return correctionMatches(answer, task.answer);
}
