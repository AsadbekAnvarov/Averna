import { redirect } from "next/navigation";
import { BookOpen, ClipboardCheck, FileCheck2, GitCompare, ListChecks, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { StaffToolkit } from "@/components/layout/staff-toolkit";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teaching tools", robots: { index: false, follow: false } };

export default async function TeacherToolkit() {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin?callbackUrl=%2Fteacher%2Ftoolkit");
  if (session.user.role !== "TEACHER") redirect(session.user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
  const exitTickets = process.env.AVERNA_EXIT_TICKETS_ENABLED === "true";
  const calibration = process.env.AVERNA_TEACHER_CALIBRATION_ENABLED === "1";
  return (
    <StaffToolkit
      labels={{ title: "Teaching tools", subtitle: "Plan a lesson, manage review priorities and check whether feedback helped your own classes.", backHref: "/teacher/dashboard", backLabel: "Back to dashboard", openLabel: "Open" }}
      tools={[
        { href: "/teacher/lesson-workshop", title: "Lesson workshop", description: `Draft a lesson and shape one objective at three levels.${exitTickets ? " Create a short exit check on the same page." : " Exit checks are not enabled here yet."}`, icon: BookOpen },
        { href: "/teacher/reviews", title: "Review queue", description: "See what needs grading first and why it is higher in the queue.", icon: ListChecks },
        { href: "/teacher/correction-impact", title: "Correction follow-through", description: "See which corrections students transferred to an independent practice task.", icon: FileCheck2 },
        { href: "/teacher/cover", title: "Cover handoff", description: "Preview a minimal class handoff before sharing with an authorized colleague.", icon: Users },
        { href: "/teacher/calibration", title: "Blind scoring calibration", description: "Independently score the same practice sample and compare the criteria after both ratings are saved.", icon: GitCompare, ...(calibration ? {} : { unavailable: "Not yet available in this environment." }) },
        { href: "/teacher/lesson-workshop#exit-ticket", title: "Two-minute exit check", description: "Check what your class understood before moving on.", icon: ClipboardCheck, ...(exitTickets ? {} : { unavailable: "Not yet available in this environment." }) },
      ]}
    />
  );
}
