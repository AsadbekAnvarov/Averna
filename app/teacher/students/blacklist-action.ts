"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { BLACKLIST_REASON_LIMIT, BLACKLIST_TITLE, blacklistNotice } from "@/lib/teacher/blacklist-copy";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function confirmStudentBlacklist(form: FormData) {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  const actor = session.user;
  if (actor.role !== "TEACHER") return;

  const studentId = form.get("studentId");
  const input = form.get("reason");
  const reason = typeof input === "string" ? input.trim() : "";
  if (typeof studentId !== "string" || !studentId || !reason || reason.length > BLACKLIST_REASON_LIMIT || form.get("confirm") !== "notify") return;

  const teacher = await db.teacher.findUnique({ where: { userId: actor.id }, select: { id: true } });
  if (!teacher) return;
  const wrote = await db.$transaction(async tx => {
    // The update repeats the ownership check, including during concurrent group transfers.
    const where = { id: studentId, group: { teacherId: teacher.id }, blacklisted: false };
    const student = await tx.student.findFirst({ where, select: { userId: true } });
    if (!student) return false;
    const result = await tx.student.updateMany({ where, data: { blacklisted: true, blacklistReason: reason } });
    if (result.count !== 1) return false;
    // In-app only, with the exact copy the teacher previewed. Keep the audit
    // free of raw reasons, names of students and notification text.
    await tx.notification.create({
      data: { userId: student.userId, type: "system", title: BLACKLIST_TITLE, message: blacklistNotice(reason), link: "/dashboard" },
    });
    await tx.auditLog.create({
      data: { actorId: actor.id, actorName: actor.name ?? "Teacher", role: actor.role, action: "Added conduct flag", detail: `studentId=${studentId}` },
    });
    return true;
  });
  if (wrote) revalidatePath("/teacher/students");
}
