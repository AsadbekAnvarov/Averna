/**
 * The Daily Speaking Lobby: peer speaking is busiest 19:00–21:00 Fergana time
 * (UTC+5, no daylight saving). Matching works at any hour; this only tells the
 * student whether the lobby is open now and, if not, how long until it opens.
 * Pure.
 */
export const LOBBY_OPEN_MIN = 19 * 60;
export const LOBBY_CLOSE_MIN = 21 * 60;
const UTC_OFFSET_MIN = 5 * 60;
const DAY_MIN = 24 * 60;

export interface LobbyState {
  open: boolean;
  /** Whole minutes until the lobby closes (open) or opens (closed). */
  minutes: number;
}

/** Minutes since midnight in Fergana for a moment in time. */
export function ferganaMinutes(now: Date): number {
  const utc = now.getUTCHours() * 60 + now.getUTCMinutes();
  return (utc + UTC_OFFSET_MIN) % DAY_MIN;
}

export function lobbyState(now: Date): LobbyState {
  const m = ferganaMinutes(now);
  if (m >= LOBBY_OPEN_MIN && m < LOBBY_CLOSE_MIN) return { open: true, minutes: LOBBY_CLOSE_MIN - m };
  return { open: false, minutes: (LOBBY_OPEN_MIN - m + DAY_MIN) % DAY_MIN };
}

/** "2h 05m", "45m". */
export function formatLobbyWait(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
