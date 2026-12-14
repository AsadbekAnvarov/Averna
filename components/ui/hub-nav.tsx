"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Brain, Flame, Award, Trophy, Crown, Swords, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import motion from "@/components/motion/interactions.module.css";

type HubItem = { href: string; label: string; icon: LucideIcon };

/**
 * Section tabs for the student "hub" pages. Each tab is a real route (so only
 * the open tab's data is fetched and every tab has its own URL); the bar is
 * sticky under the mobile top bar and scrolls sideways on narrow phones.
 */
const HUBS = {
  progress: [
    { href: "/progress", label: "Overview", icon: LayoutDashboard },
    { href: "/progress/skills", label: "Skills", icon: Brain },
    { href: "/progress/streaks", label: "Streaks", icon: Flame },
    { href: "/progress/achievements", label: "Achievements", icon: Award },
  ],
  rankings: [
    { href: "/rankings", label: "Leaderboard", icon: Trophy },
    { href: "/rankings/leagues", label: "Leagues", icon: Crown },
    { href: "/rankings/teams", label: "Teams", icon: Swords },
  ],
} satisfies Record<string, HubItem[]>;

export type HubKey = keyof typeof HUBS;

export function HubNav({ hub, label }: { hub: HubKey; label: string }) {
  const pathname = usePathname() || "";
  const items: HubItem[] = HUBS[hub];
  // The longest matching href wins, so /progress doesn't also light up on /progress/skills.
  const current = items
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label={label} className="sticky top-[var(--app-bar-h,0px)] z-30 -mx-4 mb-6 px-4 py-2">
      <div className="min-w-0">
        <div className={cn("grid w-full gap-1 rounded-2xl border border-white/10 p-1 shadow-xl glass-strong sm:flex sm:p-1.5", items.length === 4 ? "grid-cols-2" : "grid-cols-3")}>
          {items.map((t) => {
            const Icon = t.icon;
            const active = t.href === current;
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  motion.control, motion.tab,
                  "flex min-w-0 min-h-11 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-xs sm:whitespace-nowrap font-semibold sm:flex-row sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm md:flex-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-averna-neon",
                  !active && "text-gray-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon aria-hidden className="h-5 w-5 shrink-0" />
                {t.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
