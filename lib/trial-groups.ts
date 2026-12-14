import { z } from "zod";
import { db } from "@/lib/db";
import { trialLevels, type TrialGroup } from "./trial-options";
const publicText = z.string().trim().min(1).max(70).regex(/^[\p{L}\p{M}\p{N} .ʻʼ\u2019'()\-+]+$/u);
const listing = z.object({
  groupId: z.string().min(1).max(80),
  code: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: publicText,
  teacher: publicText,
  level: z.enum(trialLevels),
  days: z.array(z.number().int().min(1).max(7)).min(1).max(7).refine((d) => new Set(d).size === d.length),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  availability: z.enum(["accepting", "waitlist"]),
  through: z.string().date(),
}).strict();

/** Never infer permission to publish a class or a teacher from a private roster. */
export async function publicTrialGroups(now = new Date()): Promise<TrialGroup[]> {
  const raw = process.env.AVERNA_PUBLIC_TRIAL_GROUPS;
  if (!raw) return [];
  try {
    const today = new Date(now.getTime() + 5 * 3600_000).toISOString().slice(0, 10);
    const entries = z.array(listing).max(100).parse(JSON.parse(raw)).filter(g => g.through >= today);
    if (!entries.length || new Set(entries.map(g => g.code)).size !== entries.length) return [];
    const current = await db.group.findMany({
      where: { id: { in: entries.map(g => g.groupId) } }, select: { id: true },
    });
    const allowed = new Set(current.map(g => g.id));
    return entries.filter(g => allowed.has(g.groupId)).map(g => ({
      code: g.code, name: g.name, teacher: g.teacher, level: g.level,
      days: [...g.days].sort((a, b) => a - b), time: g.time, availability: g.availability,
    }));
  } catch {
    return []; // Invalid, stale or unavailable inventory must never block a timetable request.
  }
}
