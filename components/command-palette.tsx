"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "@/components/theme/theme-provider";
import {
  Search, LayoutDashboard, PenTool, BookOpen, Headphones, Mic, Zap, Layers,
  UserCheck, CalendarClock, Gift, MessageSquare, CalendarDays, Trophy, User, Bell,
  GraduationCap, ClipboardCheck, NotebookPen, PlusCircle, Megaphone, BarChart3,
  Activity, ScrollText, Users, Command as CommandIcon, Settings, LogOut,
  Sun, Moon, SpellCheck, Sparkles, CornerDownLeft, ArrowUpDown, Gamepad2,
  Library, Newspaper, Award, Bot, Dna, Compass, ListChecks, Send, Dumbbell, AudioLines, HardDrive, Glasses, type LucideIcon,
} from "lucide-react";
import { STUDIO_TOOLS } from "@/components/studio/studio-tools";
import { COACH_TOOLS } from "@/components/coach/coach-tools";
import { wipeOfflineData } from "@/lib/offline/store";

type ActionId = "theme" | "signout";
interface Cmd {
  label: string;
  icon: LucideIcon;
  group: string;
  href?: string;
  actionId?: ActionId;
  keywords?: string;
  /** Only listed once the user types (keeps the empty palette short). */
  searchOnly?: boolean;
}

// Same five sections as the student sidebar (Home · Skills · Practice · Coach ·
// Me). The palette also lists the hub sub-pages, every Practice Studio tool and
// every AI Coach tool, so anything that is not in the sidebar is one search
// away by its name or a common synonym ("mentor", "duel", "flashcards"…).
const COACH_HREFS = new Set(COACH_TOOLS.map((t) => t.href));
const STUDIO_EXTRA_KEYWORDS: Record<string, string> = {
  adventures: "adventures story detective debate rescue workshop voice capsule",
  "word-duel": "duel words vocabulary",
  "memory-match": "words cards pairs",
  "word-rescue": "words balloons",
  "word-scramble": "words letters anagram",
  "ghost-race": "words vocabulary sprint",
};

