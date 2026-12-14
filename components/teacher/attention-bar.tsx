import Link from "next/link";
import { db } from "@/lib/db";
import type { PendingReviewSummary } from "@/lib/review/queue";
import { CheckSquare, MessageSquare, CheckCircle2, ClipboardCheck } from "lucide-react";

/** The same review summary powers the detailed card; failed reads never become zero. */
export async function TeacherAttentionBar({ toGrade, userId, reviews }: {
  toGrade: number;
  userId: string;
  reviews: Promise<PendingReviewSummary | null>;
}) {
  const [unread, exam] = await Promise.all([
    db.message.count({ where: { receiverId: userId, read: false } }).catch(() => null),
    reviews,
  ]);
  const needsRefresh = unread === null || !exam || exam.noTeacherProfile;
  const chips = [
    toGrade > 0 && {
      href: "/teacher/homework",
      icon: CheckSquare,
      label: `${toGrade} homework to grade`,
      cls: "border-amber-400/30 bg-amber-400/10 text-amber-300 hover:border-amber-400/60",
    },
    !!exam && (exam.total > 0 || exam.truncated) && {
      href: "/teacher/reviews",
      icon: ClipboardCheck,
      label: `${exam.total}${exam.truncated ? "+" : ""} Writing / Speaking to review`,
      cls: "border-amber-400/30 bg-amber-400/10 text-amber-300 hover:border-amber-400/60",
    },
    unread !== null && unread > 0 && {
      href: "/messages",
      icon: MessageSquare,
      label: `${unread} new message${unread === 1 ? "" : "s"}`,
      cls: "border-averna-cyan/30 bg-averna-cyan/10 text-averna-cyan hover:border-averna-cyan/60",
    },
  ].filter(Boolean) as { href: string; icon: typeof CheckSquare; label: string; cls: string }[];

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="text-sm text-gray-400 font-medium">Needs attention:</span>
      {chips.length === 0 && !needsRefresh ? (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-averna-neon/30 bg-averna-neon/10 text-averna-neon text-sm">
          <CheckCircle2 className="h-4 w-4" /> No pending homework, recent reviews or unread messages
        </span>
      ) : (
        chips.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className={`inline-flex min-h-[44px] items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors lg:min-h-0 ${c.cls}`}
            >
              <Icon className="h-4 w-4" />
              {c.label}
            </Link>
          );
        })
      )}
      {needsRefresh && <p role="status" className="text-sm text-amber-300">Some counts are unavailable. <Link href="/teacher/reviews" className="underline">Open the review queue</Link></p>}
    </div>
  );
}
