import {
  Bot,
  ScanLine,
  Clapperboard,
  Dna,
  Users,
  UserCheck,
  AudioLines,
  BookMarked,
  type LucideIcon,
} from "lucide-react";

export type CoachGroup = "speaking" | "writing" | "insights" | "people";

export interface CoachTool {
  name: string;
  href: string;
  icon: LucideIcon;
  /** One line: "Use it when …". */
  useWhen: string;
  /** Primary link label. */
  cta: string;
  group: CoachGroup;
  /** Extra palette search words (lowercase). */
  keywords: string;
  /** Genuinely new on this branch (badge expires with NEW_BADGE_UNTIL). */
  fresh?: boolean;
  /** Icon tint (text-*) and its tinted badge background (bg-*). */
  tone: string;
  /**
   * Shown only when it can actually be used (see lib/tutoring-availability.ts):
   * the hub filters it per student and the command palette leaves it out.
   */
  onlyWhenAvailable?: "tutoring";
}

/**
 * Specialized skill coaches shown beneath the unified Averna AI tutor on /coach.
 * Averna AI itself lives directly at the top of /coach (replacing the old split
 * between Averna AI on ?tab=learn and a separate AI Mentor card).
 */
export const COACH_TOOLS: CoachTool[] = [
  {
    name: "AI Examiner",
    href: "/learning/examiner",
    icon: Bot,
    useWhen: "Answer Part 1–3 questions out loud and get an instant IELTS Speaking band estimate.",
    cta: "Start speaking",
    group: "speaking",
    keywords: "examiner speaking band score assess feedback test",
    tone: "bg-averna-neon/15 text-averna-neon",
  },
  {
    name: "Live speaking partner",
    href: "/coach/live",
    icon: AudioLines,
    useWhen: "Have a real-time voice conversation with an AI partner and review words to practise.",
    cta: "Start a call",
    group: "speaking",
    keywords: "live speaking partner voice call talk conversation realtime real-time chat speak pronunciation ai partner",
    tone: "bg-averna-cyan/15 text-averna-cyan",
  },
  {
    name: "Roleplay",
    href: "/studio/roleplay",
    icon: Clapperboard,
    useWhen: "Practise real-life scenarios in character — airport, job interview, café and more.",
    cta: "Pick a scene",
    group: "speaking",
    keywords: "roleplay role play conversation chat airport interview restaurant",
    tone: "bg-amber-400/15 text-amber-400",
  },
  {
    name: "Essay X-Ray",
    href: "/studio/essay-xray",
    icon: ScanLine,
    useWhen: "Paste any Task 1 or Task 2 essay for examiner-style diagnosis and highlighted fixes.",
    cta: "Check an essay",
    group: "writing",
    keywords: "essay xray x-ray writing check feedback diagnosis task 2",
    tone: "bg-averna-neon/15 text-averna-neon",
  },
  {
    name: "Correction Studio",
    href: "/studio/mistakes",
    icon: BookMarked,
    useWhen: "Rewrite your past grammar and vocabulary mistakes until they stick.",
    cta: "Open corrections",
    group: "writing",
    keywords: "correction studio mistakes rewrite grammar bank writing",
    tone: "bg-averna-cyan/15 text-averna-cyan",
  },
  {
    name: "Learning DNA",
    href: "/learning-dna",
    icon: Dna,
    useWhen: "See how you learn best — retention, focus patterns and tailored study tips.",
    cta: "See my DNA",
    group: "insights",
    keywords: "learning dna how i learn style focus retention motivation profile",
    tone: "bg-averna-cyan/15 text-averna-cyan",
  },
  {
    name: "Speaking Lobby",
    href: "/learning/speaking",
    icon: Users,
    useWhen: "Join the daily 19:00–21:00 Fergana speaking lobby to practise 1-on-1 with a classmate.",
    cta: "Open lobby",
    group: "people",
    keywords: "speaking partner peer classmate talk conversation practice lobby",
    fresh: true,
    tone: "bg-averna-neon/15 text-averna-neon",
  },
  {
    name: "1-on-1 tutoring",
    href: "/tutoring",
    icon: UserCheck,
    useWhen: "Book a focused one-on-one session with your second teacher when slots are open.",
    cta: "Book a slot",
    group: "people",
    keywords: "tutoring tutor second teacher book lesson one to one",
    tone: "bg-amber-400/15 text-amber-400",
    onlyWhenAvailable: "tutoring",
  },
];
