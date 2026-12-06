/**
 * AI circuit breaker.
 *
 * When OpenAI says the account cannot serve requests (no credit left, a revoked
 * key) every further call fails the same way — the student waits for an error
 * and the logs fill with copies of it. This module remembers such an answer for
 * a while; `hasOpenAI()` (lib/ai.ts) reports "not available" during the pause,
 * so every feature quietly takes the offline path it already has (heuristic
 * Writing estimate, offline mentor tips, free dictionary …) instead of failing.
 *
 * In-memory per server instance on purpose: no database round trip on the hot
 * path, and a fresh instance simply tries once and learns the same thing.
 *
 * Plain module, no imports — safe to use from any server code.
 */

/** Billing / auth problems: nothing changes until someone acts, so pause long. */
export const AI_ACCOUNT_PAUSE_MS = 10 * 60_000;
/** Ordinary rate limit: back off briefly. */
export const AI_RATE_PAUSE_MS = 30_000;

let pausedUntil = 0;
let lastReason: AiPauseReason | null = null;

export type AiPauseReason = "quota" | "auth" | "rate";

/** True while AI calls are paused after an account-level or rate-limit answer. */
export function aiPaused(now = Date.now()): boolean {
  return now < pausedUntil;
}

/** Why AI is paused (null when it is not). For status pages and logs. */
export function aiPauseReason(now = Date.now()): AiPauseReason | null {
  return aiPaused(now) ? lastReason : null;
}

/**
 * Classifies an OpenAI HTTP answer. `code` is `error.code` from the JSON body
 * when known (e.g. "insufficient_quota", "invalid_api_key").
 */
export function classifyAiFailure(status: number, code?: string | null): AiPauseReason | null {
  if (status === 401 || code === "invalid_api_key") return "auth";
  if (status === 429) {
    return code === "insufficient_quota" || code === "credit_balance_exhausted" || code === "billing_hard_limit_reached"
      ? "quota"
      : "rate";
  }
  return null;
}

/** Records a failed OpenAI answer; returns the pause it started (null = none). */
export function noteAiFailure(status: number, code?: string | null, now = Date.now()): AiPauseReason | null {
  const reason = classifyAiFailure(status, code);
  if (!reason) return null;
  const until = now + (reason === "rate" ? AI_RATE_PAUSE_MS : AI_ACCOUNT_PAUSE_MS);
  if (until > pausedUntil) {
    // Log once per pause, not once per request.
    if (!aiPaused(now)) {
      console.warn(`[ai] OpenAI unavailable (${reason}, HTTP ${status}${code ? `, ${code}` : ""}); using offline fallbacks for ${Math.round((until - now) / 1000)}s`);
    }
    pausedUntil = until;
    lastReason = reason;
  }
  return reason;
}

/**
 * Inspects a raw OpenAI `Response` (status + JSON error code) and records it.
 * Never consumes the original body and never throws.
 */
export async function noteAiResponse(res: Response): Promise<void> {
  if (res.status !== 401 && res.status !== 429) return;
  let code: string | null = null;
  try {
    const body = (await res.clone().json()) as { error?: { code?: unknown; type?: unknown } } | null;
    const c = body?.error?.code ?? body?.error?.type;
    code = typeof c === "string" ? c : null;
  } catch {
    /* not JSON — the status alone decides */
  }
  noteAiFailure(res.status, code);
}

/** Test helper. */
export function resetAiHealth(): void {
  pausedUntil = 0;
  lastReason = null;
}