export const STUDENT_COMMANDS: Cmd[] = [
  { group: "Today", label: "Today", href: "/dashboard", icon: LayoutDashboard, keywords: "dashboard home main today start" },
  { group: "Today", label: "Homework", href: "/homework", icon: NotebookPen, keywords: "assignments due tasks" },
  { group: "Today", label: "Calendar", href: "/calendar", icon: CalendarDays, keywords: "month deadlines dates events" },
  { group: "Today", label: "My Schedule", href: "/schedule", icon: CalendarClock, keywords: "schedule attendance grades lessons timetable class", searchOnly: true },
  { group: "Today", label: "Inbox", href: "/messages", icon: MessageSquare, keywords: "messages chat teacher inbox" },
  { group: "Today", label: "Notifications", href: "/notifications", icon: Bell, keywords: "alerts notifications inbox bell", searchOnly: true },

  { group: "IELTS Skills", label: "Learning Center", href: "/learning", icon: GraduationCap, keywords: "skills hub all modules learn practice" },
  { group: "IELTS Skills", label: "Reading", href: "/learning/reading", icon: BookOpen, keywords: "passage test" },
  { group: "IELTS Skills", label: "Articles", href: "/article", icon: Newspaper, keywords: "reading news read lessons language" },
  { group: "IELTS Skills", label: "Listening", href: "/learning/listening", icon: Headphones, keywords: "audio test" },
  { group: "IELTS Skills", label: "Writing", href: "/learning/writing", icon: PenTool, keywords: "essay task" },
  { group: "IELTS Skills", label: "Speaking", href: "/learning/speaking", icon: Mic, keywords: "speaking partner peer talk conversation" },
  { group: "IELTS Skills", label: "Pronunciation", href: "/learning/pronunciation", icon: AudioLines, keywords: "record voice sounds accent language", searchOnly: true },
  { group: "IELTS Skills", label: "Mock exams", href: "/learning/mock-exam", icon: Trophy, keywords: "mock exam test band full" },
  { group: "IELTS Skills", label: "Placement Test", href: "/learning/placement", icon: Compass, keywords: "level entry cefr test", searchOnly: true },

  { group: "AI & Practice", label: "AI Coach", href: "/coach", icon: Bot, keywords: "coach ai helpers assistant tools hub mentor examiner averna ai" },
  { group: "AI & Practice", label: "AI Mentor", href: "/mentor", icon: MessageSquare, keywords: "mentor ask help chatbot assistant question grammar tips", searchOnly: true },
  ...COACH_TOOLS.filter((t) => !t.onlyWhenAvailable && t.href !== "/coach" && t.href !== "/mentor" && t.href !== "/learning-dna" && t.href !== "/learning/speaking").map((t): Cmd => ({
    group: "AI & Practice",
    label: t.name,
    href: t.href,
    icon: t.icon,
    keywords: t.keywords,
    searchOnly: true,
  })),
  { group: "AI & Practice", label: "Practice Studio", href: "/studio", icon: Dumbbell, keywords: "studio tools warm-up adventures roleplay mistakes podcast focus" },
  { group: "AI & Practice", label: "Daily Challenge", href: "/challenge", icon: Zap, keywords: "quiz daily", searchOnly: true },
  ...STUDIO_TOOLS.filter((t) => t.group === "practice" && !COACH_HREFS.has(`/studio/${t.slug}`)).map((t): Cmd => ({
    group: "AI & Practice",
    label: t.title,
    href: `/studio/${t.slug}`,
    icon: t.icon,
    keywords: `studio ${STUDIO_EXTRA_KEYWORDS[t.slug] ?? ""} ${t.blurb.toLowerCase()}`,
    searchOnly: true,
  })),
  { group: "AI & Practice", label: "Grammar", href: "/grammar", icon: SpellCheck, keywords: "rules tenses language" },
  { group: "AI & Practice", label: "Vocabulary", href: "/flashcards", icon: Layers, keywords: "vocab flashcards words deck language" },
  { group: "AI & Practice", label: "Materials", href: "/materials", icon: Library, keywords: "resources guides bank study word lists", searchOnly: true },

  { group: "Progress & Class", label: "Progress", href: "/progress", icon: BarChart3, keywords: "my progress overview band analytics 30 days tests" },
  { group: "Progress & Class", label: "Learning DNA", href: "/learning-dna", icon: Dna, keywords: "learning dna how i learn style focus retention motivation profile", searchOnly: true },
  { group: "Progress & Class", label: "Skills deep-dive", href: "/progress/skills", icon: Sparkles, keywords: "skill radar predicted band memory writing growth", searchOnly: true },
  { group: "Progress & Class", label: "Streaks & journal", href: "/progress/streaks", icon: Zap, keywords: "streak heatmap commitment recap journal", searchOnly: true },
  { group: "Progress & Class", label: "Achievements", href: "/progress/achievements", icon: Award, keywords: "badges medals milestones", searchOnly: true },
  { group: "Progress & Class", label: "Certificate", href: "/certificate", icon: Award, keywords: "diploma award download", searchOnly: true },
  { group: "Progress & Class", label: "Rankings", href: "/rankings", icon: Trophy, keywords: "leaderboard rankings top global group" },
  { group: "Progress & Class", label: "Leagues", href: "/rankings/leagues", icon: Trophy, keywords: "rank division weekly", searchOnly: true },
  { group: "Progress & Class", label: "Team race", href: "/rankings/teams", icon: Users, keywords: "team challenge group goal", searchOnly: true },
  { group: "Progress & Class", label: "Profile", href: "/profile", icon: User, keywords: "my profile account avatar" },
  { group: "Progress & Class", label: "Settings", href: "/settings", icon: Settings, keywords: "preferences theme sound comfort" },
  { group: "Progress & Class", label: "Reading comfort", href: "/settings#reading-comfort", icon: Glasses, keywords: "readable font dyslexia line spacing contrast reading ruler accessibility eyes", searchOnly: true },
  { group: "Progress & Class", label: "Offline library", href: "/offline", icon: HardDrive, keywords: "offline saved downloads device no internet connection packs save", searchOnly: true },

  { group: "Arcade & Rewards", label: "Arcade", href: "/arcade", icon: Gamepad2, keywords: "arcade play games daily spin quests mystery box study buddy" },
  ...STUDIO_TOOLS.filter((t) => t.group === "games").map((t): Cmd => ({
    group: "Arcade & Rewards",
    label: t.title,
    href: `/studio/${t.slug}`,
    icon: t.icon,
    keywords: `game games arcade ${STUDIO_EXTRA_KEYWORDS[t.slug] ?? ""} ${t.blurb.toLowerCase()}`,
    searchOnly: true,
  })),
  { group: "Arcade & Rewards", label: "Rewards", href: "/rewards", icon: Gift, keywords: "points store prizes shop" },
];

