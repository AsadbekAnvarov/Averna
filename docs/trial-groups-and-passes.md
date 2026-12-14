# Trial groups and confirmed passes

No schema migration is needed. No real timetable, seat counts or teacher names are bundled.

## Publishing groups

Without explicit publication the public form accepts the desired level, days and time, including a waiting-list request. No place is promised. An authorised centre operator may configure AVERNA_PUBLIC_TRIAL_GROUPS as a server-only JSON array (maximum 100 entries). Each entry requires:

- groupId: exact existing private Group id. Used only to check existence, never returned.
- code: unique lowercase public code, up to 40 letters, digits or hyphens; do not use a private id.
- name, teacher: approved public group label and instructor display name. No contact or pupil details.
- level: A1, A2, B1, B2, C1 or C2. days: array of distinct numbers, Monday 1 to Sunday 7.
- time: HH:mm in Tashkent. Morning before 12:00, afternoon before 17:00, evening thereafter.
- availability: accepting or waitlist. This is a request, never a guaranteed seat.
- through: last approved local publication date, YYYY-MM-DD.

To update this allow-list, change the environment of the intended deployment and redeploy. No directories or internal rosters are published automatically. Expired or absent entries, invalid JSON and database failures fall back to preferences. Revalidation at submission prevents a stale listing being recorded as a place.

## Confirmed invitations

Open Admin → Oʻquvchilar va qabul → Lidlar va sinov darslari. Confirm the instructor display name, future date, local time and duration (15–240 min) with the visitor. Use Sinov darsini tasdiqlash, then copy the link and give it directly to the intended visitor. Nothing is sent automatically. A status change alone does not issue a pass. Reconfirming replaces the pass; cancelling or reaching the end of the lesson invalidates it. Calendar downloads are snapshots, so replace a previously downloaded event after rescheduling.

The existing CRM note keeps a separate sealed confirmation line, hidden from the admissions form. The encrypted link fragment is not a student login. Anyone holding it can view the confirmed teacher, start and duration, not the pupil identity or private notes. Keep the fragment intact; do not log or publish it. The server checks the current record with each open. AVERNA_TRIAL_SECRET may be supplied separately; otherwise the existing NEXTAUTH_SECRET or AUTH_SECRET is used. Rotation invalidates old invitations; reconfirm before sharing new ones.
