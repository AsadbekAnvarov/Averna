import { redirect } from "next/navigation";
import { CalendarClock, BarChart3, ClipboardList } from "lucide-react";
import { auth } from "@/lib/auth";
import { StaffToolkit } from "@/components/layout/staff-toolkit";

export const dynamic = "force-dynamic";
export const metadata = { title: "Markaz ish vositalari", robots: { index: false, follow: false } };

export default async function AdminToolkit() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin?callbackUrl=%2Fadmin%2Ftoolkit");
  if (session.user.role !== "ADMIN") redirect(session.user.role === "TEACHER" ? "/teacher/dashboard" : "/dashboard");
  const moves = process.env.DATED_LESSON_OVERRIDES === "1";
  return (
    <StaffToolkit
      labels={{ title: "Markaz ish vositalari", subtitle: "Qabul, davomat va jadval bo‘yicha ishni rejalang. Bu sahifa hech narsa yubormaydi yoki o‘zgartirmaydi.", backHref: "/admin/dashboard", backLabel: "Boshqaruv paneliga qaytish", openLabel: "Ochish" }}
      tools={[
        { href: "/admin/operations", title: "Bugungi vazifalar va qabul", description: "Javob kutilayotgan arizalarni, sinov darslarini va tekshiriladigan davomat holatlarini bir joyda ko‘ring.", icon: ClipboardList },
        { href: "/admin/admissions-insights", title: "Guruh talabi va qabul manbalari", description: "Qaysi daraja va jadvalga talab borligini, qaysi manbadan kelganlar darsga qatnashganini solishtiring.", icon: BarChart3 },
        { href: "/admin/change-control", title: "O‘zgarishlar jurnali", description: `O‘quvchini ko‘chirishdan oldin o‘zgarishni tekshiring va yozuvni saqlang.${moves ? " Tasdiqlashdan oldin dars vaqtini ham tekshirishingiz mumkin." : " Dars vaqtini ko‘chirish hali yoqilmagan."}`, icon: CalendarClock },
      ]}
    />
  );
}
