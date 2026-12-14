import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { READING_SEED_A } from "@/lib/ielts/content/reading-a";
import { LISTENING_SEED_A } from "@/lib/ielts/content/listening-a";
import type { GradeItem, ListeningPartAudio } from "@/lib/ielts/types";
import { partEvidence } from "@/lib/review/evidence";
import { canPractiseReview, decoderCue, proofFeedback, readingExercise } from "@/lib/review/practice-rescue";
import { EvidenceScope, ResultRecording } from "@/components/exam/results/evidence";
import { evidenceDoc } from "@/components/exam/results/evidence-doc";
import { ListeningDecoder, ReadingProof } from "@/components/exam/results/practice-lab";

const listening = LISTENING_SEED_A[0].parts[0];
const reading = READING_SEED_A[0].parts[0];
const question = listening.groups.flatMap((group) => group.questions).find((q) => q.n === 7)!;
const wrong: GradeItem = {
  n: 7, kind: "gap", given: "Tuesday", expected: "Thursday", accepted: ["Thursday"],
  correct: false, explanation: question.explanation,
};
const evidence = partEvidence(listening, new Map([[7, wrong]]))[7];
// Synthetic recording metadata on the real catalog transcript. No production media or storage.
const audio: ListeningPartAudio = {
  url: "https://example.test/practice.mp3", durationMs: 90000,
  timeline: [{ i: evidence.paragraphIndex, startMs: 21500, endMs: 29600 }],
};
const grade: GradeItem = { n: 8, kind: "tfng", given: "TRUE", expected: "FALSE", accepted: ["FALSE"], correct: false };

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("does not offer practice controls to observers or for mock attempts", () => {
  expect(canPractiseReview(true, { mock: false, mockAttemptId: null })).toBe(true);
  expect(canPractiseReview(false, { mock: false, mockAttemptId: null })).toBe(false);
  expect(canPractiseReview(true, { mock: true, mockAttemptId: null })).toBe(false);
  expect(canPractiseReview(true, { mock: false, mockAttemptId: "mock-1" })).toBe(false);
});

