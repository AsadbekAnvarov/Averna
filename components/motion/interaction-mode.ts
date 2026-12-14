import { motionDisabled } from "./gfx-tier";

/** Same opt-outs as the app interaction stylesheet, checked at the time of a gesture. */
export function appMotionDisabled(): boolean {
  return motionDisabled() || (typeof document !== "undefined" && document.body.classList.contains("focus-mode"));
}
