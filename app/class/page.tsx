export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { getDashboardStudent } from "@/lib/dashboard/data";
import { AccountNotice } from "@/components/account-notice";
import { PageHeader } from "@/components/ui/page-header";
import { ClassTab } from "@/components/dashboard/tab-panels";

export const metadata = { title: "My class" };

/** My class (the former dashboard "Class" tab): teacher & messages, squad goal, rivals & class feed, community. */
export default async function ClassPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "TEACHER") redirect("/teacher/dashboard");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const student = await getDashboardStudent(session.user.id);
  if (!student) {
    return <AccountNotice title="No student profile found" message="Sign in with a student account to see your class." />;
  }

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto max-w-6xl space-y-4 px-4 py-4 pb-10 sm:space-y-6 sm:py-6">
        <PageHeader
          back={{ href: "/dashboard", label: "Back to Today" }}
          icon={Users}
          iconClassName="text-averna-blue"
          title={<>My <span className="neon-text-cyan">class</span></>}
          subtitle="Your teacher, your group and what everyone is working on."
        />
        <ClassTab student={student} userId={session.user.id} />
      </div>
    </div>
  );
}
