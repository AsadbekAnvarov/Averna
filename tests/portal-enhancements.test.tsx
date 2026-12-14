import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PortalEnhancements } from "@/components/layout/portal-enhancements";

const state = vi.hoisted(() => ({
  path: "/",
  status: "authenticated",
  data: { user: { id: "demo" } } as { user: { id: string } } | null,
}));

vi.mock("next/navigation", () => ({ usePathname: () => state.path }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: state.status, data: state.data }) }));
vi.mock("@/components/command-palette", () => ({
  CommandPalette: () => <div>Command search fixture</div>,
}));
vi.mock("@/components/live-notifications", () => ({
  LiveNotifications: () => <div>Live notifications fixture</div>,
}));

afterEach(cleanup);

describe("portal-only enhancements", () => {
  it("does not mount private tools on public pages or sign-in even with a remembered session", () => {
    state.status = "authenticated";
    state.data = { user: { id: "demo" } };
    state.path = "/";
    const view = render(<PortalEnhancements />);
    expect(view.container.textContent).toBe("");
    for (const path of ["/about", "/auth/signin", "/unknown-page"]) {
      state.path = path;
      view.rerender(<PortalEnhancements />);
      expect(view.container.textContent).toBe("");
    }
  });

  it("mounts tools only for an authenticated portal and removes them on sign-out", async () => {
    state.path = "/settings";
    state.status = "authenticated";
    state.data = { user: { id: "demo" } };
    const view = render(<PortalEnhancements />);
    expect(await screen.findByText("Command search fixture")).toBeTruthy();
    expect(await screen.findByText("Live notifications fixture")).toBeTruthy();

    state.status = "unauthenticated";
    state.data = null;
    view.rerender(<PortalEnhancements />);
    expect(view.container.textContent).toBe("");
  });
});
