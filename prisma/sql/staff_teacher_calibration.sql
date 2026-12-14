-- Optional, isolated change. Not included in deploy.sql. Provision manually
-- before enabling AVERNA_TEACHER_CALIBRATION_ENABLED=1. Use a private schema
-- and server role only; never expose the table through a client-facing API.
BEGIN;
CREATE TABLE IF NOT EXISTS "teacher_calibrations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firstTeacherId" TEXT NOT NULL REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "secondTeacherId" TEXT NOT NULL REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "sampleId" TEXT NOT NULL,
    "firstRating" JSONB NOT NULL,
    "secondRating" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "teacher_calibrations_distinct_teachers" CHECK ("firstTeacherId" <> "secondTeacherId"),
    CONSTRAINT "teacher_calibrations_completion" CHECK (("secondRating" IS NULL) = ("completedAt" IS NULL))
);
CREATE INDEX IF NOT EXISTS "teacher_calibrations_firstTeacherId_createdAt_idx"
    ON "teacher_calibrations" ("firstTeacherId", "createdAt");
CREATE INDEX IF NOT EXISTS "teacher_calibrations_secondTeacherId_createdAt_idx"
    ON "teacher_calibrations" ("secondTeacherId", "createdAt");
REVOKE ALL ON TABLE "teacher_calibrations" FROM PUBLIC;
COMMIT;
