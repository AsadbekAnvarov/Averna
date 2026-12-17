"use client";

import { useEffect, useState } from "react";
import { Clock, Radio } from "lucide-react";
import { formatLobbyWait, lobbyState } from "@/lib/speaking/lobby";

/**
 * Open / countdown indicator of the Daily Speaking Lobby (19:00–21:00 Fergana).
 * The first paint uses the server's open/closed answer; the exact countdown
 * appears after mount (so server and client HTML match) and ticks every 30 s.
 */
export function LobbyStatus({ initialOpen }: { initialOpen: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const state = now ? lobbyState(now) : null;
  const open = state ? state.open : initialOpen;

  return open ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/90 px-2 py-0.5 text-[11px] font-semibold text-white">
      <Radio className="h-3 w-3" aria-hidden />
      Lobby open now{state ? ` · closes in ${formatLobbyWait(state.minutes)}` : ""}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-averna-pink/30 bg-averna-pink/10 px-2 py-0.5 text-[11px] font-semibold text-averna-pink">
      <Clock className="h-3 w-3" aria-hidden />
      {state ? `Opens in ${formatLobbyWait(state.minutes)}` : "Opens at 19:00"} · 19:00–21:00 Fergana
    </span>
  );
}
