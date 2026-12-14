import Link from "next/link";
import { UserPlus, GraduationCap, Layers, MessageSquare } from "lucide-react";
import type { ReactNode } from "react";
import styles from "@/app/admin/dashboard/forest-dashboard.module.css";

export function AdminQuickActions() {
  const actions = [
    { href: "/admin/dashboard?tab=people#enroll", label: "Oʻquvchini qabul qilish", icon: UserPlus },
    { href: "/admin/teachers", label: "Oʻqituvchilar", icon: GraduationCap },
    { href: "/admin/groups", label: "Guruhlar", icon: Layers },
    { href: "/messages", label: "Xabarlar", icon: MessageSquare },
  ];
  return (
    <section className="glass rounded-2xl border p-4 sm:p-5" aria-labelledby="admin-quick-actions">
      <h2 id="admin-quick-actions" className="text-lg font-semibold text-white">Tezkor amallar</h2>
      <p className="mt-1 text-sm text-gray-400">Qabul, oʻqituvchilar va guruhlar: eng koʻp ishlatiladigan amallar.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {actions.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={styles.quickAction + " flex min-h-14 items-center gap-2 rounded-xl p-2.5 text-sm font-medium sm:gap-3 sm:p-3"}>
            <span className={styles.tileIcon + " h-7 w-7 rounded-lg sm:h-9 sm:w-9"}>
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
            </span>
            <span className="min-w-0">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function AdminToolsDisclosure({ children }: { children: ReactNode }) {
  return (
    <details className="glass rounded-2xl border p-4 sm:p-5">
      <summary className="min-h-11 cursor-pointer text-lg font-semibold text-white">Qoʻshimcha boshqaruv vositalari</summary>
      <p className="mb-5 mt-2 text-sm text-gray-400">Kontent, xabarlar va tizim vositalari. Kundalik amallar uchun yuqoridagi asosiy boʻlimlardan foydalaning.</p>
      {children}
    </details>
  );
}
