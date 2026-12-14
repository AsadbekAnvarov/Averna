# Private teacher voice feedback (optional)

**Off by default.** Speaking word replay and the 10-second local practice take do not depend on this feature. Local practice and all previews are in memory. Only the teacher's explicit **Share with student** action publishes a note. No score, prior review, assessment job, message or notification changes.

## Provisioning

1. Before enabling, confirm retention/consent requirements and restrict database access to the server role. Do not expose this table via a web data API or grant browser roles access. Use a private nonproduction database first, not a preview connected to production.
2. After DBA review, apply only `prisma/sql/review_voice_notes.sql` to the intended database. This is an independent, idempotent additive script, not part of `deploy.sql`. Verify the unique test index, checks, FK constraints, and server-only grants. Do not run a full schema push. The route uses parameterized Prisma SQL, so it does not require regenerating the client.
3. Verify the existing authenticated daily cron is enabled in one deployment using that database. Set server-only `REVIEW_VOICE_NOTES=1` on intended deployments and redeploy. Keep other environments unset. Verify with test accounts and consented synthetic material before wider use.
4. From the teacher review page, select a Writing excerpt (up to 240 UTF-16 units) or a timestamp inside an available Speaking answer. Record up to 15 seconds in the browser, preview, then share. The server limits the uploaded media to 256 KiB, checks its container and re-derives the anchor; duration is a browser control, not a decoder guarantee. New uploads cannot replace a live note.

## Access and lifecycle

The student owner, the author while still assigned to this student, and an authorized admin can listen through an authenticated, non-cacheable same-origin route. No public URL or external audio store is used for these notes. An assigned author or admin can use **Remove note → Delete permanently** in the teacher's review. Removing the underlying attempt or author account cascades to the note.

Notes expire after 30 days. Expired content is denied immediately; the daily `review-voice-cleanup` job removes up to 500 expired rows per day. Monitor errors and the backlog if a run reaches 500. Database backup retention is separate. To turn off reading and writing while data ages out, use `REVIEW_VOICE_NOTES=cleanup` on the cron deployment and unset the flag elsewhere. Keep cleanup active until no rows remain. Unset disables cleanup too. For immediate removal while disabled, a DBA can bind the verified test and note IDs in `DELETE FROM "review_voice_notes" WHERE "testId" = $1 AND "id" = $2` under normal change controls.
