import { NextResponse, type NextRequest } from "next/server";
import { reserveLimits } from "@/lib/security/rate-limit";
import { clientAddress } from "@/lib/security/rate-policy";
import { trustedMutation } from "@/lib/security/same-origin";
import { boundedJson } from "@/lib/security/json-body";
import { createTrialLead, validateTrialRequest } from "@/lib/trial-lead";

/**
 * POST /api/public/trial — the home page's free trial lesson form.
 * Public (no session): same-origin only, a small body, a per-IP rate limit
 * and a honeypot field. Answers carry an error CODE; the page words it in the
 * visitor's language.
 */
export const dynamic = "force-dynamic";

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: NextRequest) {
  if (!trustedMutation(req)) return reply({ ok: false, error: "forbidden" }, 403);

  let body: unknown;
  try {
    body = await boundedJson(req, 4_000);
  } catch {
    return reply({ ok: false, error: "invalid" }, 400);
  }

  const valid = validateTrialRequest(body);
  if (!valid.ok) return reply(valid, 400);

  // Honeypot filled: answer like a success so bots learn nothing, store nothing.
  if (valid.data.website) return reply({ ok: true });

  const limit = await reserveLimits([
    { key: `trial:${clientAddress(req.headers)}`, limit: 3, seconds: 3600 },
    { key: "trial:all", limit: 200, seconds: 86_400 },
  ]);
  if (!limit.ok) return reply({ ok: false, error: limit.unavailable ? "unavailable" : "rate_limited" }, limit.unavailable ? 503 : 429);

  try {
    await createTrialLead(valid.data);
    return reply({ ok: true });
  } catch (e) {
    console.error("[trial] could not save request:", e instanceof Error ? e.message : e);
    return reply({ ok: false, error: "unavailable" }, 503);
  }
}
