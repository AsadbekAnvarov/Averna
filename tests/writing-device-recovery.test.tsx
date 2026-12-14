import type { ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WritingEditor from "@/components/learning/writing-editor";
import { WritingExamClient } from "@/components/exam/writing-exam-client";
import { deviceWriter, writingDeviceKey, writingPaperKey } from "@/components/learning/writing-device";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/motion/aurora", () => ({ Aurora: () => null }));
vi.mock("@/components/l1/l1-hint", () => ({ L1Hint: () => null }));
vi.mock("@/components/exam/exam-shell", () => ({
  ExamShell: ({ children, footerExtra, submitting, onSubmit }: {
    children: ReactNode; footerExtra: ReactNode; submitting: boolean; onSubmit: () => Promise<void>;
  }) => <>{children}{footerExtra}<button disabled={submitting} onClick={onSubmit}>Submit test</button></>,
}));

const prompt = { id: "same-id", type: "Essay", title: "Practice", prompt: "A sample question", sampleAnswer: "", usefulPhrases: [], strategyEn: "", strategyUz: "" };
const config = { title: "Task 2", type: "task2", timeLimit: 40, wordCount: 2 };
const alice = { userId: "learner-1", prompt, config };
const aliceKey = writingDeviceKey(alice.userId, config.type, prompt.id);
const essay = () => screen.getByRole("textbox", { name: "Your essay" }) as HTMLTextAreaElement;
const type = (value: string) => fireEvent.change(essay(), { target: { value } });
const send = () => fireEvent.click(screen.getByRole("button", { name: "Submit test" }));
const connection = (name: "online" | "offline") => { act(() => { window.dispatchEvent(new Event(name)); }); };
const paper = { ownerId: alice.userId, attemptId: "server-attempt", task1: prompt, task2: { ...prompt, id: "second-id" } };
const paperScope = writingPaperKey(paper.ownerId, paper.task1.id, paper.task2.id, paper.attemptId);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  push.mockClear();
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Writing device recovery", () => {
  it("flushes the last keystroke on hide and isolates different accounts, tasks and homework", () => {
    const view = render(<WritingEditor {...alice} />);
    type("last words");
    fireEvent(window, new Event("pagehide"));
    expect(JSON.parse(localStorage.getItem(aliceKey)!).essay).toBe("last words");
    expect(screen.getByRole("status").textContent).toContain("Saved on this device");
    view.rerender(<WritingEditor {...alice} userId="learner-2" />);
    expect(essay().value).toBe("");
    view.rerender(<WritingEditor {...alice} config={{ ...config, type: "task1" }} />);
    expect(essay().value).toBe("");
    view.rerender(<WritingEditor {...alice} cloudDraftsEnabled homework={{ id: "hw", title: "HW", due: "2026-12-14" }} />);
    expect(essay().value).toBe("");
    view.rerender(<WritingEditor {...alice} />);
    expect(essay().value).toBe("last words");
    expect(screen.getByText(/Restored from this device/)).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("only reports saved after the local debounce succeeds", () => {
    vi.useFakeTimers();
    render(<WritingEditor {...alice} />);
    type("working now");
    expect(screen.getByRole("status").textContent).toContain("Saving");
    act(() => { vi.advanceTimersByTime(401); });
    expect(screen.getByRole("status").textContent).toContain("Saved on this device");
    expect(JSON.parse(localStorage.getItem(aliceKey)!).essay).toBe("working now");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("preserves the old single-task practice draft until its upgrade is written", () => {
    const prior = "averna_writing_draft_v1:learner-1:same-id:practice";
    const value = { essay: "Earlier answer", timeLeft: 1800, attemptId: "earlier-attempt" };
    localStorage.setItem(prior, JSON.stringify(value));
    render(<WritingEditor {...alice} />);
    expect(essay().value).toBe(value.essay);
    expect(JSON.parse(localStorage.getItem(aliceKey)!)).toEqual(value);
    expect(localStorage.getItem(prior)).toBeNull();
  });

  it("keeps corrupt data for recovery, blocks stale cleanup and detects a newer tab", () => {
    localStorage.setItem(aliceKey, "broken JSON");
    const writer = deviceWriter(aliceKey, null, 2400);
    expect(writer.restore().status).toBe("unreadable");
    const copy = { essay: "mine", timeLeft: 42, attemptId: "test-attempt" };
    expect(writer.save(copy)).toBe("unavailable");
    expect(localStorage.getItem(aliceKey)).toBe("broken JSON");
    localStorage.removeItem(aliceKey);
    writer.restore();
    expect(writer.save(copy)).toBe("saved");
    const newer = JSON.stringify({ ...copy, essay: "other tab" });
    localStorage.setItem(aliceKey, newer);
    expect(writer.save(copy)).toBe("conflict");
    writer.clear();
    expect(localStorage.getItem(aliceKey)).toBe(newer);
  });

  it("does not claim saved on a storage quota failure; the text remains editable", () => {
    render(<WritingEditor {...alice} />);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
    type("still here");
    fireEvent.blur(essay());
    expect(screen.getByRole("status").textContent).toContain("Not saved");
    expect(essay().value).toBe("still here");
  });

  it("does not post on reconnect, and clears only after a real acknowledgement", async () => {
    const post = vi.fn().mockResolvedValueOnce(new Response("{}"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ testId: "valid-result" })));
    vi.stubGlobal("fetch", post);
    render(<WritingEditor {...alice} />);
    type("the answer");
    connection("offline");
    send();
    expect(await screen.findByText(/Offline · Saved/)).toBeTruthy();
    connection("online");
    expect(screen.getByText(/Back online/)).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Not submitted. Press Submit to send your answer now.");
    expect(post).not.toHaveBeenCalled();
    send();
    await screen.findByText(/Submission not confirmed/);
    expect(push).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem(aliceKey)!).essay).toBe("the answer");
    send();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/learning/writing/result/valid-result"));
    expect(JSON.parse(post.mock.calls[0][1].body).submissionId).toBe(JSON.parse(post.mock.calls[1][1].body).submissionId);
    expect(screen.getByText(/Submitted · View result/)).toBeTruthy();
    expect(localStorage.getItem(aliceKey)).toBeNull();
    fireEvent(window, new Event("pagehide"));
    expect(localStorage.getItem(aliceKey)).toBeNull();
  });

  it("changes the submission key if a lost response is followed by an edit", async () => {
    const post = vi.fn().mockRejectedValue(new Error("lost response"));
    vi.stubGlobal("fetch", post);
    render(<WritingEditor {...alice} />);
    type("first version");
    send();
    await screen.findByText(/Submission not confirmed/);
    type("second version");
    send();
    await screen.findByText(/Submission not confirmed/);
    expect(JSON.parse(post.mock.calls[0][1].body).submissionId).not.toBe(JSON.parse(post.mock.calls[1][1].body).submissionId);
  });

  it("refuses to label an unacknowledged account write as saved", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ draft: null }))));
    render(<WritingEditor {...alice} cloudDraftsEnabled />);
    await screen.findByText(/No saved account text/);
    type("my local answer");
    fireEvent.click(screen.getByRole("button", { name: "Save to account" }));
    expect(await screen.findByText(/Account save not confirmed/)).toBeTruthy();
    expect(essay().value).toBe("my local answer");
    expect(screen.queryByText(/Account copy saved/)).toBeNull();
  });
});