const TEACHER_COMMANDS: Cmd[] = [
  { group: "Overview", label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard, keywords: "home" },
  { group: "Overview", label: "Calendar", href: "/teacher/calendar", icon: CalendarDays, keywords: "schedule" },
  { group: "Overview", label: "Notifications", href: "/notifications", icon: Bell, keywords: "alerts" },

  { group: "Students", label: "Students", href: "/teacher/students", icon: GraduationCap, keywords: "learners" },
  { group: "Students", label: "Learning DNA (pick a student)", href: "/teacher/students", icon: Dna, keywords: "how student learns style focus motivation teaching strategy behaviour" },
  { group: "Students", label: "Take Attendance", href: "/teacher/attendance", icon: ClipboardCheck, keywords: "roll call present" },
  { group: "Students", label: "Gradebook", href: "/teacher/gradebook", icon: NotebookPen, keywords: "grades marks" },

  { group: "Teaching", label: "Create Homework", href: "/teacher/homework/create", icon: PlusCircle, keywords: "assign task new" },
  { group: "Teaching", label: "Grade Submissions", href: "/teacher/homework", icon: ClipboardCheck, keywords: "review score" },
  { group: "Teaching", label: "Review Queue", href: "/teacher/reviews", icon: ListChecks, keywords: "writing speaking band mark check" },
  { group: "Teaching", label: "Mock Results", href: "/teacher/mock", icon: BarChart3, keywords: "mock exam group bands analytics" },
  { group: "Teaching", label: "Lesson Log", href: "/teacher/lessons", icon: BookOpen, keywords: "record" },
  { group: "Teaching", label: "1-on-1 Tutoring", href: "/teacher/tutoring", icon: Users, keywords: "booking slots" },

  { group: "Communication", label: "Announcements", href: "/teacher/announcements", icon: Megaphone, keywords: "broadcast" },
  { group: "Communication", label: "Messages", href: "/messages", icon: MessageSquare, keywords: "chat" },
  { group: "Communication", label: "Profile", href: "/teacher/profile", icon: User, keywords: "account" },
];

// Admin commands are in Uzbek — the administrator is a native Uzbek speaker.
const ADMIN_COMMANDS: Cmd[] = [
  { group: "Umumiy koʻrinish", label: "Boshqaruv paneli", href: "/admin/dashboard", icon: LayoutDashboard, keywords: "home bosh" },
  { group: "Umumiy koʻrinish", label: "Tahlil", href: "/admin/analytics", icon: BarChart3, keywords: "stats analytics statistika" },
  { group: "Umumiy koʻrinish", label: "Oʻquv DNK tahlili", href: "/admin/analytics", icon: Dna, keywords: "learning dna oʻrganish uslubi diqqat motivatsiya eslab qolish behaviour anonim" },
  { group: "Umumiy koʻrinish", label: "Bildirishnomalar", href: "/notifications", icon: Bell, keywords: "alerts notifications" },

  { group: "Odamlar", label: "Oʻqituvchilar", href: "/admin/teachers", icon: GraduationCap, keywords: "teachers staff" },
  { group: "Odamlar", label: "Guruhlar", href: "/admin/groups", icon: Layers, keywords: "groups classes" },
  { group: "Oʻqitish", label: "Tekshiruv navbati", href: "/teacher/reviews", icon: ListChecks, keywords: "review queue writing speaking tekshirish" },
  { group: "Oʻqitish", label: "Mock natijalari", href: "/teacher/mock", icon: BarChart3, keywords: "mock results group natija" },
  { group: "Oʻqitish", label: "Kirish testi", href: "/admin/placement", icon: Compass, keywords: "placement level daraja kirish" },

  { group: "Kontent", label: "Oʻquv kontenti", href: "/admin/content", icon: Layers, keywords: "content lessons materials" },
  { group: "Kontent", label: "Test generatori", href: "/admin/generate-tests", icon: Sparkles, keywords: "ai generate test reading listening writing speaking" },
  { group: "Kontent", label: "Listening audio", href: "/admin/listening-audio", icon: Headphones, keywords: "audio mp3 tts listening ovoz" },
  { group: "Kontent", label: "Eʼlonlar", href: "/admin/announcements", icon: Megaphone, keywords: "announcements broadcast" },
  { group: "Kontent", label: "Mukofotlar va soʻrovlar", href: "/admin/rewards", icon: Gift, keywords: "rewards redemptions store" },

  { group: "Operatsiyalar", label: "Tizim holati", href: "/admin/system", icon: Activity, keywords: "system status monitor" },
  { group: "Operatsiyalar", label: "Audit jurnali", href: "/admin/logs", icon: ScrollText, keywords: "audit log history" },
  { group: "Operatsiyalar", label: "Xabarlar", href: "/messages", icon: MessageSquare, keywords: "messages chat" },
  { group: "Operatsiyalar", label: "Telegram bot", href: "/admin/telegram", icon: Send, keywords: "telegram bot webhook ota-ona parents" },
  { group: "Operatsiyalar", label: "Profil va parol", href: "/admin/profile", icon: User, keywords: "profile password parol profil" },
];

