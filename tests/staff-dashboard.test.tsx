import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { PanelTabs } from "@/components/panel-tabs";
import { StudentRoster } from "@/components/admin/student-roster";
import { ADMIN_DASHBOARD_TABS } from "@/components/admin/dashboard-navigation";
import { readRoster } from "@/app/admin/dashboard/roster";

const db = vi.hoisted(() => ({ count: vi.fn(), findMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { student: db } }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));
vi.mock("next/link", () => ({
  default: ({ href, children, prefetch: _prefetch, ...props }: { href: string; children: ReactNode; prefetch?: boolean }) =>
    <a href={href} {...props}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
  vi.clearAllMocks();
});

describe("staff dashboard navigation", () => {
  it("opens the requested intake panel on arrival and on a same-page link", () => {
    history.replaceState(null, "", "/admin/dashboard?tab=people#leads");
    render(<>
      <a href="?tab=people#leads" onClick={(event) => event.preventDefault()}>View trial requests</a>
      <PanelTabs tabs={ADMIN_DASHBOARD_TABS} serverTab="people" storageKey="staff-test"
        content={{ people: <details id="leads"><summary>Trial requests</summary><p>New request</p></details> }} />
    </>);
    const panel = document.getElementById("leads") as HTMLDetailsElement;
    expect(panel.open).toBe(true);
    expect(screen.getByRole("link", { name: "Oʻquvchilar va qabul" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Tahlil va vositalar" }).getAttribute("href")).toBe("?tab=insights");
    panel.open = false;
    fireEvent.click(screen.getByText("View trial requests"));
    expect(panel.open).toBe(true);
  });

  it("does not expand leads when enrolling a student", () => {
    history.replaceState(null, "", "/admin/dashboard?tab=people#enroll");
    render(<PanelTabs tabs={ADMIN_DASHBOARD_TABS} serverTab="people" storageKey="staff-test"
      content={{ people: <><details id="leads"><summary>Trial requests</summary></details><div id="enroll" /></> }} />);
    expect(document.getElementById("leads")?.hasAttribute("open")).toBe(false);
  });
});

describe("bounded admin roster", () => {
  it("filters before paging, retains pending scope and retrieves only displayed fields", async () => {
    db.count.mockResolvedValue(41);
    db.findMany.mockResolvedValue([]);
    const page = await readRoster({ pendingOnly: true, q: "@user_1", sort: "status", page: 2 });
    expect(page).toEqual({ total: 41, page: 2, pageSize: 20, students: [] });
    const args = db.findMany.mock.calls[0][0];
    expect(args).toMatchObject({ where: { groupId: null }, take: 20, skip: 20 });
    expect(args.where.user.OR[2].username.contains).toBe("user\\_1");
    expect(db.count).toHaveBeenCalledWith({ where: args.where });
    expect(args.select.user.select).toEqual({ name: true, email: true, username: true });
    expect(args.orderBy[0]).toEqual({ blacklisted: "asc" });
    expect(args.orderBy.at(-1)).toEqual({ id: "asc" });
  });

  it("rejects invalid requests before DB access", async () => {
    await expect(readRoster({ pendingOnly: false, q: "", sort: "name", page: 0 })).rejects.toThrow();
    expect(db.findMany).not.toHaveBeenCalled();
  });

  it("resets to the first page when the administrator searches", async () => {
    const row = { id: "test", name: "Example", email: "test@example.invalid", username: null, groupId: null, level: null, blacklisted: false };
    const initial = { students: [row], page: 1, pageSize: 20, total: 21 };
    const load = vi.fn().mockResolvedValueOnce({ ...initial, page: 2, students: [{ ...row, name: "Last page" }] })
      .mockResolvedValueOnce({ ...initial, students: [], total: 0 });
    const action = async () => {};
    render(<StudentRoster initial={initial} pendingOnly={false} loadPage={load} levels={[]} groups={[]}
      enrollAction={action} freezeAction={action} deleteAction={action} emptyText="No pupils" />);
    expect(load).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi" }));
    await screen.findByText("Last page");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "unmatched" } });
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ pendingOnly: false, page: 1, sort: "name", q: "unmatched" }));
    expect(await screen.findByText("Hech narsa topilmadi.")).toBeTruthy();
  });
});
