import Link from "next/link";
import { redirect } from "next/navigation";
import { Scale } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { TeacherHeader } from "@/components/teacher/teacher-header";
import { PageHeader } from "@/components/ui/page-header";
import { calibrationKey, loadRounds, pairingCode } from "@/lib/teacher/calibration-store";
import { CalibrationWorkspace } from "./workspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teacher calibration" };

export default async function CalibrationPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return redirect("/auth/signin");
  if (session.user.role !== "TEACHER") return redirect("/dashboard");
  const teacher = await db.teacher.findFirst({
    where: { userId: session.user.id, user: { role: "TEACHER" } }, select: { id: true },
  });
  if (!teacher) return redirect("/dashboard");
  const key = calibrationKey();
  const raw = (await searchParams).page;
  const page = typeof raw === "string" && /^\d{1,4}$/.test(raw) ? Number(raw) : 0;
  const data = key ? await loadRounds(teacher.id, page).catch(() => null) : null;

  return (
    <div className="min-h-screen premium-gradient text-white">
      <div className="container mx-auto max-w-6xl px-4 py-5 sm:py-7">
        <TeacherHeader user={{ name: session.user.name ?? "Teacher", email: session.user.email ?? "" }} />
        <main>
          <PageHeader
            title="Teacher calibration" icon={Scale}
            back={{ href: "/teacher/dashboard", label: "Back to Dashboard" }}
            subtitle="Mark the same practice text independently. Compare evidence only after both teachers lock their decisions."
          />
          {data && key ? (
            <>
              <CalibrationWorkspace code={pairingCode(teacher.id, key)} rounds={data.rounds} />
              <nav className="mt-5 flex gap-5 text-sm text-averna-cyan" aria-label="Calibration pages">
                {page > 0 && <Link className="inline-flex min-h-11 items-center underline" href={"?page=" + (page - 1)}>Previous rounds</Link>}
                {data.hasNext && <Link className="inline-flex min-h-11 items-center underline" href={"?page=" + (page + 1)}>More rounds</Link>}
              </nav>
            </>
          ) : (
            <p role="status" className="rounded-2xl border border-white/10 bg-surface-panel p-6 text-gray-200">
              {key ? "Could not load your rounds. Please try again later." : "Paired calibration is not enabled at your centre."}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
