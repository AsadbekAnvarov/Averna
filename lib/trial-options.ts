export const trialLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type TrialGroup = {
  code: string; name: string; teacher: string; level: (typeof trialLevels)[number];
  days: number[]; time: string; availability: "accepting" | "waitlist";
};

/** Monday=1, Sunday=7. A student needs to attend every teaching day. */
export function matchesTrialGroup(g: TrialGroup, level?: string, days?: number[], time?: string) {
  const hour = Number(g.time.split(":")[0]);
  const period = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return (!level || level === g.level) && (!time || time === period) &&
    (!days?.length || g.days.every((d) => days.includes(d)));
}
