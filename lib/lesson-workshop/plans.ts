import { PRACTICE_KIND_LABEL } from "@/lib/ielts/format";
import type { ExamSkill, PracticeKind } from "@/lib/ielts/types";
import type { ExitQuestion } from "./exit-ticket";

export interface Pattern {
  skill: ExamSkill;
  kind: PracticeKind;
  missed: number;
  attempts: number;
  learners: number;
}

export type Focus = Pick<Pattern, "skill" | "kind">;

export function label(focus: Focus) {
  return (focus.skill === "READING" ? "Reading" : "Listening") + " · " + PRACTICE_KIND_LABEL[focus.kind];
}

// Suppress isolated mistakes. Counts are graded items, not test scores;
// grade one type at a time and favour problems affecting more students.
export function groupPatterns(rows: Pattern[]) {
  return rows.filter((r) => Object.hasOwn(PRACTICE_KIND_LABEL, r.kind) && (r.skill === "READING" || r.skill === "LISTENING")
      && r.learners >= 2 && r.attempts >= 4 && r.missed >= r.learners && r.missed <= r.attempts)
    .sort((a, b) => b.learners - a.learners || b.missed / b.attempts - a.missed / a.attempts || b.missed - a.missed || label(a).localeCompare(label(b)))
    .slice(0, 4);
}

export const MANUAL: Focus[] = [
  { skill: "READING", kind: "tfng" }, { skill: "READING", kind: "ynng" },
  { skill: "READING", kind: "matching-headings" }, { skill: "READING", kind: "matching-information" },
  { skill: "READING", kind: "gap-box" }, { skill: "READING", kind: "mcq" },
  { skill: "LISTENING", kind: "gap" }, { skill: "LISTENING", kind: "mcq" },
  { skill: "LISTENING", kind: "mcq-multi" }, { skill: "LISTENING", kind: "matching" },
];

interface Example {
  goal: string;
  warmup: string;
  first: string;
  second: string;
  guide: string;
  key: string;
  exit: ExitQuestion;
}

const check = (prompt: string, correctIndex: number, ...options: [string, string, string]) => ({ prompt, options, correctIndex });

