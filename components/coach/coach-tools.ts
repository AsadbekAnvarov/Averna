import { Bot, ScanLine, Clapperboard, Users, UserCheck, AudioLines, type LucideIcon } from "lucide-react";

/** Which skill a trainer works on (the /coach page groups them like this), or "people". */
export type CoachGroup = "speaking" | "writing" | "conversation" | "people";

export const COACH_GROUPS: { key: CoachGroup; title: string; subtitle: string }[] = [
  { key: "speaking", title: "Speaking trainers", subtitle: "Speak out loud and get feedback" },
  { key: "writing", title: "Writing trainers", subtitle: "Examiner-style notes on your essays" },
  { key: "conversation", title: "Real-life conversation", subtitle: "Practise English in character" },
  { key: "people", title: "People", subtitle: "Practise with a classmate or a teacher" },
];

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
 * The specialised trainers on /coach, each with one clear purpose and grouped
 * by skill. The one general chat — Averna AI — sits above them on the same
 * page (it replaced the separate "AI Mentor"; /mentor redirects there). The
 * tools keep their own pages; Speaking and Writing link to theirs directly.
 */
export const COACH_TOOLS: CoachTool[] = [
  {
    name: "AI Speaking Examiner",
    href: "/learning/examiner",
    icon: Bot,
    useWhen: "Use it when you want a band estimate for an answer you speak out loud.",
    cta: "Start speaking",
    group: "speaking",
    keywords: "ai examiner speaking band score assess feedback test",
    tone: "bg-averna-cyan/15 text-averna-cyan",
  },
  {
    name: "Live Speaking Partner",
    href: "/coach/live",
    icon: AudioLines,
    useWhen: "Use it when you want a short live voice chat with an AI partner, then words to practise.",
    cta: "Start a call",
    group: "speaking",
    keywords: "live speaking partner voice call talk conversation realtime real-time chat speak pronunciation ai partner",
    tone: "bg-averna-neon/15 text-averna-neon",
  },
  {
    name: "Essay X-Ray",
    href: "/studio/essay-xray",
    icon: ScanLine,
    useWhen: "Use it when you have written an essay and want examiner-style notes on it.",
    cta: "Check an essay",
    group: "writing",
    keywords: "essay xray x-ray writing check feedback diagnosis task 2",
    tone: "bg-averna-purple/15 text-averna-purple",
  },
  {
    name: "Roleplay",
    href: "/studio/roleplay",
    icon: Clapperboard,
    useWhen: "Use it when you want to practise a real-life conversation in character.",
    cta: "Pick a scene",
    group: "conversation",
    keywords: "roleplay role play conversation chat airport interview restaurant",
    tone: "bg-amber-400/15 text-amber-400",
  },
  {
    name: "Speaking partner",
    href: "/learning/speaking",
    icon: Users,
    useWhen: "Use it when you want to talk with a classmate in the evening speaking lobby.",
    cta: "Open the lobby",
    group: "people",
    keywords: "speaking partner peer classmate talk conversation practice lobby",
    fresh: true,
    tone: "bg-averna-neon/15 text-averna-neon",
  },
  {
    name: "1-on-1 tutoring",
    href: "/tutoring",
    icon: UserCheck,
    useWhen: "Use it when you want a teacher's full attention for focused practice.",
    cta: "Book a slot",
    group: "people",
    keywords: "tutoring tutor second teacher book lesson one to one",
    tone: "bg-averna-purple/15 text-averna-purple",
    onlyWhenAvailable: "tutoring",
  },
];

/** The AI trainers for one skill (used by the Speaking and Writing pages). */
export function trainersFor(group: Exclude<CoachGroup, "people">): CoachTool[] {
  return COACH_TOOLS.filter((t) => t.group === group);
}
