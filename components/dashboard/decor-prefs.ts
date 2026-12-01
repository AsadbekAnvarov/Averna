/**
 * Decorative dashboard effects — seasonal decorations (falling snow, petals …)
 * and the time-of-day ambiance (tint, night stars).
 *
 * Opt-in since Averna 2.0: off until the student turns them on in Customize or
 * Settings. A study platform should open calm and focused; the effects stay one
 * tap away for those who enjoy them. A stored "1" (turned on) keeps them on.
 */
export const SEASONAL_KEY = "averna_seasonal";
export const AMBIANCE_KEY = "averna_ambiance";

export function decorOn(key: typeof SEASONAL_KEY | typeof AMBIANCE_KEY): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
