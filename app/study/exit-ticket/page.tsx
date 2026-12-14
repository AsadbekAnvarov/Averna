import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ticketsEnabled } from "@/lib/lesson-workshop/exit-store";
import { JoinTicket } from "@/components/lesson-workshop/join-ticket";

export const dynamic = "force-dynamic";
export const metadata = { title: "Exit ticket · Averna" };

export default async function ExitTicketPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role !== "STUDENT") redirect("/dashboard");
  return (
    <main className="min-h-screen premium-gradient pb-24">
      <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
        <Link className="inline-flex min-h-11 items-center text-sm text-averna-neon hover:underline" href="/dashboard">← Dashboard</Link>
        <h1 className="mb-2 mt-3 text-3xl font-bold text-white">Exit ticket</h1>
        <p className="mb-6 text-gray-300">One question, two minutes for the group. No grade or points. Your teacher sees the totals for each choice.</p>
        {ticketsEnabled() ? <JoinTicket key={session.user.id} /> : <p className="av-panel rounded-xl p-5">Exit tickets are not enabled at this centre yet.</p>}
      </div>
    </main>
  );
}
