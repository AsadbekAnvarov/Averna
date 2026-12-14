import { db } from "@/lib/db";
import { TRANSFER, REVERSE, RESCHEDULE, lessonEvent, transferEvent, type JournalEntry } from "./contracts";
import { stamp } from "./timetable";

const labels: Record<string, string> = {
  [TRANSFER]: "Guruh almashtirildi", [REVERSE]: "Avvalgi guruhga qaytarildi", [RESCHEDULE]: "Dars koʻchirildi",
  "Added admissions lead": "Yangi murojaat", "Confirmed trial lesson": "Sinov darsi tasdiqlandi",
  "Updated admissions lead": "Murojaat yangilandi", "Contacted admissions lead": "Aloqa qayd etildi",
  "Assigned admissions follow-up": "Keyingi aloqa belgilandi", "Recorded trial attendance": "Sinov davomati qayd etildi",
  "Enrolled admissions lead": "Qabul qayd etildi", "Closed admissions lead": "Murojaat yopildi",
  "Reopened admissions lead": "Murojaat qayta ochildi", "Reviewed attendance change": "Davomat tekshirildi",
};
function details(text: string | null): unknown {
  try { return text && text.length < 4000 ? JSON.parse(text) : null; } catch { return null; }
}

/** Called only after the server has checked both the session and the current ADMIN account.
 * Parse allowlisted shapes. Never forward raw payloads, contact information or staff notes. */
export async function recentJournal(): Promise<JournalEntry[]> {
  const events = await db.auditLog.findMany({
    where: { role: "ADMIN", action: { in: Object.keys(labels) } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 40,
    select: { id: true, actorName: true, action: true, detail: true, createdAt: true },
  });
  const rows = events.map(e => ({
    ...e, transfer: e.action === TRANSFER || e.action === REVERSE ? transferEvent.safeParse(details(e.detail)).data : null,
    lesson: e.action === RESCHEDULE ? lessonEvent.safeParse(details(e.detail)).data : null,
  }));
  const ids = [...new Set(rows.flatMap(row => row.transfer ? [row.transfer.studentId] : []))];
  const students = ids.length ? await db.student.findMany({
    where: { id: { in: ids } }, select: { id: true, groupId: true, updatedAt: true, blacklisted: true, user: { select: { name: true } } },
  }) : [];
  const map = new Map(students.map(s => [s.id, s]));
  return rows.map(row => {
    const t = row.transfer, lesson = row.lesson;
    const s = t && map.get(t.studentId);
    const reversible = !!(t && row.action === TRANSFER && !t.reversedEvent && s && !s.blacklisted &&
      s.groupId === t.after.id && s.updatedAt.toISOString() === t.afterRevision);
    const lead = row.detail?.match(/^leadId=([A-Za-z0-9_-]{1,96})$/)?.[1];
    const summary = t ? (s?.user.name || "Oʻquvchi #" + t.studentId.slice(-6)) + " · " + t.before.name + " → " + t.after.name :
      lesson ? "Guruh #" + lesson.groupId.slice(-6) + " · " + stamp(new Date(lesson.before)) + " → " + stamp(new Date(lesson.after)) :
      lead ? "Murojaat #" + lead.slice(-6) : "";
    return { id: row.id, date: stamp(row.createdAt), action: labels[row.action], actor: row.actorName, summary, reversible };
  });
}
