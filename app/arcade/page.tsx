export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Gamepad2, Gift, Zap } from "lucide-react";
import { auth } from "@/lib/auth";
import { getDashboardStudent } from "@/lib/dashboard/data";
import { AccountNotice } from "@/components/account-notice";
import { PageHeader } from "@/components/ui/page-header";
import { PlayTab } from "@/components/dashboard/tab-panels";

export const metadata = { title: "Arcade & Rewards" };

const LINKS = [
  { href: "/challenge", icon: Zap, title: "Daily Challenge", text: "Today's quick quiz for bonus XP." },
  { href: "/rewards", icon: Gift, title: "Rewards Store", text: "Spend your points on prizes." },
];

/**
 * Arcade & Rewards (the former dashboard "Play" tab): mood, Daily Spin, quests,
 * Mystery Box, the seven word games, Study Buddy — plus the Daily Challenge and
 * the Rewards Store. The game layer is hidden by Focus mode (data-gamified).
 */
export default async function ArcadePage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role === "TEACHER") redirect("/teacher/dashboard");
  if (session.user.role === "ADMIN") redirect("/admin/dashboard");

  const student = await getDashboardStudent(session.user.id);
  if (!student) {
    return <AccountNotice title="No student profile found" message="Sign in with a student account to play." />;
  }

  return (
    <div className="min-h-screen premium-gradient">
      <div className="container mx-auto max-w-6xl space-y-4 px-4 py-4 pb-10 sm:space-y-6 sm:py-6">
        <PageHeader
          back={{ href: "/dashboard", label: "Back to Today" }}
          icon={Gamepad2}
          iconClassName="text-averna-pink"
          title={<>Arcade &amp; <span className="neon-text-cyan">Rewards</span></>}
          subtitle="Word games, daily rewards and your study buddy — learning that feels like play."
        />
        <ul role="list" className="grid gap-3 sm:grid-cols-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="av-panel glow-hover group flex min-h-[44px] items-center gap-3 rounded-2xl p-4">
                <l.icon className="h-5 w-5 shrink-0 text-averna-pink" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">{l.title}</span>
                  <span className="block text-xs text-gray-400">{l.text}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-gray-500 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <p className="hidden rounded-xl border border-white/10 p-4 text-sm text-gray-400 [body.focus-mode_&]:block">
          Focus mode is on, so the games are hidden. Turn it off in Customize to play.
        </p>
        <PlayTab student={student} userId={session.user.id} />
      </div>
    </div>
  );
}
