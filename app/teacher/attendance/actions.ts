"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { attendanceDay, lessonDate, lessonHref, schoolToday } from "@/lib/teacher/lesson-context";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const statuses = new Set(["PRESENT", "ABSENT", "LATE", "EXCUSED"]);

async function writeAttendance(form: FormData, onlyMissing: boolean) {
  const session = await auth();
  if (!session?.user) redirect("/auth/signin");
  if (session.user.role !== "TEACHER") return;

  const groupId = form.get("groupId");
  const date = lessonDate(form.get("date"));
  if (typeof groupId !== "string" || !groupId || !date || date > schoolToday()) return;
  if (onlyMissing && form.get("confirm") !== "yes") return;

  const teacher = await db.teacher.findUnique({ where: { userId: session.user.id }, select: { id: true } });
  if (!teacher) return;

  let result: "saved" | "changed" | "unchanged" | "denied";
  try {
    result = await db.$transaction(async tx => {
      const group = await tx.group.findFirst({
        where: { id: groupId, teacherId: teacher.id },
        select: { students: { select: { id: true } } },
      });
      if (!group) return "denied";
      const ids = group.students.map(s => s.id);
      const existing = await tx.attendance.findMany({
        where: { groupId, date: attendanceDay(date), studentId: { in: ids } },
        select: { id: true, studentId: true, status: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });
      const latest = new Map<string, (typeof existing)[number]>();
      for (const row of existing) if (!latest.has(row.studentId)) latest.set(row.studentId, row);
      const edits: { studentId: string; status: string; previousId?: string }[] = [];
      for (const studentId of ids) {
        const previous = latest.get(studentId);
        if (onlyMissing) {
          if (!previous) edits.push({ studentId, status: "PRESENT" });
          continue;
        }
        const choice = form.get(`status_${studentId}`);
        const before = form.get(`original_${studentId}`);
        if (typeof choice !== "string" || !statuses.has(choice) || choice === before) continue;
        if (before !== (previous?.status ?? "")) return "changed";
        edits.push({ studentId, status: choice, previousId: previous?.id });
      }
      if (!edits.length) return "unchanged";
      const added = edits.filter(row => !row.previousId);
      if (added.length) {
        await tx.attendance.createMany({
          data: added.map(({ studentId, status }) => ({
            studentId, status, date: attendanceDay(date).gte, groupId, teacherId: teacher.id,
          })),
        });
      }
      for (const row of edits) {
        if (row.previousId) {
          await tx.attendance.update({ where: { id: row.previousId }, data: { status: row.status } });
        }
      }
      return "saved";
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    // Do not retry an explicit change against data the teacher hasn't seen.
    if (!(error && typeof error === "object" && "code" in error && error.code === "P2034")) throw error;
    result = "changed";
  }

  if (result === "denied") return;
  revalidatePath("/teacher/attendance");
  redirect(lessonHref("attendance", groupId, date, { outcome: result }));
}

export async function saveAttendance(form: FormData) {
  await writeAttendance(form, false);
}

export async function fillUnmarkedPresent(form: FormData) {
  await writeAttendance(form, true);
}
