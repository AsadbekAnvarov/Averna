import { z } from "zod";
import { db } from "@/lib/db";
import { notifyUsers } from "@/lib/notifications";
import { matchesTrialGroup, trialLevels } from "./trial-options";
import { publicTrialGroups } from "./trial-groups";
import { dayNames, sourceField, sourceLabels, timeLabels, trialIntro, trialSources, waitlistFlag } from "./trial-preferences";

/**
 * Public "free trial lesson" request from the home page. It becomes a NEW row
 * in the admissions list (finance_leads — the same table the admin
 * "Oʻquvchilar va qabul" panel manages), and every admin gets an in-app
 * notification (copied to Telegram when linked).
 */

export const TRIAL_TIMES = ["morning", "afternoon", "evening"] as const;
export type TrialTime = (typeof TRIAL_TIMES)[number];

/** Digits only, with an Uzbek mobile number written locally (9 digits) given its +998 prefix. */
export function normalizePhone(raw: string): string | null {
  if (!/^[\d\s()+-]{7,24}$/.test(raw.trim())) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 9) digits = `998${digits}`;
  if (digits.length < 9 || digits.length > 15) return null;
  return `+${digits}`;
}

export const trialRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(80)
      // Letters (any script), spaces and the usual name punctuation; no links or digits.
      .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s.'ʻʼ‘’-]*$/u),
    phone: z.string().trim().max(24),
    time: z.enum(TRIAL_TIMES).optional(),
    source: z.enum(trialSources).optional(),
    level: z.enum(trialLevels).optional(),
    days: z.array(z.number().int().min(1).max(7)).min(1).max(7).refine(d => new Set(d).size === d.length).optional(),
    groupCode: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
    waitlist: z.literal(true).optional(),
    /** Honeypot: a field people never see. Bots fill it in. */
    website: z.string().max(200).optional(),
  })
  .strict();

export type TrialRequest = z.infer<typeof trialRequestSchema>;

export type TrialResult = { ok: true } | { ok: false; error: "invalid_name" | "invalid_phone" | "invalid" };

export function validateTrialRequest(body: unknown): { ok: true; data: TrialRequest & { phone: string } } | Exclude<TrialResult, { ok: true }> {
  const parsed = trialRequestSchema.safeParse(body);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { ok: false, error: field === "name" ? "invalid_name" : field === "phone" ? "invalid_phone" : "invalid" };
  }
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { ok: false, error: "invalid_phone" };
  return { ok: true, data: { ...parsed.data, phone } };
}

/** Saves the request (idempotent for the same phone within a day) and notifies admins. */
export async function createTrialLead(req: TrialRequest & { phone: string }): Promise<void> {
  const since = new Date(Date.now() - 24 * 3600_000);
  const duplicate = await db.financeLead.findFirst({
    where: { phone: req.phone, createdAt: { gte: since } },
    select: { id: true },
  });
  if (duplicate) return; // the admin already has it; the visitor still sees "received"

  const when = req.time ? timeLabels[req.time] : null;
  const group = req.groupCode ? (await publicTrialGroups()).find(g =>
    g.code === req.groupCode && matchesTrialGroup(g, req.level, req.days, req.time)
  ) : undefined;
  const days = (d: number[]) => [...d].sort((a, b) => a - b).map(n => dayNames[n]).join(", ");
  const waiting = req.waitlist || (req.groupCode && !group) || group?.availability === "waitlist";
  const note = [
    trialIntro,
    req.source ? sourceField + sourceLabels[req.source] : null,
    when ? `Qulay vaqt: ${when}` : null,
    req.level ? `Daraja: ${req.level}` : null,
    req.days ? `Qulay kunlar: ${days(req.days)}` : null,
    group ? `Tanlov: ${group.name}, ${group.level}, ${days(group.days)} ${group.time}, ${group.teacher}` : null,
    waiting ? waitlistFlag : null,
  ].filter(Boolean).join(" · ");
  await db.financeLead.create({ data: {
    fullName: req.name, phone: req.phone, note, ...(group ? { groupName: group.name } : {}),
  } });

  const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  await notifyUsers(
    admins.map((a) => a.id),
    {
      type: "system",
      title: "Yangi ariza: bepul sinov darsi",
      // This notice can reach Telegram and lock screens. Keep details in the CRM.
      message: "Arizani koʻrish uchun qabul roʻyxatini oching.",
      link: "/admin/dashboard?tab=people#leads",
    }
  );
}