describe("Full timed Writing", () => {
  it("scopes the result, clock and both essays, including a shared URL on another account", async () => {
    const view = render(<WritingExamClient {...paper} />);
    fireEvent.click(screen.getByRole("button", { name: "Start the test" }));
    const task1 = screen.getByRole("textbox", { name: "Task 1 · Your answer" });
    fireEvent.change(task1, { target: { value: "private example" } });
    fireEvent.keyDown(window, { ctrlKey: true, key: "s" });
    expect(screen.getByText("Saved on this device")).toBeTruthy();
    expect(localStorage.getItem("averna-exam-deadline:" + paperScope)).toBeTruthy();
    expect(localStorage.getItem("averna-exam:writing:" + paperScope)).toContain("private example");
    view.unmount();
    const other = render(<WritingExamClient {...paper} ownerId="other-user" />);
    fireEvent.click(screen.getByRole("button", { name: "Start the test" }));
    expect((screen.getByRole("textbox", { name: "Task 1 · Your answer" }) as HTMLTextAreaElement).value).toBe("");
    other.unmount();
    render(<WritingExamClient {...paper} />);
    expect((screen.getByRole("textbox", { name: "Task 1 · Your answer" }) as HTMLTextAreaElement).value).toBe("private example");
    expect(screen.getByText("Restored from this device")).toBeTruthy();
  });

  it("retries an expired full test on reconnect, retaining its text until both grades arrive", async () => {
    const online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
    const post = vi.fn(async (_url: string, _req: RequestInit) => new Response(JSON.stringify({
      task1: { testId: "first-id", band: 6, words: 30 },
      task2: { testId: "second-id", band: 6, words: 30 },
    })));
    vi.stubGlobal("fetch", post);
    const essays = { task1: "first essay ".repeat(15), task2: "second essay ".repeat(15) };
    const key = "averna-exam:writing:" + paperScope;
    const deadline = "averna-exam-deadline:" + paperScope;
    localStorage.setItem(key, JSON.stringify({ essays, active: 1 }));
    localStorage.setItem(deadline, String(Date.now() - 1000));
    sessionStorage.setItem("averna-exam:writing-started:" + paperScope, "1");
    const view = render(<WritingExamClient {...paper} />);
    await screen.findByText(/Submission not confirmed/);
    expect(post).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem(key)!).essays).toEqual(essays);
    online.mockReturnValue(true);
    connection("online");
    await screen.findByText("Writing test result");
    expect(post).toHaveBeenCalledTimes(1);
    expect(JSON.parse(post.mock.calls[0][1].body as string)).toMatchObject({ essays, submissionId: paper.attemptId });
    expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem(deadline)).toBeNull();
    expect(sessionStorage.getItem("averna-exam:writing-result:" + paperScope)).toContain("second-id");
    view.unmount();
    render(<WritingExamClient {...paper} ownerId="other-user" />);
    expect(screen.queryByText("Writing test result")).toBeNull();
  });

  it("uses the original server id, not a local key, and keeps text on an unreadable response", async () => {
    const post = vi.fn(async (_url: string, _req: RequestInit) => new Response("{}"));
    vi.stubGlobal("fetch", post);
    render(<WritingExamClient {...paper} />);
    fireEvent.click(screen.getByRole("button", { name: "Start the test" }));
    const sample = "an example ".repeat(15);
    fireEvent.change(screen.getByRole("textbox", { name: "Task 1 · Your answer" }), { target: { value: sample } });
    send();
    await screen.findByText(/Submission not confirmed/);
    expect(JSON.parse(post.mock.calls[0][1].body as string).submissionId).toBe(paper.attemptId);
    expect(localStorage.getItem("averna-exam:writing:" + paperScope)).toContain(sample);
  });
});
