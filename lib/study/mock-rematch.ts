export type MockSignalRow = { module: string; aiAnalysis: unknown; review?: { criteria: unknown } | null };
export type DrillKey = "reading-inference" | "reading-detail" | "reading-gap" | "listening-detail" | "listening-gap" | "writing-task" | "writing-link" | "writing-language" | "speaking-fluency" | "speaking-language";

export interface Drill {
  key: DrillKey;
  title: string;
  context: string;
  audio?: boolean;
  question: string;
  options: readonly string[];
  correct: number;
  explanation: string;
  transfer: string;
}

const bank: Record<DrillKey, Drill> = {
  "reading-inference": {
    key: "reading-inference", title: "False or Not Given?",
    context: "The Northgate Library moved to a new building last May. Its original reading room remained open until September.",
    question: "The library moved in order to reduce its rent.",
    options: ["True", "False", "Not Given"], correct: 2,
    explanation: "The passage gives a date, not a reason. Nothing in it confirms or contradicts the claim about rent.",
    transfer: "Write a different statement this text explicitly contradicts, and underline the words that prove it.",
  },
  "reading-detail": {
    key: "reading-detail", title: "Match the detail to the question",
    context: "The regular ferry departs at 10:30. Until spring, passengers booking online should arrive 20 minutes early. Foot passengers can use Gate 3.",
    question: "What time should someone booking online arrive for the regular ferry?",
    options: ["10:10", "10:20", "10:30"], correct: 0,
    explanation: "The question asks for arrival, not departure. Arrive 20 minutes before 10:30.",
    transfer: "List two details that could distract a reader and explain how the question rules them out.",
  },
  "reading-gap": {
    key: "reading-gap", title: "Predict the missing word",
    context: "After a three-month trial, residents could return glass bottles to a collection point at the station.",
    question: "Complete with ONE WORD from the text: During the trial, bottles were handed in at the ___.",
    options: ["collection", "residents", "station"], correct: 2,
    explanation: "The gap asks for a place. The text gives the station as the location of the collection point.",
    transfer: "Make a new one-word gap from the same passage. Explain the grammar clue before checking your answer.",
  },
  "listening-detail": {
    key: "listening-detail", title: "Catch the speaker’s correction",
    context: "We planned to meet on Monday, but the room is booked then. Let’s move the group session to Wednesday. I’ll send directions on Tuesday.",
    audio: true,
    question: "On which day will the group session take place?",
    options: ["Monday", "Tuesday", "Wednesday"], correct: 2,
    explanation: "Monday was the original plan; Tuesday is when directions arrive. ‘Move the group session to Wednesday’ is the final decision.",
    transfer: "Listen again and repeat only the clause that gives the final answer. Notice the phrases ‘but’ and ‘move … to’.",
  },
  "listening-gap": {
    key: "listening-gap", title: "Listen for the word that fits the gap",
    context: "Please leave your bicycle beside the entrance, but put your helmet in the locker. The instructor will give you a key.",
    audio: true,
    question: "Complete: Put your helmet in the ___.",
    options: ["entrance", "locker", "key"], correct: 1,
    explanation: "Listen for the noun that follows ‘in’ after the instruction about the helmet, not the bicycle.",
    transfer: "Before listening again, predict the word class and say which two nouns relate to other instructions.",
  },
  "writing-task": {
    key: "writing-task", title: "Answer the whole prompt",
    context: "More employees now work from home. What has caused this change, and what can employers do to make remote work more effective?",
    question: "Which plan addresses both parts of the prompt?",
    options: ["Benefits and drawbacks of remote work", "Reasons for the change and practical steps employers can take", "Reasons employees work from home and whether you like it"], correct: 1,
    explanation: "The prompt asks for causes and actions by employers. Neither a pros-and-cons list nor a personal opinion answers the second part.",
    transfer: "Draft a two-sentence introduction that names one cause and one specific action for employers.",
  },
  "writing-link": {
    key: "writing-link", title: "Link the example to the claim",
    context: "A paragraph argues that more frequent evening buses would help shift workers reach home safely.",
    question: "Which next sentence supports that claim most directly?",
    options: ["Some buses are painted green.", "Buses are important and have existed for a long time.", "For example, a nurse finishing at midnight could catch a bus instead of walking home alone."], correct: 2,
    explanation: "The example ties the evening timetable to a concrete safety benefit for a shift worker.",
    transfer: "Write your own claim, reason and example about one different public service.",
  },
  "writing-language": {
    key: "writing-language", title: "Replace vague wording with precise English",
    context: "A chart shows online orders rising from 25% in January to 40% in June.",
    question: "Which report is both clear and accurate?",
    options: ["Online orders rose by 15 percentage points between January and June.", "Online orders increased a lot by 40%.", "Online orders did a growth of 15 points percents."], correct: 0,
    explanation: "The start and end are already percentages; the difference is 15 percentage points. Use the direct verb ‘rose’.",
    transfer: "Write a new sentence comparing a different pair: 42% in March and 36% in July.",
  },
  "speaking-fluency": {
    key: "speaking-fluency", title: "Extend an answer without rambling",
    context: "IELTS-style prompt: Do you prefer studying alone or with other people?",
    question: "Which opening gives a clear answer, reason and example?",
    options: ["Both. I like people. It depends.", "I prefer small groups because explaining ideas helps me remember them. Last week my partner spotted a mistake in my notes.", "Studying is very important in the modern world and there are many different opinions."], correct: 1,
    explanation: "The answer makes a choice, gives a relevant reason and backs it up with one specific example.",
    transfer: "Answer aloud for 45 seconds: Do you prefer to plan your weekend or decide on the day?",
  },
  "speaking-language": {
    key: "speaking-language", title: "Say the same idea in more natural English",
    context: "You are describing a friend who helped you settle into a new class.",
    question: "Which phrase sounds natural and keeps the meaning?",
    options: ["She made me to feel welcome.", "She did me a feeling of welcome.", "She made me feel welcome."], correct: 2,
    explanation: "After ‘make’ + object, use the base verb without ‘to’ in this construction.",
    transfer: "Speak for one minute about another useful thing someone did for you. Use a different real example.",
  },
};

