"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import motion from "@/components/motion/interactions.module.css";
import {
  LayoutDashboard, GraduationCap, Users, ListChecks, Notebook, MessageSquare, BarChart,
} from "lucide-react";
import { STUDENT_TABS, activeNavHref, type PortalNavItem } from "@/components/layout/portal-navigation";

type Role = "STUDENT" | "TEACHER" | "ADMIN";
type Item = PortalNavItem;

// The five destinations each role uses most. Students get one tab per sidebar
// section (Home · Skills · Practice · Coach · Me). Admin labels are Uzbek, like
// the rest of the admin panel.
const ITEMS: Record<Role, Item[]> = {
  STUDENT: STUDENT_TABS,
  TEACHER: [
    { name: "Home", href: "/teacher/dashboard", icon: LayoutDashboard },
    { name: "Students", href: "/teacher/students", icon: Users },
    { name: "Reviews", href: "/teacher/reviews", icon: ListChecks },
    { name: "Homework", href: "/teacher/homework", icon: Notebook },
    { name: "Messages", href: "/messages", icon: MessageSquare },
  ],
  ADMIN: [
    { name: "Panel", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Guruhlar", href: "/admin/groups", icon: Users },
    { name: "Ustozlar", href: "/admin/teachers", icon: GraduationCap },
    { name: "Tahlil", href: "/admin/analytics", icon: BarChart },
    { name: "Xabarlar", href: "/messages", icon: MessageSquare },
  ],
};

const ACCENT: Record<Role, { text: string; pill: string; bar: string; border: string }> = {
  STUDENT: { text: "text-averna-neon", pill: "bg-averna-neon/15 text-averna-neon", bar: "bg-averna-neon", border: "border-averna-neon/20" },
  TEACHER: { text: "text-averna-cyan", pill: "bg-averna-cyan/15 text-averna-cyan", bar: "bg-averna-cyan", border: "border-averna-cyan/20" },
  ADMIN: { text: "text-averna-purple", pill: "bg-averna-purple/15 text-averna-purple", bar: "bg-averna-purple", border: "border-averna-purple/20" },
};

/**
 * Fixed bottom tab bar on small screens (lg:hidden) for every role: one-tap
 * access to the five most-used destinations. Kept at z-30 so the full-menu
 * drawer (z-55) and its backdrop (z-50) sit above it while the drawer is open.
 */
export function MobileNav({ role }: { role: Role }) {
  const pathname = usePathname() || "";
  const items = ITEMS[role];
  const accent = ACCENT[role];
  // Most specific match wins (e.g. /teacher/homework/create → Homework,
  // /studio/essay-xray → Coach rather than Practice).
  const current = activeNavHref(pathname, items);

  return (
    <nav
      aria-label={role === "ADMIN" ? "Asosiy boʻlimlar" : "Primary"}
      className={cn(
        "lg:hidden fixed bottom-0 left-0 right-0 z-30 glass-strong border-t pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]",
        accent.border
      )}
    >
      <div className="grid grid-cols-5 items-stretch">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.href === current;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(motion.mobileTab, "relative flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-averna-neon")}
            >
              {/* Top active indicator */}
              <span aria-hidden className={cn(motion.mobileIndicator, "absolute top-0 h-0.5 w-8 rounded-full", accent.bar)} />
              <span
                className={cn(
                  motion.mobileIcon, "flex h-8 w-8 items-center justify-center rounded-xl",
                  active ? accent.pill : "text-gray-400"
                )}
              >
                <Icon aria-hidden className="h-5 w-5" />
              </span>
              <span className={cn(motion.control, "max-w-full truncate", active ? cn(accent.text, "font-medium") : "text-gray-400")}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
