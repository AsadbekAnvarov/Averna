import { describe, expect, it } from "vitest";
import { homeworkDuration } from "@/lib/session/homework-timing";
import { summarizeListening, summarizeReading } from "@/lib/ielts/format";
import { READING_SEED_A } from "@/lib/ielts/content/reading-a";
import { LISTENING_SEED_A } from "@/lib/ielts/content/listening-a";

describe("Today homework timing", () => {
  const sample = { contentKind: "WRITING_EXAM", contentId: "prompt1|prompt2", contentPart: null };
  it("uses the fixed exam timing for each Writing mode and the Speaking range", () => {
    expect(homeworkDuration(sample)).toBe("60 min");
    expect(homeworkDuration({ ...sample, contentKind: "WRITING_TASK1", contentId: "prompt1" })).toBe("20 min");
    expect(homeworkDuration({ ...sample, contentKind: "WRITING_TASK2", contentId: "prompt2" })).toBe("40 min");
    expect(homeworkDuration({ ...sample, contentKind: "SPEAKING", contentId: "set" })).toBe("11–14 min");
  });
  it("uses the correct timer for a full Reading paper or its assigned passage", () => {
    const paper = summarizeReading(READING_SEED_A[0]);
    const task = { contentKind: "READING", contentId: paper.id, contentPart: null };
    expect(homeworkDuration(task, [paper])).toBe("60 min");
    expect(homeworkDuration({ ...task, contentPart: 1 }, [paper])).toBe("20 min");
    expect(homeworkDuration({ ...task, contentPart: 9 }, [paper])).toBeNull();
  });
  it("labels Listening time as approximate and does not invent a whole-audio cut", () => {
    const paper = summarizeListening(LISTENING_SEED_A[0]);
    const task = { contentKind: "LISTENING", contentId: paper.id, contentPart: null };
    expect(homeworkDuration(task, [paper])).toBe(`About ${paper.timeLimit} min`);
    expect(homeworkDuration({ ...task, contentPart: 1 }, [
      { ...paper, recordingMode: "whole", splittable: false },
    ])).toBeNull();
    const aligned = paper.partInfo.map((p) => ({ ...p, durationMs: 225_000 }));
    expect(homeworkDuration({ ...task, contentPart: 1 }, [
      { ...paper, recordingMode: "whole", splittable: true, partInfo: aligned },
    ])).toBe("About 5 min");
  });
  it("leaves duration unknown for classic, stale or incomplete exam homework", () => {
    expect(homeworkDuration({ ...sample, contentKind: null })).toBeNull();
    expect(homeworkDuration({ ...sample, contentId: "prompt1|" })).toBeNull();
    expect(homeworkDuration({ ...sample, contentKind: "READING" }, [])).toBeNull();
  });
});
