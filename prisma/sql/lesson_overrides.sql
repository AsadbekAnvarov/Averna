-- Optional: separately reviewed, never part of deploy.sql.
BEGIN;
CREATE TABLE IF NOT EXISTS "lesson_overrides" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "groupId" TEXT NOT NULL REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "teacherId" TEXT NOT NULL,
  "baseSchedule" TEXT NOT NULL,
  "originalAt" TIMESTAMP(3) NOT NULL,
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("endAt" > "startAt" AND "originalAt" <> "startAt")
);
CREATE UNIQUE INDEX IF NOT EXISTS "lesson_overrides_groupId_originalAt_key" ON "lesson_overrides" ("groupId", "originalAt");
CREATE INDEX IF NOT EXISTS "lesson_overrides_teacherId_startAt_idx" ON "lesson_overrides" ("teacherId", "startAt");
REVOKE ALL ON TABLE "lesson_overrides" FROM PUBLIC;
COMMIT;
