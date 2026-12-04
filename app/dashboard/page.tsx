export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboardStudent } from "@/lib/dashboard/data";
import { parseDashboardTab, type DashboardTabKey } from "@/lib/dashboard/tabs";
import { HomeTab } from "@/components/dashboard/tab-panels";

/**
 * Legacy `?tab=` bookmarks redirect cleanly to their dedicated first-class
 * pages now that /dashboard is a single calm, focused "Today" screen.
 */
const LEGACY_TAB_REDIRECTS: Partial<Record<DashboardTabKey, string>> = {
  learn: "/coach",
  progress: "/progress",
  class: "/rankings",
  fun: "/arcade",
};

export default async function DashboardPage(props: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const searchParams = (await props.searchParams) ?? {};
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "ADMIN" || session.user.role === "TEACHER") return null;

  const requestedTab = parseDashboardTab(searchParams.tab);
  const target = LEGACY_TAB_REDIRECTS[requestedTab];
  if (target) redirect(target);

  const student = await getDashboardStudent(session.user.id);
  if (!student) return null;

  return <HomeTab student={student} userId={session.user.id} />;
}