/** Whether a command matches a typed (trimmed, lower-cased) query: its name or one of its search words. */
export function commandMatches(cmd: Pick<Cmd, "label" | "keywords">, q: string): boolean {
  return cmd.label.toLowerCase().includes(q) || !!cmd.keywords?.includes(q);
}

/**
 * The visible part of the layout viewport (shrinks when the on-screen keyboard
 * opens on phones). `null` where `window.visualViewport` isn't supported.
 */
function useVisualViewport(enabled = true): { height: number; offsetTop: number } | null {
  const [vv, setVv] = useState<{ height: number; offsetTop: number } | null>(null);
  useEffect(() => {
    const v = typeof window !== "undefined" ? window.visualViewport : null;
    if (!enabled || !v) return;
    const update = () => setVv({ height: v.height, offsetTop: v.offsetTop });
    update();
    v.addEventListener("resize", update);
    v.addEventListener("scroll", update);
    return () => {
      v.removeEventListener("resize", update);
      v.removeEventListener("scroll", update);
    };
  }, [enabled]);
  return vv;
}

// Group render order per role
const GROUP_ORDER: Record<string, string[]> = {
  student: ["Today", "IELTS Skills", "AI & Practice", "Progress & Class", "Arcade & Rewards", "Actions"],
  teacher: ["Overview", "Students", "Teaching", "Communication", "Actions"],
  admin: ["Umumiy koʻrinish", "Odamlar", "Oʻqitish", "Kontent", "Operatsiyalar", "Amallar"],
};

/**
 * Single, role-aware command palette. Opens with Cmd/Ctrl+K or the floating
 * "Quick jump" button. Commands are grouped (Linear/Notion style), include
 * quick actions (theme, sign out), support full keyboard control, and the
 * active row auto-scrolls into view.
 */
