import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CoverDesk } from "@/app/teacher/cover/cover-desk";

const props = {
  groups: [{ id: "g", name: "B2" }], groupId: "g",
  lessons: [{ id: "l", label: "A grammar lesson" }],
  homework: [{ id: "hw", label: "Reading practice" }],
};
const packet = {
  group: "B2", topic: "Articles", lessonDate: "2026-12-01T03:00:00Z",
  assignment: null, resume: "Exercise 4",
};

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("Lesson cover desk", () => {
  it("defaults to no homework and requires explicit confirmation after preview without automatically sending", async () => {
    const expiresAt = Date.now() + 3_600_000;
    const request = vi.fn()
      .mockResolvedValueOnce(Response.json({
        kind: "preview", recipient: "Ms A", packet, confirmation: "ticket", confirmBy: Date.now() + 60_000, expiresAt,
      }))
      .mockResolvedValueOnce(Response.json({ kind: "pass", recipient: "Ms A", code: "private-pass", expiresAt }));
    vi.stubGlobal("fetch", request);
    render(<CoverDesk {...props} />);
    fireEvent.change(screen.getByLabelText(/Lesson covered/), { target: { value: "l" } });
    fireEvent.change(screen.getByLabelText(/Where did you stop/), { target: { value: packet.resume } });
    fireEvent.change(screen.getByLabelText(/Substitute’s pairing code/), { target: { value: "private-pair" } });
    fireEvent.click(screen.getByRole("button", { name: "Preview handoff" }));
    const confirm = await screen.findByRole("button", { name: "Create private pass" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    expect(screen.getByText("No assignment included")).toBeTruthy();
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][0]).toBe("/api/teacher/cover");
    expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({
      action: "preview", pairing: "private-pair", groupId: "g", lessonId: "l", hours: 4, homeworkId: null,
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(confirm);
    expect(await screen.findByDisplayValue("private-pass")).toBeTruthy();
    expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({ action: "issue", confirmation: "ticket", checked: true });
    expect(request).toHaveBeenCalledTimes(2);
  });
  it("lets a teacher without a group open only the returned packet, then removes it at expiry", async () => {
    vi.useFakeTimers();
    const request = vi.fn().mockResolvedValue(Response.json({ kind: "opened", packet, expiresAt: Date.now() + 1000 }));
    vi.stubGlobal("fetch", request);
    render(<CoverDesk groups={[]} groupId="" lessons={[]} homework={[]} />);
    fireEvent.change(screen.getByLabelText(/Already have a lesson pass/), { target: { value: "secret" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Open lesson" })); });
    expect(screen.getByText("Exercise 4")).toBeTruthy();
    expect(request.mock.calls[0][1]).toMatchObject({ method: "POST", cache: "no-store" });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByText("Exercise 4")).toBeNull();
    expect(screen.getByRole("alert").textContent).toMatch(/window has ended/);
  });
});
