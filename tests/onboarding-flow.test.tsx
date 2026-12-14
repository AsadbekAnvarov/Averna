import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { OnboardingTour } from "@/components/onboarding-tour";
import { examDateKey, storeExamDate, useExamDate } from "@/components/forecast/use-exam-date";

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), owner: "student-a" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ data: { user: { id: mocks.owner } } }) }));

const send = vi.fn();
beforeEach(() => {
  mocks.refresh.mockClear();
  mocks.owner = "student-a";
  localStorage.clear();
  send.mockReset();
  vi.stubGlobal("fetch", send);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fill() {
  fireEvent.change(screen.getByLabelText("Main goal"), { target: { value: "Study Abroad" } });
  fireEvent.change(screen.getByLabelText("Target IELTS band"), { target: { value: "7.5" } });
  fireEvent.change(screen.getByLabelText("Exam date (optional)"), { target: { value: "2027-03-21" } });
}

describe("First visit", () => {
  it("presents a single form, retries a failed save without losing answers, then refreshes once", async () => {
    send.mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    render(<OnboardingWizard userId="student-a" hasGoal={false} />);
    expect(send).not.toHaveBeenCalled();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Save goal" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't save/);
    expect(localStorage.getItem("averna_setup_done_v2:student-a")).toBeNull();
    expect(localStorage.getItem(examDateKey("student-a"))).toBeNull();
    expect(mocks.refresh).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(JSON.parse(send.mock.calls[1][1].body)).toEqual({ forUserId: "student-a", personalGoal: "Study Abroad", targetBand: "7.5" });
    expect(localStorage.getItem(examDateKey("student-a"))).toBe("2027-03-21");
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("leaves a network error retryable and does not mark a skipped failure complete", async () => {
    send.mockRejectedValueOnce(new Error("Offline"));
    render(<OnboardingWizard userId="student-a" hasGoal={false} />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Save goal" }));
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(localStorage.getItem("averna_setup_done_v2:student-a")).toBeNull();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("offers the tour without automatically opening it for an existing student", () => {
    render(<><OnboardingWizard userId="student-a" hasGoal /><OnboardingTour /></>);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Take a tour" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close tour" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("allows exploration without closing setup or losing choices", () => {
    render(<OnboardingWizard userId="student-a" hasGoal={false} />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Take a tour" }));
    fireEvent.click(screen.getByRole("button", { name: "Close tour" }));
    expect((screen.getByLabelText("Main goal") as HTMLSelectElement).value).toBe("Study Abroad");
    expect(send).not.toHaveBeenCalled();
  });
});

function DateProbe() {
  const [date] = useExamDate();
  return <span>{date ?? "empty"}</span>;
}

it("does not import unowned legacy dates or show one student's date to another", () => {
  localStorage.setItem("averna_exam_date", "2027-02-03");
  const view = render(<DateProbe />);
  expect(screen.getByText("empty")).toBeTruthy();
  act(() => { storeExamDate("student-a", "2027-03-21"); });
  expect(screen.getByText("2027-03-21")).toBeTruthy();
  mocks.owner = "student-b";
  view.rerender(<DateProbe />);
  expect(screen.getByText("empty")).toBeTruthy();
  act(() => { storeExamDate("student-a", "2027-04-18"); });
  expect(screen.getByText("empty")).toBeTruthy();
});
