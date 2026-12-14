-- Optional, separately reviewed change. NOT part of deploy.sql.
-- Use a private Postgres schema/role; never expose this table via a public REST API.
BEGIN;
CREATE TABLE IF NOT EXISTS "review_voice_notes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "testId" TEXT NOT NULL REFERENCES "ielts_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "studentId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "anchor" JSONB NOT NULL,
    "audio" BYTEA NOT NULL CHECK (octet_length("audio") BETWEEN 12 AND 262144),
    "mimeType" TEXT NOT NULL CHECK ("mimeType" IN ('audio/webm', 'audio/mp4', 'audio/ogg')),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "review_voice_notes_testId_key" ON "review_voice_notes" ("testId");
CREATE INDEX IF NOT EXISTS "review_voice_notes_expiresAt_idx" ON "review_voice_notes" ("expiresAt");
CREATE INDEX IF NOT EXISTS "review_voice_notes_reviewerId_idx" ON "review_voice_notes" ("reviewerId");
REVOKE ALL ON TABLE "review_voice_notes" FROM PUBLIC;
COMMIT;
