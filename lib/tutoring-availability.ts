import { db } from "@/lib/db";

/**
 * 1-on-1 tutoring is shown to a student only when it can actually be used:
 * a second teacher has an open slot, or the student already holds a booking.
 * Otherwise the page would be a dead end ("pick a slot below" above "no
 * teachers available"), so the AI Coach card is hidden and /tutoring sends the
 * student back to the hub. It reappears by itself as soon as slots are added.
 */
export async function tutoringAvailableFor(studentId: string): Promise<boolean> {
  try {
    const usable = await db.tutorSlot.findFirst({
      where: {
        OR: [{ studentId }, { studentId: null, teacher: { isSecondTeacher: true } }],
      },
      select: { id: true },
    });
    return usable !== null;
  } catch {
    return false; // fail closed: never show a section we can't confirm works
  }
}
