import { criteriaFor, isHalfBand, type WritingCriterionKey, type WritingTask } from "@/lib/review/scoring";

// Original, immutable samples. Change the ID whenever changing a text:
// two readers must always be responding to exactly the same work.
export interface CalibrationSample {
  id: string;
  task: WritingTask;
  title: string;
  prompt: string;
  paragraphs: string[];
}

export const samples: CalibrationSample[] = [
  {
    id: "commute-v1",
    task: "task1",
    title: "How students get to college",
    prompt: "Report and compare the main features of this survey. Main travel mode, 2010 → 2020: bus 45% → 30%; car 20% → 35%; walking 25% → 15%; bicycle 10% → 20%.",
    paragraphs: [
      "The figures compare four different ways of getting to a college in 2010 and 2020. They show the percentage of students who generally travelled by each form of transport in these years.",
      "Overall, the bus was the most popular option at the beginning, but the car had overtaken it by the end. Walking was the only way of travelling without a vehicle and it became less common.",
      "In 2010, 45% of students used the bus. This figure was more than twice the percentage for cars, at 20%. Ten years later the two figures were much closer, with the car accounting for 35% and the bus for 30%.",
      "The proportion of students who preferred to walk fell by ten percent, from a quarter to 15%. By contrast, the share of cyclists doubled to one fifth in 2020. This made cycling more popular than walking although it still accounted for the smallest percentage of the four methods.",
    ],
  },
  {
    id: "library-v1",
    task: "task2",
    title: "A library after hours",
    prompt: "Some people think public libraries should spend extra funding on longer opening hours rather than new books. To what extent do you agree or disagree?",
    paragraphs: [
      "A library with excellent books is not much use to someone who is at work every time it opens. I agree that many libraries need longer hours, but I do not think this is always the best use of extra money.",
      "In my neighbourhood, for example, the library closes at five. This is exactly when most people leave their office. A student working in a shop after school has the same problem. If the library stayed open until eight on two days a week, both groups could borrow books and use the computers. A later closing time would also make it possible for volunteers to run a reading club for children whose parents work. It is a small change but it can give a lot of opportunities.",
      "However, some libraries have not bought new books in years. My brother once tried to learn a computer programme from a manual at his local branch. Every instruction showed a menu that no longer existed. He stayed there for two hours and he finished none of his work. In a case like this, giving people more time with old material will not solve the real problem.",
      "Before making a decision I would ask local people what stops them using the library. A short survey might show that one late evening is enough, leaving money to replace worn books. To conclude, opening later can make a big difference to workers, but only if the collection is still useful to them. The priority should depend on what each community needs.",
    ],
  },
];

export function sampleById(id: string) {
  return samples.find((s) => s.id === id);
}

export type CalibrationRating = Record<WritingCriterionKey, { band: number; paragraph: number }>;

export function calibrationCriteria(sample: CalibrationSample) {
  return criteriaFor("WRITING", sample.task).map(({ key, label }) => ({ key: key as WritingCriterionKey, label }));
}

function objectOf(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

// Reject extra fields (free-form student content, a partner's marks, etc.).
// Only store the four numeric decisions and pointers to synthetic paragraphs.
export function parseRating(sample: CalibrationSample, input: unknown): CalibrationRating | null {
  const row = objectOf(input);
  const criteria = calibrationCriteria(sample);
  if (!row || Object.keys(row).length !== criteria.length) return null;
  const result = {} as CalibrationRating;
  for (const { key } of criteria) {
    const item = objectOf(row[key]);
    if (!item || Object.keys(item).length !== 2 || !isHalfBand(item.band)) return null;
    const paragraph = item.paragraph;
    if (typeof paragraph !== "number" || !Number.isInteger(paragraph) ||
        paragraph < 1 || paragraph > sample.paragraphs.length) return null;
    result[key] = { band: item.band, paragraph };
  }
  return result;
}

export const DISCUSSION_GAP = 1;

export function compareRatings(sample: CalibrationSample, mine: CalibrationRating, peer: CalibrationRating) {
  return calibrationCriteria(sample).map(({ key, label }) => {
    const gap = Math.abs(mine[key].band - peer[key].band);
    return { key, label, mine: mine[key], peer: peer[key], gap, discuss: gap >= DISCUSSION_GAP };
  }).sort((a, b) => b.gap - a.gap);
}

type Base = { id: string; sampleId: string; createdAt: string };
export type CalibrationRound =
  | (Base & { state: "waiting" | "invited" })
  | (Base & { state: "completed"; mine: CalibrationRating; peer: CalibrationRating });