const asRecord = (v: unknown): Record<string, unknown> | null =>
  typeof v === "object" && v !== null && !Array.isArray(v) ? v as Record<string, unknown> : null;

function objectiveKey(module: string, kind: unknown): DrillKey | null {
  if (typeof kind !== "string") return null;
  if (module === "READING") {
    if (kind === "tfng" || kind === "ynng") return "reading-inference";
    if (kind === "gap" || kind === "gap-box") return "reading-gap";
    if (["matching", "mcq", "mcq-multi"].includes(kind)) return "reading-detail";
  }
  if (module === "LISTENING") {
    if (kind === "gap" || kind === "gap-box") return "listening-gap";
    if (["matching", "mcq", "mcq-multi", "tfng", "ynng"].includes(kind)) return "listening-detail";
  }
  return null;
}

function criterionKeys(module: string): [string, DrillKey][] {
  if (module === "WRITING") return [
    ["taskAchievement", "writing-task"], ["coherenceCohesion", "writing-link"],
    ["lexicalResource", "writing-language"], ["grammarAccuracy", "writing-language"],
  ];
  if (module === "SPEAKING") return [
    ["fluency", "speaking-fluency"], ["lexical", "speaking-language"], ["grammar", "speaking-language"],
  ];
  return [];
}

export function buildMockRematch(rows: readonly MockSignalRow[]) {
  const evidence = new Map<DrillKey, { misses: number; attempts: number; criteria: number }>();
  const tally = (key: DrillKey) => {
    const current = evidence.get(key) ?? { misses: 0, attempts: 0, criteria: 0 };
    evidence.set(key, current);
    return current;
  };
  for (const row of rows) {
    const ai = asRecord(row.aiAnalysis);
    if (ai?.format === "exam-v2" && Array.isArray(ai.items)) {
      for (const entry of ai.items.slice(0, 80)) {
        const item = asRecord(entry);
        const key = objectiveKey(row.module, item?.kind);
        if (!key || typeof item?.correct !== "boolean") continue;
        const counter = tally(key);
        counter.attempts += 1;
        if (!item.correct) counter.misses += 1;
      }
    }
    const criteriaMap = criterionKeys(row.module);
    if (!criteriaMap.length) continue;
    const base = asRecord(row.review?.criteria) ?? (ai?.source === "heuristic" || ai?.assessedBy === "heuristic" ? null : asRecord(ai?.criteria) ?? ai);
    const scored = criteriaMap.flatMap(([name, key]) => {
      const score = base?.[name];
      return typeof score === "number" && Number.isFinite(score) && score > 0 && score <= 9 ? [{ key, score }] : [];
    });
    if (scored.length < 2) continue;
    const floor = Math.min(...scored.map((x) => x.score));
    const ceiling = Math.max(...scored.map((x) => x.score));
    if (floor === ceiling) continue;
    new Set(scored.filter((c) => c.score === floor).map((c) => c.key)).forEach((key) => { tally(key).criteria += 1; });
  }
  const selected = [...evidence.entries()]
    .filter(([, signal]) => signal.misses > 0 || signal.criteria > 0)
    .sort(([a, x], [b, y]) => y.misses - x.misses || y.criteria - x.criteria || a.localeCompare(b))
    .slice(0, 3);
  const fallback: DrillKey[] = ["reading-inference", "listening-detail", "writing-task"];
  const steps = selected.map(([key, signal]) => ({
    drill: bank[key],
    reason: signal.misses > 0
      ? `${signal.misses} of ${signal.attempts} saved questions of this type were missed or unanswered.`
      : "One of the lower recorded skill criteria in this sitting. This activity does not change that score.",
  }));
  for (const key of fallback) {
    if (steps.length >= 3) break;
    if (!steps.some((step) => step.drill.key === key)) {
      steps.push({ drill: bank[key], reason: "Mixed practice, not inferred from your marks." });
    }
  }
  return { steps, targeted: selected.length, minutes: steps.length * 4 };
}
