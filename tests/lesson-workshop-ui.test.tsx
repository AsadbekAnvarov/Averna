import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LessonWorkshop } from "@/components/lesson-workshop/workshop";
import { JoinTicket } from "@/components/lesson-workshop/join-ticket";
import { TicketDesk } from "@/components/lesson-workshop/ticket-desk";
import { HomeworkCreateForm } from "@/components/teacher/homework-create-form";
import { MANUAL, createPlan, homeworkDraft } from "@/lib/lesson-workshop/plans";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/ui/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const group = { id: "group-1", name: "Our class", students: 8, level: null };
const plan = createPlan(MANUAL[0]);
const publicTicket = { id: "ticket-1", prompt: plan.exit.prompt, options: plan.exit.options, remainingMs: 100000, answered: false };
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const api = vi.fn();
beforeEach(() => {
  api.mockReset();
  push.mockReset();
  vi.stubGlobal("fetch", api);
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Teacher review before any external action", () => {
  it("shows an honest manual fallback, validates the exit key, and makes no requests when approved", () => {
    render(<LessonWorkshop group={group} patterns={[]} enabled={false} />);
    expect(screen.getByText(/No shared signal yet/)).toBeTruthy();
    expect(screen.queryByText(/Review selected version/)).toBeNull();
    const goal = screen.getByLabelText("Learning objective") as HTMLTextAreaElement;
    fireEvent.change(goal, { target: { value: "New target" } });
    click("Stretch");
    expect(screen.getByText("New target", { selector: "p" })).toBeTruthy();
    const option = screen.getByLabelText("Option B");
    fireEvent.change(option, { target: { value: plan.exit.options[0] } });
    expect((screen.getByText("Approve lesson") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(option, { target: { value: "Replacement" } });
    click("Approve lesson");
    expect(goal.readOnly).toBe(true);
    expect(screen.getByText(/Review selected version/)).toBeTruthy();
    expect(screen.queryByText("Open for 2 minutes")).toBeNull();
    expect(api).not.toHaveBeenCalled();
    click("Edit lesson");
    expect(goal.readOnly).toBe(false);
    expect(goal.value).toBe("New target");
  });

  it("hands off exactly one neutral version to the normal homework route after confirmation only", async () => {
    const draft = homeworkDraft(MANUAL[0], plan, 2);
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    api.mockResolvedValueOnce(Response.json({ templates: [] })).mockResolvedValueOnce(Response.json({ success: true, groups: 1, homeworkId: "new" }));
    render(<HomeworkCreateForm groups={[group]} defaultGroupIds={[group.id]} defaultMode="classic" classicDraft={draft} />);
    await waitFor(() => expect(api).toHaveBeenCalledTimes(1));
    click("Set homework");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(api).toHaveBeenCalledTimes(1);
    click("Set homework");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/teacher/homework/new"));
    const [url, req] = api.mock.calls[1];
    expect(url).toBe("/api/teacher/homework/create");
    expect(JSON.parse(req.body)).toMatchObject({ ...draft, groupIds: [group.id] });
    expect(req.body).not.toMatch(/Scaffold|Standard|Stretch|correctIndex/);
  });

  it("shows live real counts without publishing until the teacher confirms", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    api.mockResolvedValueOnce(Response.json({ reports: [] }));
    render(<TicketDesk group={group} enabled question={plan.exit} />);
    await screen.findByText(/No exit tickets yet/);
    click("Open for 2 minutes");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(api).toHaveBeenCalledTimes(1);
    confirm.mockReturnValue(true);
    api.mockImplementationOnce(async (_url, request) => Response.json({ opened: JSON.parse(request.body).id }, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ reports: [{ ...plan.exit, openedAt: new Date().toISOString(), id: "opened", remainingMs: 110000, counts: [4, 0, 1] }] }));
    click("Open for 2 minutes");
    expect(await screen.findByText("1 of 5 responses correct")).toBeTruthy();
    expect(screen.getByText(/Model the reasoning/)).toBeTruthy();
    expect(JSON.parse(api.mock.calls[1][1].body)).toMatchObject({ groupId: group.id, approve: true, ...plan.exit });
  });
});

describe("Exit ticket learner", () => {
  it("requires a response, then verifies a real receipt rather than a transport success", async () => {
    api.mockResolvedValueOnce(Response.json({ ticket: publicTicket }))
      .mockResolvedValueOnce(Response.json({}, { status: 201 }))
      .mockResolvedValueOnce(Response.json({ recorded: publicTicket.id }, { status: 201 }));
    render(<JoinTicket />);
    const submit = await screen.findByRole("button", { name: "Send answer" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.click(screen.getAllByRole("radio")[2]);
    click("Send answer");
    expect(await screen.findByText(/Not confirmed/)).toBeTruthy();
    expect(screen.queryByText(/Answer recorded/)).toBeNull();
    click("Send answer");
    expect(await screen.findByText(/Answer recorded/)).toBeTruthy();
    expect(JSON.parse(api.mock.calls[1][1].body)).toEqual({ id: publicTicket.id, choice: 2 });
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("does not allow another vote if the server marks this learner as answered", async () => {
    api.mockResolvedValueOnce(Response.json({ ticket: { ...publicTicket, answered: true } }));
    render(<JoinTicket />);
    expect(await screen.findByText(/Answer recorded/)).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(api).toHaveBeenCalledTimes(1);
  });
});
