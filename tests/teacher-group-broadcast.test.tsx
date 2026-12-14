import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GroupBroadcast } from "@/components/teacher/group-broadcast";

const groups = [{ id: "a", name: "First A", count: 3 }, { id: "b", name: "Next B", count: 2 }];
const named = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("teacher broadcast confirmation", () => {
  it("doesn't pick a group, and previews the exact intended audience and text first", async () => {
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ sent: 2 }) });
    vi.stubGlobal("fetch", request);
    render(<GroupBroadcast groups={groups} />);
    expect(screen.getByLabelText("Group")).toHaveProperty("value", "");
    expect(named("Review message").disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Date reminder" } });
    expect(named("Review message").disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Group"), { target: { value: "b" } });
    fireEvent.click(named("Review message"));
    expect(screen.getByText("To Next B (2 students)")).toBeTruthy();
    expect(screen.getByText("Date reminder")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Check before sending" })).toBe(document.activeElement);
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(named("Send to this group"));
    expect(request).toHaveBeenCalledExactlyOnceWith("/api/teacher/broadcast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId: "b", message: "Date reminder" }),
    });
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Sent to 2 students."));
    expect(screen.getByLabelText("Group")).toHaveProperty("value", "");
  });

  it("can edit a preview and leave without submitting; a failed send retains the message", async () => {
    const request = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Fixture failure" }) });
    vi.stubGlobal("fetch", request);
    render(<GroupBroadcast groups={groups} />);
    fireEvent.change(screen.getByLabelText("Group"), { target: { value: "a" } });
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Draft, not sent" } });
    fireEvent.click(named("Review message"));
    fireEvent.click(named("Edit message"));
    expect(screen.getByLabelText("Message")).toHaveProperty("value", "Draft, not sent");
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(named("Review message"));
    fireEvent.click(named("Send to this group"));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("could not be sent"));
    expect(screen.getByText("Draft, not sent")).toBeTruthy();
  });
});
