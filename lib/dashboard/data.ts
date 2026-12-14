/**
 * Student dashboard reads shared by app/dashboard/layout.tsx and the tab panels.
 * Wrapped in React `cache`, so the layout and the page run each query once per
 * request. Server only.
 */
import { cache } from "react";
import { db } from "@/lib/db";
import {
  DASHBOARD_HOMEWORK_SHOWN,
  homeworkCounts,
  orderDashboardHomework,
  overdueWindowStart,
} from "@/lib/dashboard/homework";
import { forStudent } from "@/lib/homework/audience";

/**
 * The signed-in user's student profile, or null. Only the user fields the
 * dashboard renders are selected, so the password hash never leaves the DB.
 */
export const getDashboardStudent = cache((userId: string) =>
  db.student.findUnique({
    where: { userId },
    include: { user: { select: { id: true, name: true, email: true, image: true } } },
  })
);

export type DashboardStudent = NonNullable<Awaited<ReturnType<typeof getDashboardStudent>>>;

/** Same student, deadline cutoff and tie-breaker for the priority task and the full list. */
const pendingHomework = cache((studentId: string, groupId: string) => {
  const now = new Date();
  return {
    now,
    where: {
      groupId,
      dueDate: { gte: overdueWindowStart(now) },
      submissions: { none: { studentId } },
      ...forStudent(studentId),
    },
    orderBy: [{ dueDate: "asc" as const }, { id: "asc" as const }],
  };
});

/** The session needs a real task, not all card data or the teacher relation. */
export const getPriorityHomework = cache(async (studentId: string, groupId: string | null) => {
  if (!groupId) return null;
  const { where, orderBy } = pendingHomework(studentId, groupId);
  return db.homework.findFirst({
    where,
    orderBy,
    select: { id: true, title: true, dueDate: true, contentKind: true, contentId: true, contentPart: true },
  });
});

/**
 * Unsubmitted homework of the student's group: overdue (within the window) and
 * upcoming. `shown` is what the Today tab lists; `counts` covers every row read.
 */
export const getDashboardHomework = cache(async (studentId: string, groupId: string | null) => {
  if (!groupId) return { shown: [], counts: { overdue: 0, upcoming: 0 } };
  const { now, where, orderBy } = pendingHomework(studentId, groupId);
  const rows = await db.homework.findMany({
    where,
    orderBy,
    take: 50,
    select: {
      id: true, title: true, description: true, dueDate: true, points: true, difficulty: true, module: true,
      contentKind: true, contentId: true, contentPart: true, contentTitle: true,
      teacher: { select: { user: { select: { name: true } } } },
    },
  });
  return {
    shown: orderDashboardHomework(rows, now).slice(0, DASHBOARD_HOMEWORK_SHOWN),
    counts: homeworkCounts(rows, now),
  };
});
