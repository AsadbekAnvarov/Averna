import { db } from "@/lib/db";
import { groupPatterns, type Pattern } from "./plans";

// Bounded by the latest four Reading/Listening attempts per current learner.
// No names, answer strings, teacher notes or student IDs leave the database.
export async function loadPatterns(teacherId: string, groupId: string) {
  const rows = await db.$queryRaw<Pattern[]>`
    WITH recent AS (
      SELECT s."id" AS learner, a."module"::text AS skill, a.items
      FROM "groups" g
      JOIN "students" s ON s."groupId" = g."id"
      CROSS JOIN LATERAL (
        SELECT t."module", t."aiAnalysis"->'items' AS items
        FROM "ielts_tests" t
        WHERE t."studentId" = s."id" AND t."module" IN ('READING', 'LISTENING')
          AND t."completedAt" >= statement_timestamp() - INTERVAL '28 days'
        ORDER BY t."completedAt" DESC, t."id" DESC LIMIT 4
      ) a
      WHERE g."teacherId" = ${teacherId} AND g."id" = ${groupId}
    )
    SELECT skill, i->>'kind' AS kind, COUNT(*)::int AS attempts,
      COUNT(*) FILTER (WHERE i->>'correct' = 'false')::int AS missed,
      COUNT(DISTINCT learner) FILTER (WHERE i->>'correct' = 'false')::int AS learners
    FROM recent CROSS JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(items) = 'array' THEN items ELSE '[]'::jsonb END
    ) AS i
    WHERE i->>'correct' IN ('true', 'false') AND i->>'kind' IS NOT NULL
    GROUP BY skill, i->>'kind'
    HAVING COUNT(*) >= 4 AND COUNT(DISTINCT learner) FILTER (WHERE i->>'correct' = 'false') >= 2`;
  return groupPatterns(rows);
}