export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const { mode, toggleMode } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  // Only listen while the palette is open.
  const vv = useVisualViewport(open);

  const { baseCommands, roleKey, label } = useMemo(() => {
    if (pathname.startsWith("/admin")) return { baseCommands: ADMIN_COMMANDS, roleKey: "admin", label: "Admin" };
    if (pathname.startsWith("/teacher")) return { baseCommands: TEACHER_COMMANDS, roleKey: "teacher", label: "Teacher" };
    return { baseCommands: STUDENT_COMMANDS, roleKey: "student", label: "" };
  }, [pathname]);

  // Quick actions available in every area (Uzbek for the admin portal)
  const commands: Cmd[] = useMemo(() => {
    const isAdmin = roleKey === "admin";
    const actionsGroup = isAdmin ? "Amallar" : "Actions";
    const themeLabel = isAdmin
      ? mode === "dark"
        ? "Yorugʻ mavzuga oʻtish"
        : "Qorongʻi mavzuga oʻtish"
      : mode === "dark"
      ? "Switch to light theme"
      : "Switch to dark theme";
    const signOutLabel = isAdmin ? "Chiqish" : "Sign out";
    return [
      ...baseCommands,
      { group: actionsGroup, label: themeLabel, icon: mode === "dark" ? Sun : Moon, actionId: "theme", keywords: "theme dark light mode toggle appearance mavzu" },
      { group: actionsGroup, label: signOutLabel, icon: LogOut, actionId: "signout", keywords: "logout exit leave chiqish" },
    ];
  }, [baseCommands, mode, roleKey]);

  const isAdmin = roleKey === "admin";

  // Hide the palette entirely on auth/marketing routes
  const hidden = pathname === "/" || pathname.startsWith("/auth");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    // The mobile top bar's search button opens the palette via this event.
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("averna-command-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("averna-command-palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) { setQuery(""); setActive(0); }
  }, [open]);

  // Flat, display-ordered list of matches (groups in role order)
  const ordered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q ? commands.filter((c) => commandMatches(c, q)) : commands.filter((c) => !c.searchOnly);
    const order = GROUP_ORDER[roleKey] ?? [];
    return [...matches].sort((a, b) => {
      const ga = order.indexOf(a.group);
      const gb = order.indexOf(b.group);
      return ga - gb;
    });
  }, [query, commands, roleKey]);

  // Keep the active row on-screen
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const select = (cmd: Cmd) => {
    if (cmd.actionId === "theme") { toggleMode(); setOpen(false); return; }
    if (cmd.actionId === "signout") {
      setOpen(false);
      // Offline packs and waiting grades leave the device with the account (idea 7).
      void wipeOfflineData().finally(() => signOut({ callbackUrl: "/auth/signin" }));
      return;
    }
    if (cmd.href) {
      setOpen(false);
      // A section of the page we're on (/settings#reading-comfort on /settings): a client-side push
      // changes the URL without a hashchange, so set the hash itself and let the page react to it.
      const [path, hash] = cmd.href.split("#");
      if (hash && path === pathname) {
        if (window.location.hash === `#${hash}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
        else window.location.hash = hash;
        return;
      }
      router.push(cmd.href);
    }
  };

  if (hidden) return null;

  // Build grouped display with a running flat index (for active highlighting)
  let flat = -1;
  const groupsToRender = (GROUP_ORDER[roleKey] ?? []).map((g) => ({
    group: g,
    items: ordered.filter((c) => c.group === g),
  })).filter((s) => s.items.length > 0);

  return (
    <>
      {/* Floating "Quick jump" button — desktop only. On phones the same action
          lives in the top app bar, so nothing floats over the content. */}
      <button
        onClick={() => setOpen(true)}
        className="quick-jump-fab hidden lg:flex fixed bottom-6 right-6 z-50 items-center gap-2 px-4 py-2.5 rounded-full glass-strong border border-averna-neon/30 text-gray-200 shadow-lg hover:border-averna-neon/60 hover:text-white transition-colors"
        aria-label="Open command palette"
      >
        <CommandIcon className="h-4 w-4 text-averna-neon" />
        <span className="hidden sm:inline text-sm">{isAdmin ? "Tezkor oʻtish" : "Quick jump"}</span>
        <kbd className="hidden sm:inline text-[10px] text-gray-400 border border-white/15 rounded px-1.5 py-0.5">⌘K</kbd>
      </button>

      {open && (
        /* Sized to the visual viewport so the search field and results stay above
           the on-screen keyboard; falls back to inset-0 where it isn't supported. */
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[calc(0.75rem+env(safe-area-inset-top))] sm:pt-24 pb-3 px-4"
          style={vv ? { top: vv.offsetTop, height: vv.height, bottom: "auto" } : undefined}
          onClick={() => setOpen(false)}
        >
          <div
            className="flex max-h-full w-full max-w-lg flex-col glass-strong border border-averna-neon/30 rounded-2xl overflow-hidden animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
              <Search className="h-5 w-5 text-averna-neon" />
              <input
                autoFocus
                value={query}
                onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, ordered.length - 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                  if (e.key === "Enter" && ordered[active]) select(ordered[active]);
                }}
                placeholder={isAdmin ? "Sahifa va amallarni qidirish…" : "Search pages & actions…"}
                className="flex-1 bg-transparent text-white placeholder:text-gray-500 outline-none text-sm"
              />
              {label && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-averna-primary/30 text-averna-neon">{label}</span>
              )}
              <kbd className="text-[10px] text-gray-500 border border-white/15 rounded px-1.5 py-0.5">ESC</kbd>
            </div>

            <div className="max-h-80 min-h-0 shrink overflow-y-auto py-2">
              {ordered.length === 0 ? (
                <p className="text-center text-gray-500 text-sm py-6">{isAdmin ? `«${query}» boʻyicha natija yoʻq` : `No matches for “${query}”`}</p>
              ) : (
                groupsToRender.map((section) => (
                  <div key={section.group} className="mb-1">
                    <div className="px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      {section.group}
                    </div>
                    {section.items.map((c) => {
                      flat += 1;
                      const i = flat;
                      const Icon = c.icon;
                      const isActive = i === active;
                      return (
                        <button
                          key={c.group + c.label}
                          ref={isActive ? activeRef : null}
                          onClick={() => select(c)}
                          onMouseEnter={() => setActive(i)}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                            isActive ? "bg-averna-primary/30 text-white" : "text-gray-300 hover:bg-white/5"
                          }`}
                        >
                          <Icon className={`h-4 w-4 shrink-0 ${c.actionId ? "text-averna-purple" : "text-averna-cyan"}`} />
                          <span className="truncate">{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            {/* Keyboard hint footer */}
            <div className="flex items-center justify-between gap-4 px-4 py-2 border-t border-white/10 text-[10px] text-gray-500">
              <span className="flex items-center gap-1.5"><ArrowUpDown className="h-3 w-3" /> {isAdmin ? "harakat" : "navigate"}</span>
              <span className="flex items-center gap-1.5"><CornerDownLeft className="h-3 w-3" /> {isAdmin ? "ochish" : "open"}</span>
              <span>{ordered.length} {isAdmin ? "natija" : `result${ordered.length === 1 ? "" : "s"}`}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
