"use client";

import { useCallback, useEffect, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Sun, GraduationCap, TrendingUp, Users, Gamepad2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import motion from "@/components/motion/interactions.module.css";
import { appMotionDisabled } from "@/components/motion/interaction-mode";
import theme from "@/components/dashboard/student-theme.module.css";
import {
  DASHBOARD_TAB_KEYS,
  dashboardTabHref,
  isDashboardTab,
  parseDashboardTab,
  type DashboardTabKey,
} from "@/lib/dashboard/tabs";

const TAB_META: Record<DashboardTabKey, { label: string; icon: LucideIcon }> = {
  home: { label: "Today", icon: Sun },
  learn: { label: "Learn", icon: GraduationCap },
  progress: { label: "Progress", icon: TrendingUp },
  class: { label: "Class", icon: Users },
  fun: { label: "Play", icon: Gamepad2 },
};

const TABS = DASHBOARD_TAB_KEYS.map((key) => ({ key, ...TAB_META[key] }));

/**
 * Tab bar of the student dashboard (rendered by app/dashboard/layout.tsx). The
 * active tab is the URL's `?tab=` param: a tab is a real link, switching pushes
 * the new URL in a transition (the current content remains readable while it loads), and Back / Forward / reload keep the student's place.
 * The bar is sticky and finger-friendly; all five sections fit across the phone without clipping.
 */
export function DashboardTabs({ children }: { children: ReactNode }) {
  const router = useRouter();
  const active = parseDashboardTab(useSearchParams().get("tab"));
  const [isPending, startTransition] = useTransition();
  const [pendingKey, setPendingKey] = useState<DashboardTabKey | null>(null);

  const go = useCallback(
    (key: DashboardTabKey) => {
      if (key === active && !isPending) return;
      setPendingKey(key);
      startTransition(() => router.push(dashboardTabHref(key), { scroll: false }));
      if (typeof window !== "undefined" && window.scrollY > 200) {
        window.scrollTo({ top: 0, behavior: appMotionDisabled() ? "instant" : "smooth" });
      }
    },
    [active, isPending, router]
  );

  const onClick = (e: MouseEvent<HTMLAnchorElement>, key: DashboardTabKey) => {
    // New tab / window, download etc.: let the browser handle the real link.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(key);
  };

  // Focus mode hides the gamified "Play" tab, so never stay on it then.
  useEffect(() => {
    if (active === "fun" && document.body.classList.contains("focus-mode")) {
      router.replace("/dashboard", { scroll: false });
    }
  }, [active, router]);

  // Allow other dashboard widgets to jump to a tab (e.g. Mood recommendation).
  useEffect(() => {
    const onGoto = (e: Event) => {
      const key = (e as CustomEvent).detail;
      if (isDashboardTab(key)) go(key);
    };
    window.addEventListener("averna-goto-tab", onGoto);
    return () => window.removeEventListener("averna-goto-tab", onGoto);
  }, [go]);

  return (
    <div>
      {/* Sticky tab bar */}
      <div className="sticky top-[var(--app-bar-h,0px)] z-30 -mx-4 px-4 py-2 mb-4">
        <div className="min-w-0">
          <nav
            aria-label="Dashboard sections"
            className={cn(theme.sectionTabs, "grid w-full auto-cols-fr grid-flow-col gap-0.5 rounded-2xl border p-1 sm:flex sm:gap-1 md:mx-auto md:w-fit md:rounded-full")}
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = active === t.key;
              return (
                <Link
                  key={t.key}
                  href={dashboardTabHref(t.key)}
                  scroll={false}
                  prefetch={false}
                  onClick={(e) => onClick(e, t.key)}
                  {...(t.key === "fun" ? { "data-gamified": "" } : {})}
                  className={cn(
                    motion.control, motion.tab,
                    "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0 py-2 text-[12px] font-semibold leading-none whitespace-nowrap min-h-11 min-[380px]:text-[13px] sm:flex-row sm:gap-2 sm:px-5 sm:text-sm md:flex-none md:rounded-full md:px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-averna-neon",
                    !isActive && "text-gray-400 hover:text-white hover:bg-white/5"
                  )}
                  aria-current={isActive ? "page" : undefined}
                  data-pending={isPending && pendingKey === t.key && !isActive ? "true" : undefined}
                >
                  <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Current content stays visible and readable while a new route is loading. */}
      <section
        key={active}
        aria-label={TAB_META[active].label}
        aria-busy={isPending || undefined}
        className="space-y-3 sm:space-y-5"
      >
        {children}
      </section>
    </div>
  );
}
