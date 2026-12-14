import { redirect } from "next/navigation";
import Link from "next/link";
import { History } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminHeader } from "@/components/admin/admin-header";
import { PageHeader } from "@/components/ui/page-header";
import { id, type StudentChoice } from "@/lib/change-control/contracts";
import { activeAdmin } from "@/lib/change-control/service";
import { recentJournal } from "@/lib/change-control/journal";
import { lessonsEnabled } from "@/lib/change-control/dates";
import { ChangePanel } from "./panel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Oʻzgarishlar jurnali" };

export default async function ChangesPage(props: { searchParams: Promise<{ group?: string; student?: string }> }) {
  const user = (await auth())?.user;
  if (!user?.id) redirect("/auth/signin");
  if (user.role !== "ADMIN") redirect("/dashboard");
  const q = await props.searchParams;
  const studentId = id.safeParse(q.student).data;
  const selectedGroup = id.safeParse(q.group).data;
  const available = await activeAdmin(db, user.id).catch(() => null);
  if (!available) return <p role="alert" className="p-6">Administrator huquqini tekshirib boʻlmadi.</p>;
  const fields = { id: true, groupId: true, user: { select: { name: true } } } as const;
  const selected = studentId ? await db.student.findFirst({
    where: { id: studentId, groupId: { not: null }, blacklisted: false, user: { role: "STUDENT" } }, select: fields,
  }) : null;
  const source = selected?.groupId || selectedGroup;
  const [groups, members, events] = await Promise.all([
    db.group.findMany({
      take: 301, orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true, schedule: true, teacher: { select: { user: { select: { name: true } } } } },
    }),
    source ? db.student.findMany({
      where: { groupId: source, blacklisted: false, user: { role: "STUDENT" } },
      orderBy: [{ user: { name: "asc" } }, { id: "asc" }], take: 201, select: fields,
    }) : [],
    recentJournal(),
  ]);
  const students: StudentChoice[] = [...(selected ? [selected] : []), ...members.slice(0, 200).filter(s => s.id !== selected?.id)]
    .map(s => ({ id: s.id, groupId: s.groupId!, name: s.user.name || "Oʻquvchi" }));
  return <main className="premium-gradient min-h-screen">
    <div className="container mx-auto max-w-5xl space-y-5 px-4 py-5">
      <AdminHeader user={{ name: user.name ?? "Admin", email: user.email ?? "" }} />
      <PageHeader back={{ href: "/admin/dashboard", label: "Admin paneli" }} icon={History} title="Oʻzgarishlar jurnali"
        subtitle="Avval taʼsirini tekshiring, soʻng tasdiqlang. Barcha vaqtlar Toshkent vaqti bilan." />
      {studentId && !selected && <p role="status">Oʻquvchi topilmadi, hali guruhga qoʻshilmagan yoki hisob muzlatilgan.</p>}
      {(groups.length > 300 || members.length > 200) && <p role="status">Birinchi 300 guruh va har guruhning 200 faol oʻquvchisi koʻrsatiladi.</p>}
      <ChangePanel key={[source, selected?.id, events[0]?.id].join(":")}
        groups={groups.slice(0, 300).map(g => ({ id: g.id, name: g.name, schedule: g.schedule, teacher: g.teacher.user.name ?? "" }))}
        students={students} source={source || ""} selected={selected?.id || ""} events={events} enabled={lessonsEnabled()} />
      <Link href="/admin/logs" className="inline-block py-3 text-sm text-brand-ink underline">Toʻliq audit jurnali</Link>
    </div>
  </main>;
}
