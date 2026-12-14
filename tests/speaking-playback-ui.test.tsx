import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RecordingPlayer } from "@/app/learning/speaking-test/result/[testId]/recording-player";
import { VoiceTake } from "@/components/speaking/voice-take";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const props = {
  src: "/fixture-never-fetched", label: "Original answer", transcript: "A B", practice: true, recordingIndex: 2,
  tokens: [{ text: "A", gap: " ", startMs: 1000, endMs: 1200 }, { text: "B", gap: "", startMs: 2600, endMs: 3100 }],
};

describe("Speaking controls (no actual media)", () => {
  it("seeks only timed words and stops a timestamped practice clip", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    const { rerender } = render(<RecordingPlayer {...props} />);
    const audio = screen.getByLabelText("Original answer") as HTMLAudioElement;
    Object.defineProperty(audio, "duration", { value: 35 });
    expect(audio.preload).toBe("none");
    expect(play).not.toHaveBeenCalled();
    const first = screen.getByRole("button", { name: "A at 0:01" });
    const second = screen.getByRole("button", { name: "B at 0:02" });
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement).toBe(second);
    fireEvent.click(second);
    expect(audio.currentTime).toBe(2.6);
    fireEvent.timeUpdate(audio);
    expect(second.getAttribute("aria-current")).toBe("true");
    fireEvent(audio, new CustomEvent("averna:answer-time", { detail: 8 }));
    expect(audio.currentTime).toBe(8);
    audio.currentTime = 18;
    fireEvent.timeUpdate(audio);
    expect(pause).toHaveBeenCalled();
    rerender(<RecordingPlayer {...props} tokens={[]} practice={false} />);
    expect(screen.queryByText("Compare a 10-second take")).toBeNull();
    expect(screen.queryByRole("button", { name: "A at 0:01" })).toBeNull();
    expect(screen.getByText("A B")).toBeTruthy();
  });

  it("opens a mock microphone only after a click, stops locally at 10s, and releases the URL", async () => {
    vi.useFakeTimers();
    const stopTrack = vi.fn();
    const requestMic = vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] }));
    const send = vi.fn();
    const revoke = vi.fn();
    vi.stubGlobal("fetch", send);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: requestMic } });
    vi.stubGlobal("URL", { createObjectURL: () => "blob:local", revokeObjectURL: revoke });
    vi.stubGlobal("MediaRecorder", class {
      state = "inactive";
      mimeType = "audio/webm";
      ondataavailable?: (e: { data: Blob }) => void;
      onstop?: () => void;
      start() { this.state = "recording"; }
      stop() {
        this.state = "inactive";
        this.ondataavailable?.({ data: new Blob(["dummy"]) });
        this.onstop?.();
      }
    });
    render(<VoiceTake label="Record" seconds={10} />);
    expect(requestMic).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getByText("Record")); });
    expect(requestMic).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(9999); });
    expect(stopTrack).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Your new take").getAttribute("src")).toBe("blob:local");
    fireEvent.click(screen.getByText("Discard"));
    expect(revoke).toHaveBeenCalledWith("blob:local");
    expect(send).not.toHaveBeenCalled();
  });
});
