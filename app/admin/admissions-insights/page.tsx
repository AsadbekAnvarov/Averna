import { redirect } from "next/navigation";
import { BarChart3 } from "lucide-react";
import { AccountNotice } from "@/components/account-notice";
import { AdminHeader } from "@/components/admin/admin-header";
import { PageHeader } from "@/components/ui/page-header";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { readAdmissionsInsights, reportPeriods } from "@/lib/admissions-insights";
import { AdmissionsReport } from "./report";

export const dynamic = "force-dynamic";

type Query = { days?: string | string[]; page?: string | string[]; waiting?: string | string[] };

export default async function AdmissionsInsightsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/signin");
  const admin = session.user.role === "ADMIN"
    ? await db.user.findUnique({ where: { id: session.user.id }, select: { role: true, image: true } })
    : null;
  if (admin?.role !== "ADMIN") {
    return <AccountNotice title="Faqat adminlar uchun" message="Qabul tahlilini faqat administratorlar koʻra oladi." />;
  }

  const query = await searchParams;
  const period = reportPeriods.find(n => String(n) === query.days) ?? 30;
  const page = typeof query.page === "string" && /^[1-9]\d{0,3}$/.test(query.page) ? Number(query.page) : 1;
  const report = await readAdmissionsInsights(period).catch(() => null);

  return (
    <div className="min-h-screen premium-gradient" lang="uz">
      <div className="container mx-auto max-w-5xl px-4 py-4 sm:py-6">
        <AdminHeader user={{ name: session.user.name ?? "Admin", email: session.user.email ?? "", image: admin.image }} />
        <main>
          <PageHeader
            back={{ href: "/admin/dashboard?tab=people#leads", label: "Qabul roʻyxatiga qaytish" }}
            icon={BarChart3}
            title="Qabul tahlili"
            subtitle="Qaysi jadvalga talab bor? Qaysi manbadan kelganlar sinovdan keyin oʻqishga yozildi?"
          />
          {report ? <AdmissionsReport data={report} page={page} waitingOnly={query.waiting === "1"} /> : (
            <div role="alert" className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
              Hisobotni yuklab boʻlmadi. <a href={`?days=${period}`} className="font-semibold underline">Qayta urinish</a>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
