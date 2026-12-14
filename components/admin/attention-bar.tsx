import Link from "next/link";
import { db } from "@/lib/db";
import { UserPlus, Gift, Scale, AlertTriangle, PhoneIncoming } from "lucide-react";

/**
 * Admin focus bar — the few things across the whole platform that need a
 * decision right now: new trial requests (#trial), students awaiting placement,
 * reward requests to approve, and overloaded teachers.
 */
export async function AdminAttentionBar() {
  const [leadResult, placementResult, rewardResult, staffResult] = await Promise.allSettled([
    db.financeLead.count({ where: { status: "NEW" } }),
    db.student.count({ where: { groupId: null } }),
    db.rewardRedemption.count({ where: { status: "PENDING" } }),
    db.teacher.findMany({ select: { groups: { select: { _count: { select: { students: true } } } } } }),
  ]);

  const newLeads = leadResult.status === "fulfilled" ? leadResult.value : null;
  const unplaced = placementResult.status === "fulfilled" ? placementResult.value : null;
  const pendingRewards = rewardResult.status === "fulfilled" ? rewardResult.value : null;
  const teachers = staffResult.status === "fulfilled" ? staffResult.value : [];
  const incomplete = [leadResult, placementResult, rewardResult, staffResult].some(result => result.status === "rejected");

  // Overloaded teachers: carrying > 1.5x the average student count
  const loads = teachers.map((t) => t.groups.reduce((s, g) => s + g._count.students, 0));
  const avg = loads.length > 0 ? loads.reduce((a, b) => a + b, 0) / loads.length : 0;
  const overloaded = avg > 0 ? loads.filter((l) => l > avg * 1.5).length : 0;

  const chips = [
    !!newLeads && {
      href: "/admin/operations",
      icon: PhoneIncoming,
      label: `${newLeads} ta ariza: aloqa yoki tasdiq kutilmoqda`,
      cls: "border-averna-neon/40 bg-averna-neon/12 text-averna-neon hover:border-averna-neon/70",
    },
    !!unplaced && {
      href: "/admin/dashboard?tab=people#enroll",
      icon: UserPlus,
      label: `${unplaced} ta joylashtirish kerak`,
      cls: "border-averna-pink/30 bg-averna-pink/10 text-averna-pink hover:border-averna-pink/60",
    },
    !!pendingRewards && {
      href: "/admin/rewards",
      icon: Gift,
      label: `${pendingRewards} ta mukofot soʻrovi`,
      cls: "border-averna-purple/30 bg-averna-purple/10 text-averna-purple hover:border-averna-purple/60",
    },
    overloaded > 0 && {
      href: "/admin/teachers",
      icon: Scale,
      label: `${overloaded} ta oʻqituvchi boʻyicha oʻquvchilar soni oʻrtachadan yuqori`,
      cls: "border-red-400/30 bg-red-400/10 text-red-300 hover:border-red-400/60",
    },
  ].filter(Boolean) as { href: string; icon: any; label: string; cls: string }[];

  return (
    <div className="flex flex-wrap items-center gap-2.5 mb-6">
      <span className="text-sm text-gray-400 font-medium">Eʼtibor talab qiladi:</span>
      {incomplete && <span role="status" className="inline-flex items-center gap-2 text-sm text-amber-300">
        <AlertTriangle className="h-4 w-4" aria-hidden /> Ayrim maʼlumotlar yuklanmadi.
      </span>}
      {!incomplete && chips.length === 0 && <Link href="/admin/operations" className="inline-flex min-h-11 items-center underline">
        Bugungi vazifalarni koʻrish
      </Link>}
      {chips.map((c) => {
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
      })}
    </div>
  );
}
