import { toLibraryObjective, SPEAKING_MINUTES, WRITING_TASK } from "@/lib/homework/library-shared";
import type { ExamTestSummary } from "@/lib/ielts/types";

/** The assignment's test timing, or no estimate for free-form or unknown work. */
export function homeworkDuration(
  task: { contentKind: string | null; contentId: string | null; contentPart: number | null },
  catalog: readonly ExamTestSummary[] = [],
): string | null {
  const { contentId, contentKind, contentPart } = task;
  if (!contentId?.trim()) return null;
  switch (contentKind) {
    case "WRITING_TASK1": return `${WRITING_TASK.task1.minutes} min`;
    case "WRITING_TASK2": return `${WRITING_TASK.task2.minutes} min`;
    case "WRITING_EXAM": return /^[^|]+\|[^|]+$/.test(contentId) ? `${WRITING_TASK.examMinutes} min` : null;
    case "SPEAKING": return `${SPEAKING_MINUTES} min`;
    case "READING":
    case "LISTENING": {
      const match = catalog.find((item) => item.id === contentId && item.skill === contentKind);
      if (!match) return null;
      const item = toLibraryObjective(match);
      const minutes = contentPart === null ? item.minutes
        : item.splittable ? item.parts[contentPart]?.minutes : undefined;
      if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return null;
      return `${contentKind === "LISTENING" ? "About " : ""}${minutes} min`;
    }
    default: return null;
  }
}
