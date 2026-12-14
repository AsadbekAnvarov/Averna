import { db } from "@/lib/db";
import type { ExitQuestion, StudentTicket, TicketReport } from "./exit-ticket";

export const ticketsEnabled = () => process.env.AVERNA_EXIT_TICKETS_ENABLED === "true";

// Only read per-question counts. The teacher must still own this exact group;
// students who have moved groups are excluded from the current-class summary.
export async function reports(userId: string, groupId: string): Promise<TicketReport[]> {
  const rows = await db.$queryRaw<(Omit<TicketReport, "openedAt"> & { openedAt: Date })[]>`
    WITH recent AS (
      SELECT x.* FROM "lesson_exit_tickets" x
      JOIN "groups" g ON g."id" = x."groupId" AND g."teacherId" = x."teacherId"
      JOIN "teachers" t ON t."id" = g."teacherId"
      JOIN "users" u ON u."id" = t."userId" AND u."role" = 'TEACHER'
      WHERE u."id" = ${userId} AND g."id" = ${groupId}
      ORDER BY x."openedAt" DESC LIMIT 5
    )
    SELECT x."id", x."prompt", x."options", x."correctIndex", x."openedAt",
      GREATEST(0, EXTRACT(EPOCH FROM (x."closesAt" - statement_timestamp())) * 1000)::int AS "remainingMs",
      ARRAY[
        COUNT(s."id") FILTER (WHERE r."choice" = 0),
        COUNT(s."id") FILTER (WHERE r."choice" = 1),
        COUNT(s."id") FILTER (WHERE r."choice" = 2)
      ]::int[] AS "counts"
    FROM recent x
    LEFT JOIN "lesson_exit_responses" r ON r."ticketId" = x."id"
    LEFT JOIN "students" s ON s."id" = r."studentId" AND s."groupId" = x."groupId"
    GROUP BY x."id", x."prompt", x."options", x."correctIndex", x."openedAt", x."closesAt"
    ORDER BY x."openedAt" DESC`;
  return rows.map((r) => ({ ...r, openedAt: r.openedAt.toISOString() }));
}

// Serialize starts for one group. Use a separate statement AFTER acquiring the
// lock so concurrent launches see the previous commit, including on pooled DBs.
export async function openTicket(userId: string, input: ExitQuestion & { groupId: string; id: string }) {
  const { id, groupId, prompt, options, correctIndex } = input;
  return db.$transaction(async (tx) => {
    const [owner] = await tx.$queryRaw<{ teacherId: string }[]>`
      SELECT g."teacherId" FROM "groups" g
      JOIN "teachers" t ON t."id" = g."teacherId"
      JOIN "users" u ON u."id" = t."userId" AND u."role" = 'TEACHER'
      WHERE g."id" = ${groupId} AND u."id" = ${userId} FOR UPDATE OF g`;
    if (!owner) return "forbidden" as const;
    const rows = await tx.$queryRaw<{ id: string }[]>`
      INSERT INTO "lesson_exit_tickets" ("id", "groupId", "teacherId", "prompt", "options", "correctIndex", "openedAt", "closesAt")
      SELECT ${id}, ${groupId}, ${owner.teacherId}, ${prompt}, ARRAY[${options[0]}, ${options[1]}, ${options[2]}]::text[],
        ${correctIndex}::int, statement_timestamp(), statement_timestamp() + INTERVAL '2 minutes'
      WHERE NOT EXISTS (
        SELECT 1 FROM "lesson_exit_tickets"
        WHERE "groupId" = ${groupId} AND "closesAt" > statement_timestamp()
      ) ON CONFLICT ("id") DO NOTHING RETURNING "id"`;
    return rows.length ? "opened" as const : "conflict" as const;
  }, { isolationLevel: "ReadCommitted" });
}

// Project only public fields, never the answer key, response totals, names or other answers.
export async function currentTicket(userId: string): Promise<StudentTicket | null> {
  const [row] = await db.$queryRaw<StudentTicket[]>`
    SELECT x."id", x."prompt", x."options",
      GREATEST(0, EXTRACT(EPOCH FROM (x."closesAt" - statement_timestamp())) * 1000)::int AS "remainingMs",
      (r."studentId" IS NOT NULL) AS "answered"
    FROM "students" s
    JOIN "users" u ON u."id" = s."userId" AND u."role" = 'STUDENT'
    JOIN "groups" g ON g."id" = s."groupId"
    JOIN "lesson_exit_tickets" x ON x."groupId" = g."id" AND x."teacherId" = g."teacherId"
    LEFT JOIN "lesson_exit_responses" r ON r."ticketId" = x."id" AND r."studentId" = s."id"
    WHERE u."id" = ${userId} AND x."openedAt" <= statement_timestamp() AND x."closesAt" > statement_timestamp()
    ORDER BY x."openedAt" DESC LIMIT 1`;
  return row ?? null;
}

// One server-timed write, including membership and teacher assignment checks.
// No points, grades, learning events, notifications or free-text student data.
export async function answerTicket(userId: string, id: string, choice: number) {
  const rows = await db.$queryRaw<{ ticketId: string }[]>`
    INSERT INTO "lesson_exit_responses" ("ticketId", "studentId", "choice", "submittedAt")
    SELECT x."id", s."id", ${choice}::int, statement_timestamp()
    FROM "students" s
    JOIN "users" u ON u."id" = s."userId" AND u."role" = 'STUDENT'
    JOIN "groups" g ON g."id" = s."groupId"
    JOIN "lesson_exit_tickets" x ON x."groupId" = g."id" AND x."teacherId" = g."teacherId"
    WHERE u."id" = ${userId} AND x."id" = ${id}
      AND x."openedAt" <= statement_timestamp() AND x."closesAt" > statement_timestamp()
    ON CONFLICT ("ticketId", "studentId") DO NOTHING RETURNING "ticketId"`;
  return rows.length === 1;
}
