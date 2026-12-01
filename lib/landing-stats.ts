import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

/**
 * Honest numbers for the public home page, read from the database (never
 * hard-coded marketing figures). Counts are rounded DOWN to a "70+" style
 * floor, and a figure below its minimum is left out instead of looking small.
 * Cached for an hour; a database failure simply hides the strip.
 */
export interface LandingStats {
  /** e.g. 70 → shown as "70+"; null = don't show. */
  students: number | null;
  /** Completed practice/mock tests, e.g. 700 → "700+"; null = don't show. */
  tests: number | null;
}

const MIN_STUDENTS = 20;
const MIN_TESTS = 100;

/** Rounds down to a friendly floor: 1–2 significant digits (73 → 70, 1 284 → 1 200, 712 → 700). */
export function floorFriendly(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  const step = n < 100 ? 10 : n < 1000 ? 100 : 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.floor(n / step) * step;
}

export function toLandingStats(raw: { students: number; tests: number }): LandingStats {
  const students = floorFriendly(raw.students);
  const tests = floorFriendly(raw.tests);
  return {
    students: students >= MIN_STUDENTS ? students : null,
    tests: tests >= MIN_TESTS ? tests : null,
  };
}

const readCounts = unstable_cache(
  async () => {
    const [students, tests] = await Promise.all([db.student.count(), db.iELTSTest.count()]);
    return { students, tests };
  },
  ["landing-stats-v1"],
  { revalidate: 3600 }
);

export async function getLandingStats(): Promise<LandingStats> {
  try {
    return toLandingStats(await readCounts());
  } catch (e) {
    console.error("[landing] stats unavailable:", e instanceof Error ? e.message : e);
    return { students: null, tests: null };
  }
}
