/**
 * Global page transition. A `template` (unlike `layout`) re-mounts on every
 * navigation, so the CSS fade below replays on each page change.
 *
 * Pure CSS on purpose: the animation starts with the first paint of the
 * server-rendered HTML, so the page never waits for JavaScript to become
 * visible (the old framer-motion version kept content at opacity 0 until
 * hydration, which showed a blank screen on slow phones).
 *
 * OPACITY ONLY (no transform): a lingering `transform` would establish a
 * containing block and break the many `position: fixed` elements in the app
 * (toasts, mobile nav, modals, the level-up overlay).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
