import { trialLevels } from "./trial-options";

/** Shared with intake. A missing answer is unknown, never inferred from a URL or device. */
export const trialSources = ["instagram", "telegram", "site", "other"] as const;
export type TrialSource = (typeof trialSources)[number];
export const sourceLabels = { instagram: "Instagram", telegram: "Telegram", site: "Sayt", other: "Boshqa" } as const;
export const timeLabels = { morning: "ertalab", afternoon: "kunduzi", evening: "kechqurun" } as const;
export const dayNames = ["", "Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"] as const;
export const trialIntro = "Manba: bosh sahifa (bepul sinov darsi)";
export const waitlistFlag = "Kutish roʻyxati: jadvalni kelishish kerak";
export const sourceField = "Qayerdan bildi: ";

export function periodName(hour: number) {
  return hour < 12 ? timeLabels.morning : hour < 17 ? timeLabels.afternoon : timeLabels.evening;
}

function parseDays(value?: string) {
  if (!value) return null;
  const words = value.split(", ");
  const sorted = dayNames.filter(day => day && words.includes(day));
  return sorted.length === words.length ? sorted.join(", ") : null;
}

/**
 * Read only the generated first line. Never return free text (including the
 * offer name and teacher), staff notes, or trial-pass / progress metadata.
 */
export function trialPreferences(note: string | null) {
  const [intro, ...fields] = (note ?? "").split(/\r?\n/, 1)[0].split(" · ");
  if (intro !== trialIntro) return null;
  function field(prefix: string) {
    const matches = fields.filter(value => value.startsWith(prefix));
    return matches.length === 1 ? matches[0].slice(prefix.length) : undefined;
  }

  const source = field(sourceField);
  const level = field("Daraja: ");
  const time = field("Qulay vaqt: ");
  // Public offer names cannot contain commas. Fill only missing preferences
  // from a selected published group; never substitute the booked lesson.
  const group = field("Tanlov: ")?.match(/^[^,]+, ([ABC][12]), (.+) ((?:[01]\d|2[0-3]):[0-5]\d), [^,]+$/);
  const groupDays = parseDays(group?.[2]);
  const chosen = !!group && !!groupDays;
  return {
    source: trialSources.find(key => sourceLabels[key] === source) ?? "unknown" as const,
    level: trialLevels.find(l => l === level) ?? (chosen ? trialLevels.find(l => l === group[1]) : null) ?? null,
    time: Object.values(timeLabels).find(t => t === time) ?? (chosen ? periodName(Number(group[3].slice(0, 2))) : null),
    days: parseDays(field("Qulay kunlar: ")) ?? groupDays,
    waitlist: fields.includes(waitlistFlag),
    chosen,
  };
}
