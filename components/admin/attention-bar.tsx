import Link from "next/link";
import { db } from "@/lib/db";
import { UserPlus, Gift, Scale, CheckCircle2, PhoneIncoming } from "lucide-react";

/**
 * Admin focus bar — the few things across the whole platform that need a
 * decision right now: new trial requests (#trial), students awaiting placement,
 * reward requests to approve, and overloaded teachers.
 */
export async function AdminAttentionBar() {
  const [newLeads, unplaced, pendingRewards, teachers] = await Promise.all([
    db.financeLead.count({ where: { status: "NEW" } }).catch(() => 0),
    db.student.count({ where: { groupId: null } }),
    db.rewardRedemption.count({ where: { status: "PENDING" } }),
    db.teacher.findMany({ select: { groups: { select: { _count: { select: { students: true } } } } } }),
  ]);

  // Overloaded teachers: carrying > 1.5x the average student count
  const loads = teachers.map((t) => t.groups.reduce((s, g) => s + g._count.students, 0));
  const avg = loads.length > 0 ? loads.reduce((a, b) => a + b, 0) / loads.length : 0;
  const overloaded = avg > 0 ? loads.filter((l) => l > avg * 1.5).length : 0;

  const chips = [
    newLeads > 0 && {
      href: "/admin/dashboard?tab=people#leads",
      icon: PhoneIncoming,
      label: `${newLeads} ta yangi ariza (sinov darsi)`,
      cls: "border-averna-neon/40 bg-averna-neon/12 text-averna-neon hover:border-averna-neon/70",
    },
    unplaced > 0 && {
      href: "/admin/dashboard?tab=people#enroll",
      icon: UserPlus,
      label: `${unplaced} ta joylashtirish kerak`,
      cls: "border-averna-pink/30 bg-averna-pink/10 text-averna-pink hover:border-averna-pink/60",
    },
    pendingRewards > 0 && {
      href: "/admin/rewards",
      icon: Gift,
      label: `${pendingRewards} ta mukofot soʻrovi`,
      cls: "border-averna-purple/30 bg-averna-purple/10 text-averna-purple hover:border-averna-purple/60",
    },
    overloaded > 0 && {
      href: "/admin/teachers",
      icon: Scale,
      label: `${overloaded} ta oʻqituvchi ortiqcha yuklangan`,
      cls: "border-red-400/30 bg-red-400/10 text-red-300 hover:border-red-400/60",
    },
  ].filter(Boolean) as { href: string; icon: any; label: string; cls: string }[];

  return (
    <div className="flex flex-wrap items-center gap-2.5 mb-6">
      <span className="text-sm text-gray-400 font-medium">Eʼtibor talab qiladi:</span>
      {chips.length === 0 ? (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-averna-neon/30 bg-averna-neon/10 text-averna-neon text-sm">
          <CheckCircle2 className="h-4 w-4" /> Hammasi joyida
        </span>
      ) : (
        chips.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors ${c.cls}`}
            >
              <Icon className="h-4 w-4" />
              {c.label}
            </Link>
          );
        })
      )}
    </div>
  );
}