describe("Listening Decoder", () => {
  it("grounds the change from Tuesday to Thursday in Averna's own Q7, not a canned script", () => {
    const cue = decoderCue(listening, wrong, evidence, audio);
    expect(cue.correction).toEqual({ first: "Tuesday", signal: "wait", final: "Thursday" });
    expect(cue.transcript).toContain("Thursday would be better");
    expect(cue.clip).toEqual({ startMs: 21500, endMs: 29600, source: "line" });
    expect(decoderCue(listening, { ...wrong, given: "Saturday" }, evidence, audio).correction).toBeNull();
  });
  it("uses a supplied whole recording window; never borrows part timings or invents offsets", () => {
    expect(decoderCue(listening, wrong, evidence, audio, { 7: { startMs: 1000, endMs: 2000 } }).clip)
      .toEqual({ source: "window", startMs: 1000, endMs: 2000 });
    for (const bounds of [{ startMs: -1, endMs: 20 }, { startMs: 30, endMs: 30 }, { startMs: 0, endMs: 90001 }]) {
      expect(decoderCue(listening, wrong, evidence, audio, { 7: bounds }).clip).toBeNull();
    }
    expect(decoderCue(listening, wrong, evidence, audio, {}).clip).toBeNull();
    expect(decoderCue(listening, wrong, evidence, { ...audio, timeline: [] }).clip).toBeNull();
    expect(decoderCue(listening, wrong, undefined, audio).clip).toBeNull();
  });
  it("replays at 0.75× on the existing player from the exact start and stops on the end boundary", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(
      <EvidenceScope no={1} doc={evidenceDoc(listening)} media={<ResultRecording url={audio.url} no={1} />}>
        <ListeningDecoder n={7} cue={decoderCue(listening, wrong, evidence, audio)} />
      </EvidenceScope>
    );
    fireEvent.click(screen.getByRole("button", { name: /Listening Decoder/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Replay at 0.75/ }));
    expect(screen.getByText("0:21.5 – 0:29.6")).toBeTruthy();
    const player = document.querySelector("audio")!;
    expect(document.querySelectorAll("audio")).toHaveLength(1);
    expect(player.currentTime).toBe(21.5);
    expect(player.playbackRate).toBe(0.75);
    expect(play).toHaveBeenCalledTimes(1);
    player.currentTime = 29.6;
    fireEvent.timeUpdate(player);
    expect(pause).toHaveBeenCalledTimes(1);
    expect(player.playbackRate).toBe(1);
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });
  it("does not continue from the wrong position when a seek fails", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(
      <EvidenceScope no={1} doc={evidenceDoc(listening)} media={<ResultRecording url={audio.url} no={1} />}>
        <ListeningDecoder n={7} cue={decoderCue(listening, wrong, evidence, audio)} />
      </EvidenceScope>
    );
    Object.defineProperty(document.querySelector("audio"), "currentTime", { set() { throw new Error("seek unavailable"); } });
    fireEvent.click(screen.getByRole("button", { name: /Listening Decoder/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Replay" }));
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("could not play");
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("offers text only when there is no aligned clip", () => {
    render(<EvidenceScope no={1} doc={evidenceDoc(listening)}><ListeningDecoder n={7} cue={decoderCue(listening, wrong, evidence)} /></EvidenceScope>);
    fireEvent.click(screen.getByRole("button", { name: /Listening Decoder/ }));
    expect(screen.queryByRole("button", { name: /Replay/ })).toBeNull();
    expect(screen.getByText(/No verified audio timing/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reveal the line" }));
    expect(screen.getByText(/came first/)).toBeTruthy();
  });
});

describe("Reading Proof", () => {
  it("checks the exact citation in Reading A, and distinguishes mismatches, guesses and unsupported choices", () => {
    const exercise = readingExercise(reading, new Map([[8, grade]]))!;
    const q = exercise.questions[0];
    const cited = exercise.paragraphs[1].lines.find((line) => line.text.includes("two thousand residents"))!;
    expect(proofFeedback(q, "FALSE", cited.id).status).toBe("Supported");
    expect(proofFeedback(q, "FALSE", "0:0").status).toMatch(/Unsupported/);
    expect(proofFeedback(q, "FALSE", "guess").status).toBe("Guess");
    expect(proofFeedback(q, "FALSE", "missing").status).toBe("Missing evidence");
    expect(proofFeedback(q, "TRUE", cited.id).status).toBe("Wrong answer");
    expect(proofFeedback({ ...q, anchors: [] }, "FALSE", cited.id).status).toBe("Self-check");
    expect(readingExercise(reading, new Map([[8, { ...grade, expected: "TRUE" }]]))).toBeNull();
  });
  it("does not verify a single sentence as proof of a missing fact or ambiguous quote", () => {
    const ng = readingExercise(reading, new Map([[10, { ...grade, n: 10, expected: "NOT GIVEN" }]]))!.questions[0];
    expect(ng.anchors).toEqual([]);
    expect(proofFeedback(ng, "NOT GIVEN", "missing").status).toBe("Not Given");
    expect(proofFeedback(ng, "NOT GIVEN", "0:0").status).toBe("Unsupported");
    const repeated = { ...reading, paragraphs: [...reading.paragraphs, reading.paragraphs[1]] };
    expect(readingExercise(repeated, new Map([[8, grade]]))!.questions[0].anchors).toEqual([]);
  });
  it("captures the student's selected sentence without mutating the saved grade", () => {
    const original = Object.freeze({ ...grade });
    const exercise = readingExercise(reading, new Map([[8, original]]))!;
    render(<ReadingProof exercise={exercise} />);
    fireEvent.click(screen.getByRole("button", { name: /Reading Proof/ }));
    fireEvent.click(screen.getByRole("button", { name: "FALSE" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Paragraph" }), { target: { value: "1" } });
    const lines = screen.getByRole("group", { name: "Select supporting sentence" });
    fireEvent.click(within(lines).getByRole("button", { name: /two thousand residents/i }));
    fireEvent.click(screen.getByRole("button", { name: "Check proof" }));
    expect(screen.getByRole("status").textContent).toContain("Supported");
    expect(original).toEqual(grade);
  });
});