// Short, original practice materials. Learners' answers and passages are
// never copied into a plan. No LLM, saved notes or demographic labels.
function example(kind: PracticeKind): Example {
  switch (kind) {
    case "tfng": return {
      goal: "Tell a contradiction from a missing fact.",
      warmup: "Show “The club meets on Fridays.” Ask: does that tell us how many people go?",
      first: "Read: “The café opens at eight every morning.” Decide True, False or Not Given: It opens at nine on Mondays. Underline the decisive words.",
      second: "Read: “The pool is free on Sunday mornings. It closes at four on Sundays.” Mark each True, False or Not Given: 1. Sunday morning entry is free. 2. The pool closes at five on Sundays. 3. A swimming lesson takes 30 minutes.",
      guide: "For each claim, complete: the passage says ___; the claim says ___. Choose Not Given only when the text cannot decide.",
      key: "1: False (eight every morning). 2: True, False (four), Not Given (no lesson length).",
      exit: check("“The first train leaves at 6.” Claim: All tickets cost the same. What is the verdict?", 2, "True", "False", "Not Given"),
    };
    case "ynng": return {
      goal: "Separate a writer’s opinion from an opinion they report.",
      warmup: "Compare “I prefer cycling” and “My friends prefer cycling.” Whose view is stated?",
      first: "“Some say city buses are slow. I think they offer the fastest trip home.” Does the writer consider buses slow? Choose Yes, No or Not Given.",
      second: "“Critics want the old cinema removed. I believe the town should keep it, although a new roof is essential.” Does the writer agree with 1. Demolition is necessary. 2. The roof needs replacing. 3. Tickets should cost less? Choose Yes, No or Not Given.",
      guide: "Circle the speaker of each opinion. Write: the author believes ___; the critics say ___.",
      key: "1: No (fastest). 2: No, Yes, Not Given. Only the critics support demolition.",
      exit: check("“The council favours a road. I prefer a park instead.” Does the writer support the road?", 1, "Yes", "No", "Not Given"),
    };
    case "matching-headings": return {
      goal: "Choose a heading that covers the whole paragraph rather than one detail.",
      warmup: "Contrast “A red bicycle” with “Cheaper journeys”. Which could cover buses, trains and bikes?",
      first: "“A city introduced bike lanes. Racks appeared at schools and offices. Now twice as many people cycle to work.” Choose a heading: A. School furniture B. A city makes cycling easier. Name two supporting details.",
      second: "“The library tried an evening reading club, weekend workshops and online borrowing. Membership doubled in a year.” Choose a heading: A. How to borrow online B. New ways to attract readers C. Weekend schedules.",
      guide: "Summarise every sentence in five words. Cross out headings that cover only one activity.",
      key: "1: B (lanes and racks). 2: B (several services attract more members).",
      exit: check("“Homes got solar panels. Buses turned electric. Schools saved energy.” Choose the broadest accurate heading.", 0, "A greener town", "School budgets", "Buying a bus"),
    };
    case "matching-information":
    case "matching": return {
      goal: "Match paraphrased details to the correct source.",
      warmup: "Match “free of charge” with “no fee”. Ask for one more way to say the same thing.",
      first: "A: The museum closes at noon. B: The gallery has no entrance fee. Which place offers free entry? Identify the equivalent phrase.",
      second: "A: Maya takes the stairs instead of the lift. B: Timur cycles to school. C: Dina walks after dinner. Match 1. Active travel to class. 2. Exercise inside a building. 3. An evening routine. Use each letter once.",
      guide: "Write a synonym for the key noun or action in each clue. Find a matching meaning, not just a repeated word.",
      key: "1: B (no fee). 2: B, A, C.",
      exit: check("A: Loan equipment. B: Repair equipment. C: Sell equipment. Where can you borrow a racket?", 0, "A", "B", "C"),
    };
    case "gap-box":
    case "gap": {
      const box = kind === "gap-box" ? " Word box: ticket / Friday / rain / garden." : "";
      return {
        goal: "Predict the missing word type, then extract the exact word.",
        warmup: "Write “We meet on ___.” Ask for a day, place and verb. Which fits the grammar?",
        first: "“Bring a ticket to the show.” Complete with ONE WORD: Visitors need a ___. " + box,
        second: "“The concert was planned for the garden. Because of rain it moved indoors on Friday.” Complete with ONE WORD per gap: Original venue: ___. Reason for moving: ___. Day: ___." + box,
        guide: "First mark the gaps place, reason or day. Copy one word from the source into each gap.",
        key: "1: ticket. 2: garden, rain, Friday. The original venue is not the final one.",
        exit: check("“The tour begins on Monday at noon.” Complete: The tour starts at ___.", 1, "Monday", "noon", "tour"),
      };
    }
    case "mcq-multi": return {
      goal: "Find exactly two supported choices and reject a plausible extra.",
      warmup: "Ask: if three options sound familiar, how do you decide which two count?",
      first: "“We provide towels and soap. Bring your own sandals.” Choose TWO things provided: A. Towels B. Sandals C. Soap.",
      second: "“The pass covers bus and tram rides. Rail travel used to be included. Boats have always cost extra.” Choose TWO services included now: A. Rail B. Bus C. Boat D. Tram.",
      guide: "Make columns for included now, included before, and extra. Put one option in each row, then count your selections.",
      key: "1: A and C. 2: B and D. Rail is no longer covered.",
      exit: check("“We rent skis and boots. Gloves are for sale only.” Which pair can you rent?", 2, "Skis and gloves", "Boots and gloves", "Skis and boots"),
    };
    case "mcq": return {
      goal: "Follow a correction and choose the final detail, not the first one mentioned.",
      warmup: "Say “Tuesday, sorry, Thursday.” Ask which day goes in the diary and why.",
      first: "“I booked Room 2, but we have moved to Room 7. Room 9 is closed.” Where is the meeting now? A. Room 2 B. Room 7 C. Room 9.",
      second: "“We hoped to leave at six. The driver suggested seven, but the coach company confirmed half past seven.” When will the group leave? A. 6:00 B. 7:00 C. 7:30.",
      guide: "Label each time planned, suggested or confirmed. Finish: The final time is ___ because ___.",
      key: "1: B (moved). 2: C (confirmed, not suggested).",
      exit: check("“We planned to meet at the gate. Instead, come to the café by the lake.” Where should you go?", 1, "The gate", "The café", "The lake shore"),
    };
  }
}

export function createPlan(focus: Focus) {
  const e = example(focus.kind);
  const listen = focus.skill === "LISTENING";
  const cue = listen ? "Read the source aloud twice. Keep the script hidden until the second listen. " : "";
  const evidence = listen ? "Repeat the phrase that proves your answer." : "Quote the words that prove your answer, or identify what is missing.";
  const material = (listen ? "Ask a partner to read the quoted source twice before you check the text.\n" : "") + e.second;
  return {
    goal: e.goal, warmup: e.warmup, first: cue + e.first, second: cue + e.second, key: e.key,
    versions: [
      material + "\n" + e.guide,
      material + "\n" + evidence,
      material + "\n" + evidence + " Rewrite one detail so the correct answer changes, then explain the change.",
    ],
    exit: e.exit,
  };
}
export type Plan = ReturnType<typeof createPlan>;

// The homework hand-off is an allow-list: no teacher notes, key, counts,
// group label, scaffold category or hidden student identifiers.
export function homeworkDraft(focus: Focus, plan: Plan, version: number) {
  return { title: label(focus) + " practice", description: plan.goal.trim() + "\n\n" + plan.versions[version].trim(), module: focus.skill };
}
