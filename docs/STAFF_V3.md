# Staff rollout

Open /teacher/toolkit or /admin/toolkit with the appropriate role. Do not use production accounts or real student data for Preview tests.

The lesson workshop, review priorities, cover handoff, correction evidence, admissions controls and source insights run without new tables. There is no automatic messaging or production promotion. Historical visits/attribution without evidence remain unknown.

Three features are off until a private staging database has been provisioned and separately checked:

| Feature | Manual SQL (never in deploy.sql) | Server flag |
| --- | --- | --- |
| Blind scoring | prisma/sql/staff_teacher_calibration.sql | AVERNA_TEACHER_CALIBRATION_ENABLED=1 |
| Exit ticket | prisma/sql/staff_exit_tickets.sql | AVERNA_EXIT_TICKETS_ENABLED=true |
| One dated lesson move | prisma/sql/lesson_overrides.sql | DATED_LESSON_OVERRIDES=1 |

For moves, audit history and undo see [change-control.md](change-control.md). A missing room record is not a verified room check. No migration is applied by flipping flags.

Validate as two different roles. On staging test a stale confirmation, a closed ticket, a reassigned student, and a reschedule without a room record. Confirm no notifications are sent and no earlier history disappears.
