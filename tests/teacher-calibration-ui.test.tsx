import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CalibrationWorkspace } from "@/app/teacher/calibration/workspace";
import { samples, type CalibrationRound } from "@/lib/teacher/calibration";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const round = {
  id: "f".repeat(64), sampleId: samples[0].id, createdAt: new Date().toISOString(),
};
const rating = {
  taskAchievement: { band: 5.5, paragraph: 1 },
  coherenceCohesion: { band: 5.5, paragraph: 1 },
  lexicalResource: { band: 5.5, paragraph: 1 },
  grammarAccuracy: { band: 5.5, paragraph: 1 },
};
const renderRound = (item: CalibrationRound) =>
  render(<CalibrationWorkspace code="test-pair-code" rounds={[item]} />);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("calibration workspace", () => {
  it("never shows comparison or editable scores while the first reader waits", () => {
    renderRound({ ...round, state: "waiting" });
    expect(screen.getByText("Your assessment is locked")).toBeTruthy();
    expect(screen.queryByLabelText("Task Achievement band")).toBeNull();
    expect(screen.queryByText("Compare your evidence")).toBeNull();
  });
  it("requires a band and paragraph per criterion, sends only own scores and does not pretend on HTTP errors", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Unavailable" }) });
    vi.stubGlobal("fetch", fetcher);
    renderRound({ ...round, state: "invited" });
    const save = screen.getByRole("button", { name: "Lock my assessment" });
    fireEvent.click(save);
    expect(fetcher).not.toHaveBeenCalled();
    expect(screen.queryByText("Compare your evidence")).toBeNull();
    for (const field of screen.getAllByLabelText(/ band$/)) fireEvent.change(field, { target: { value: "5.5" } });
    for (const field of screen.getAllByLabelText(/ paragraph$/)) fireEvent.change(field, { target: { value: "1" } });
    fireEvent.click(save);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({
      action: "finish", sampleId: round.sampleId, id: round.id, rating,
    });
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.queryByText("Compare your evidence")).toBeNull();
    fetcher.mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });
    fireEvent.click(save);
    expect(await screen.findByText(/Both ratings are locked/)).toBeTruthy();
    expect(refresh).toHaveBeenCalledOnce();
  });
  it("uses the selected synthetic sample and the other teacher's code to start a round", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal("fetch", fetcher);
    render(<CalibrationWorkspace code="my-code" rounds={[]} />);
    fireEvent.change(screen.getByLabelText("Choose sample"), { target: { value: samples[1].id } });
    fireEvent.change(screen.getByLabelText("Colleague’s pairing code"), { target: { value: "peer-code" } });
    for (const field of screen.getAllByLabelText(/ band$/)) fireEvent.change(field, { target: { value: "5.5" } });
    for (const field of screen.getAllByLabelText(/ paragraph$/)) fireEvent.change(field, { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Lock my assessment" }));
    expect(await screen.findByText(/Your rating is locked/)).toBeTruthy();
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({
      action: "start", sampleId: samples[1].id, code: "peer-code", rating,
    });
  });
  it("shows the largest criterion disagreement and paragraph references after both submit", () => {
    const peer = { ...rating, grammarAccuracy: { band: 7, paragraph: 3 } };
    renderRound({ ...round, state: "completed", mine: rating, peer });
    expect(screen.getByText("Compare your evidence")).toBeTruthy();
    expect(screen.getByText(/Start with Grammatical Range/)).toBeTruthy();
    expect(screen.getByText("Discuss · Gap 1.5")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Lock my assessment" })).toBeNull();
  });
});
