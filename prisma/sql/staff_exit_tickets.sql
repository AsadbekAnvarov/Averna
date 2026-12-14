-- OPTIONAL: operator-reviewed, NOT part of deploy.sql. Run only on a private
-- PostgreSQL schema with a trusted server role. Leave AVERNA_EXIT_TICKETS_ENABLED
-- unset until storage and the group/role checks have been verified in staging.
BEGIN;
CREATE TABLE IF NOT EXISTS "lesson_exit_tickets" (
  "id" TEXT PRIMARY KEY,
  "teacherId" TEXT NOT NULL REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "groupId" TEXT NOT NULL REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "prompt" TEXT NOT NULL CHECK (char_length(btrim("prompt")) BETWEEN 3 AND 800),
  "options" TEXT[] NOT NULL CHECK (array_ndims("options") = 1 AND cardinality("options") = 3 AND array_position("options", NULL) IS NULL),
  "correctIndex" INTEGER NOT NULL CHECK ("correctIndex" BETWEEN 0 AND 2),
  "openedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "closesAt" TIMESTAMPTZ(3) NOT NULL,
  CHECK ("closesAt" = "openedAt" + INTERVAL '2 minutes')
);
CREATE INDEX IF NOT EXISTS "lesson_exit_tickets_group_opened_idx" ON "lesson_exit_tickets" ("groupId", "openedAt");
CREATE INDEX IF NOT EXISTS "lesson_exit_tickets_teacher_idx" ON "lesson_exit_tickets" ("teacherId");

CREATE TABLE IF NOT EXISTS "lesson_exit_responses" (
  "ticketId" TEXT NOT NULL REFERENCES "lesson_exit_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "studentId" TEXT NOT NULL REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "choice" INTEGER NOT NULL CHECK ("choice" BETWEEN 0 AND 2),
  "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("ticketId", "studentId")
);
CREATE INDEX IF NOT EXISTS "lesson_exit_responses_student_idx" ON "lesson_exit_responses" ("studentId");
REVOKE ALL ON TABLE "lesson_exit_tickets", "lesson_exit_responses" FROM PUBLIC;
COMMIT;
