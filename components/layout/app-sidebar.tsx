"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { cn, initialsOf } from "@/lib/utils";
import { SessionReturnBar } from "@/components/session/session-return-bar";
import { ReadingRuler } from "@/components/comfort/reading-ruler";
import { ConnectionIndicator } from "@/components/offline/connection-indicator";
import { Menu, X, Search, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { avatarSrc } from "@/lib/avatars";
import { LogoMark } from "@/components/logo";
import {
  ADMIN_NAV,
  STUDENT_NAV,
  TEACHER_NAV,
  activeNavHref,
  navBadge,
  type PortalNavSection as NavSection,
} from "@/components/layout/portal-navigation";

const SIDEBAR_STORAGE_KEY = "averna_sidebar_collapsed";

function activeHref(pathname: string, sections: NavSection[]): string | null {
  return activeNavHref(pathname, sections.flatMap((s) => s.items));
}

function getNavForRole(role: string | undefined): { sections: NavSection[]; label: string; accent: string } {
  switch (role) {
    case "ADMIN":
      return { sections: ADMIN_NAV, label: "Admin paneli", accent: "averna-purple" };
    case "TEACHER":
      return { sections: TEACHER_NAV, label: "Teacher Portal", accent: "averna-cyan" };
    case "STUDENT":
    default:
      return { sections: STUDENT_NAV, label: "Student Portal", accent: "averna-neon" };
  }
}

function hasTabBar(role: string | undefined): role is "STUDENT" | "TEACHER" | "ADMIN" {
  return role === "STUDENT" || role === "TEACHER" || role === "ADMIN";
}

function isPublicRoute(pathname: string): boolean {
  return pathname === "/" || pathname === "/try" || pathname.startsWith("/auth/") || pathname.startsWith("/about");
}

interface AppSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

/**
 * Single adaptive navigation used across all role portals:
 * - Desktop (lg+): one clean collapsible left sidebar (w-64 ↔ w-[72px]), no bottom tab bar.
 * - Mobile (< lg): compact 1-row top app bar (menu · brand · search) + slide-out drawer + 5-tab bottom bar.
 */
export function AppSidebar({ collapsed = false, onToggleCollapse }: AppSidebarProps = {}) {
  const pathname = usePathname() || "";
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(asideRef.current?.querySelectorAll<HTMLElement>("a[href], button, input") ?? []).filter(
        (el) => !el.closest("[hidden]") && !(el as HTMLButtonElement).disabled
      );
    focusable()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
      if (e.key === "Tab") {
        const elements = focusable();
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      previousFocus?.focus();
    };
  }, [mobileOpen]);

  if (isPublicRoute(pathname)) return null;
  if (status === "loading") return null;
  if (!session?.user) return null;

  const role = (session.user as { role?: string }).role;
  const { sections, label, accent } = getNavForRole(role);
  const current = activeHref(pathname, sections);
  const uz = role === "ADMIN";
  const homeHref = role === "ADMIN" ? "/admin/dashboard" : role === "TEACHER" ? "/teacher/dashboard" : "/dashboard";
  const image = avatarSrc(session.user.image);

  return (
    <>
      {/* Mobile top app bar (single compact row, lg:hidden) */}
      <header
        className={cn(
          "app-topbar lg:hidden fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]",
          "border-b border-white/[0.06] backdrop-blur-xl"
        )}
      >
        <div className="flex h-14 items-center gap-2 px-2">
          <button
            type="button"
            aria-label={uz ? "Menyuni ochish" : "Open navigation"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-200 hover:bg-white/5 active:scale-95 transition"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href={homeHref} className="inline-flex min-h-[44px] min-w-0 flex-1 items-center gap-2">
            <LogoMark size={26} />
            <span className="min-w-0 leading-tight">
              <span className="block text-[15px] font-bold text-white">Averna</span>
              <span className={cn("block truncate text-[10px] uppercase tracking-wider", `text-${accent}`)}>{label}</span>
            </span>
          </Link>
          <button
            type="button"
            aria-label={uz ? "Qidirish" : "Search"}
            onClick={() => window.dispatchEvent(new Event("averna-command-palette"))}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-200 hover:bg-white/5 active:scale-95 transition"
          >
            <Search className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Backdrop (mobile drawer) */}
      <div
        aria-hidden
        className={cn(
          "lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setMobileOpen(false)}
      />

      {/* Unified Left Sidebar (desktop collapsible rail + mobile slide-out drawer) */}
      <aside
        ref={asideRef}
        aria-label={uz ? "Navigatsiya" : "Navigation"}
        className={cn(
          "app-sidebar fixed left-0 top-0 z-[55] lg:z-40 h-[100dvh] w-[min(18rem,86vw)] flex-col overflow-hidden overscroll-contain pl-[env(safe-area-inset-left)]",
          "border-r border-white/[0.06]",
          "transition-[transform,width] duration-200 ease-out",
          collapsed ? "lg:w-[72px]" : "lg:w-64",
          mobileOpen ? "flex translate-x-0 shadow-2xl" : "hidden -translate-x-full lg:flex",
          "lg:translate-x-0 lg:shadow-none"
        )}
      >
        {/* Brand + desktop collapse toggle */}
        <div
          className={cn(
            "shrink-0 pt-[calc(1rem+env(safe-area-inset-top))] lg:pt-4 pb-3 border-b border-white/[0.06]",
            collapsed ? "lg:px-3" : "px-4"
          )}
        >
          <div className={cn("flex items-center gap-2", collapsed && "lg:flex-col lg:gap-2")}>
            <Link
              href={homeHref}
              title="Averna"
              className={cn("flex min-w-0 items-center gap-2.5", !collapsed && "flex-1")}
            >
              <LogoMark size={collapsed ? 30 : 32} />
              <div className={cn("min-w-0", collapsed && "lg:hidden")}>
                <div className="text-[15px] font-bold text-white leading-tight">Averna</div>
                <div className={cn("text-[10px] uppercase tracking-wider", `text-${accent}`)}>{label}</div>
              </div>
            </Link>

            {onToggleCollapse && (
              <button
                type="button"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                onClick={onToggleCollapse}
                className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              aria-label={uz ? "Menyuni yopish" : "Close navigation"}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden -mr-1 inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-400 hover:bg-white/5 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Desktop quick search trigger (replaces visual clutter with ⌘K right in the rail) */}
        <div className={cn("hidden lg:block shrink-0 pt-3 pb-1", collapsed ? "px-3" : "px-3")}>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("averna-command-palette"))}
            title={uz ? "Qidirish (⌘K)" : "Quick jump (⌘K)"}
            aria-label={uz ? "Qidirish" : "Search pages"}
            className={cn(
              "flex w-full items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-xs text-gray-400 hover:border-white/15 hover:bg-white/[0.06] hover:text-white transition-colors",
              collapsed ? "h-9 justify-center px-0" : "h-9 gap-2 px-3"
            )}
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left truncate">{uz ? "Tezkor qidirish…" : "Search…"}</span>
                <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-gray-500">⌘K</kbd>
              </>
            )}
          </button>
        </div>

        {/* Mobile user strip (on desktop the user menu lives cleanly in the top bar) */}
        <div className="lg:hidden shrink-0 px-4 py-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-averna-primary/30 grid place-items-center text-white text-sm font-semibold ring-1 ring-white/10">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsOf(session.user.name ?? session.user.email)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm text-white font-medium truncate">{session.user.name ?? "User"}</div>
              <div className="text-[11px] text-gray-500 truncate">{session.user.email}</div>
            </div>
          </div>
        </div>

        {/* Navigation sections */}
        <nav className="sidebar-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 py-3 space-y-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {sections.map((section) => (
            <div key={section.label} {...(section.gamified ? { "data-gamified": "" } : {})}>
              <div
                className={cn(
                  "sidebar-label px-2.5 mb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500",
                  collapsed && "lg:sr-only"
                )}
              >
                {section.label}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.href === current;
                  const badge = navBadge(item);
                  return (
                    <div key={item.href} {...(item.gamified ? { "data-gamified": "" } : {})}>
                      {item.subgroup && !collapsed && (
                        <div className="px-2.5 pb-1 pt-2 text-xs font-medium text-gray-500">{item.subgroup}</div>
                      )}
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? item.name : undefined}
                        className={cn(
                          "group flex min-h-[44px] lg:min-h-9 items-center rounded-xl text-sm font-medium transition-colors",
                          collapsed ? "lg:justify-center lg:px-0 px-3 py-2 gap-3" : "gap-3 px-2.5 py-2",
                          active
                            ? cn("bg-white/[0.09] text-white", !collapsed && `border-l-2 border-${accent}`)
                            : "text-gray-400 hover:bg-white/[0.05] hover:text-white border-l-2 border-transparent"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            active ? `text-${accent}` : "text-gray-500 group-hover:text-white"
                          )}
                        />
                        <span className={cn("truncate", collapsed && "lg:hidden")}>{item.name}</span>
                        {badge && !collapsed && (
                          <span className="ml-auto text-[10px] leading-4 px-1.5 py-0.5 rounded-full bg-averna-primary/30 text-white">
                            {badge}
                          </span>
                        )}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Compact desktop user footer */}
        <div
          className={cn(
            "hidden lg:block shrink-0 border-t border-white/[0.06] py-2.5",
            collapsed ? "px-3" : "px-3.5"
          )}
        >
          <Link
            href={role === "ADMIN" ? "/admin/profile" : role === "TEACHER" ? "/teacher/profile" : "/profile"}
            title={session.user.name ?? session.user.email ?? "Profile"}
            className={cn(
              "flex items-center rounded-xl p-1.5 hover:bg-white/[0.05] transition-colors",
              collapsed ? "justify-center" : "gap-2.5"
            )}
          >
            <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-averna-primary/30 grid place-items-center text-white text-xs font-semibold ring-1 ring-white/10">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsOf(session.user.name ?? session.user.email)
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-white truncate">{session.user.name ?? "User"}</div>
                <div className="text-[11px] text-gray-500 truncate">{session.user.email}</div>
              </div>
            )}
          </Link>
        </div>
      </aside>

      {/* Mobile bottom tab bar — strictly phones/tablets (lg:hidden) */}
      {hasTabBar(role) && <MobileNav role={role} />}
    </>
  );
}

/**
 * Wraps children with the unified navigation + synchronized spacing.
 * On desktop (lg+) the left rail smoothly toggles between 16rem (w-64) and 72px.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const { data: session, status } = useSession();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const chrome = !isPublicRoute(pathname) && status !== "unauthenticated";
  const tabBar = hasTabBar((session?.user as { role?: string } | undefined)?.role);

  return (
    <>
      <AppSidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />
      <div
        className={cn(
          chrome &&
            "transition-[padding-left] duration-200 ease-out pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:pr-0 pt-[calc(3.5rem+env(safe-area-inset-top))] lg:pt-0 [--app-bar-h:calc(3.5rem+env(safe-area-inset-top))] lg:[--app-bar-h:0px]",
          chrome && (collapsed ? "lg:pl-[72px]" : "lg:pl-64"),
          chrome && tabBar && "pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0"
        )}
      >
        {chrome && (
          <Suspense fallback={null}>
            <SessionReturnBar />
          </Suspense>
        )}
        {children}
      </div>
      <ReadingRuler />
      <ConnectionIndicator />
    </>
  );
}
