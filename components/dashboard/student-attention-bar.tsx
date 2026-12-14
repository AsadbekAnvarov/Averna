import Link from "next/link";
import { db } from "@/lib/db";
import { isSpeakingTime } from "@/lib/utils";
import theme from "@/components/dashboard/student-theme.module.css";
import { AlertTriangle, BookOpen, MessageSquare, Mic, Zap, Sparkles } from "lucide-react";

/**
 * Student "focus for today" bar — a friendly, scannable row of what to do next:
 * overdue homework, homework due, unread messages, live Speaking Time, and a
 * nudge to the daily challenge. Mirrors the teacher/admin attention bars for a
 * consistent feel.
 */
export async function StudentAttentionBar({
  userId,
  homeworkDue,
  homeworkOverdue,
}: {
  userId: string;
  homeworkDue: number;
  homeworkOverdue: number;
}) {
  const unread = await db.message.count({ where: { receiverId: userId, read: false } });
  const speaking = isSpeakingTime();

  const chips = [
    homeworkOverdue > 0 && {
      href: "/homework",
      icon: AlertTriangle,
      label: `${homeworkOverdue} overdue`,
      cls: theme.urgent,
    },
    homeworkDue > 0 && {
      href: "/homework",
      icon: BookOpen,
      label: `${homeworkDue} homework due`,
      cls: theme.notice,
    },
    unread > 0 && {
      href: "/messages",
      icon: MessageSquare,
      label: `${unread} new message${unread === 1 ? "" : "s"}`,
      cls: theme.notice,
    },
    speaking && {
      href: "/learning/speaking",
      icon: Mic,
      label: "Speaking Time is live",
      cls: theme.notice,
    },
    {
      href: "/challenge",
      icon: Zap,
      label: "Daily challenge",
      cls: theme.notice,
    },
  ].filter(Boolean) as { href: string; icon: any; label: string; cls: string }[];

  return (
    <nav
      aria-label="Focus today"
      // Keep every action visible on phones instead of fading/clipping the last chip.
      className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-2.5"
    >
      <span className="w-full shrink-0 text-xs sm:w-auto sm:text-sm text-gray-400 font-medium flex items-center gap-1.5">
        <Sparkles className="h-4 w-4 text-averna-neon" aria-hidden /> Focus today:
      </span>
      {chips.map((c) => {
        const Icon = c.icon;
        return (
          <Link
            key={c.label}
            href={c.href}
            className={`inline-flex min-h-11 max-w-full items-center gap-1.5 px-3 py-1.5 rounded-full border text-[13px] sm:text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-averna-neon ${c.cls}`}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {c.label}
          </Link>
        );
      })}
    </nav>
  );
}
