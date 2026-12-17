export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboardStudent } from "@/lib/dashboard/data";
import { formerTabRedirect } from "@/lib/dashboard/tabs";
import { HomeTab } from "@/components/dashboard/tab-panels";

/**
 * Student dashboard — one focused Today screen (the shell lives in
 * ./layout.tsx): today's session (5 / 10 / 20 min), streak and XP, the path to
 * the target band, what's due, a short skills summary that links to /progress,
 * and the daily challenge. The former sub-tabs have their own pages now:
 *   Learn → /learning · Progress → /progress · Class → /class · Play → /arcade
 * and old `/dashboard?tab=…` links are redirected there.
 */
export default async function DashboardPage(props: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const searchParams = (await props.searchParams) ?? {};
  const moved = formerTabRedirect(searchParams.tab);
  if (moved) redirect(moved);

  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  // The layout redirects teachers / admins and shows the notice for a missing profile.
  if (session.user.role === "ADMIN" || session.user.role === "TEACHER") return null;

  const student = await getDashboardStudent(session.user.id);
  if (!student) return null;

  return <HomeTab student={student} userId={session.user.id} />;
}
