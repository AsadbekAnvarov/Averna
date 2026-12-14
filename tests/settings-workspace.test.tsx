import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowserAlerts } from "@/components/settings/browser-alerts";
import { SettingsFinder } from "@/components/settings/settings-finder";
import { SettingsGroup } from "@/components/settings/settings-group";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { ThemeProvider } from "@/components/theme/theme-provider";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, "", "/settings");
  document.documentElement.lang = "en";
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.cookie = "averna_lang=; max-age=0; path=/";
  document.documentElement.className = "dark";
  history.replaceState(null, "", "/");
});

describe("Settings finder", () => {
  it("opens a collapsed group, moves focus and can revisit the same fragment", async () => {
    render(<>
      <SettingsFinder isStudent />
      <SettingsGroup id="sound" icon={null} title="Sound" summary="Sounds off" accent="">
        <p>Volume controls</p>
      </SettingsGroup>
    </>);
    const input = screen.getByRole("searchbox");
    const header = screen.getByRole("button", { name: "Sound" });
    expect(header.getAttribute("aria-expanded")).toBe("false");
    fireEvent.change(input, { target: { value: "ЗВУК" } });
    fireEvent.submit(screen.getByRole("search"));
    await waitFor(() => expect(header.getAttribute("aria-expanded")).toBe("true"));
    expect(location.hash).toBe("#sound");
    expect(document.activeElement).toBe(header);
    fireEvent.click(header);
    expect(header.getAttribute("aria-expanded")).toBe("false");
    fireEvent.change(input, { target: { value: "ovoz" } });
    fireEvent.click(screen.getByRole("button", { name: /Sound Volume/ }));
    expect(header.getAttribute("aria-expanded")).toBe("true");
    expect((input as HTMLInputElement).value).toBe("");
  });

  it("does not advertise student-only controls to staff, and Escape clears search", () => {
    const { rerender } = render(<SettingsFinder isStudent={false} />);
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "offline" } });
    expect(screen.getByRole("status").textContent).toContain("No settings");
    fireEvent.change(input, { target: { value: "hints" } });
    expect(screen.getByRole("status").textContent).toContain("No settings");
    rerender(<SettingsFinder isStudent />);
    expect(screen.getByRole("button", { name: /Native-language hints/ })).toBeTruthy();
    fireEvent.keyDown(input, { key: "Escape" });
    expect((input as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(input);
  });
});

describe("Browser alerts", () => {
  it("asks only on click and reflects later permission changes on focus", async () => {
    const requestPermission = vi.fn(async () => "granted");
    const api = { permission: "default", requestPermission };
    vi.stubGlobal("Notification", api);
    render(<BrowserAlerts />);
    expect(requestPermission).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Enable browser alerts" }));
    expect(await screen.findByText(/Alerts are on/)).toBeTruthy();
    expect(requestPermission).toHaveBeenCalledTimes(1);
    api.permission = "denied";
    act(() => { window.dispatchEvent(new Event("focus")); });
    expect(screen.getByRole("status").textContent).toContain("Blocked");
    expect(screen.queryByRole("button")).toBeNull();
    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it("offers a retry after an error, without retrying automatically", async () => {
    const requestPermission = vi.fn().mockRejectedValue(new Error("Not available"));
    vi.stubGlobal("Notification", { permission: "default", requestPermission });
    render(<BrowserAlerts />);
    const button = screen.getByRole("button", { name: "Enable browser alerts" });
    fireEvent.click(button);
    expect(await screen.findByText(/Could not request permission/)).toBeTruthy();
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(button.hasAttribute("disabled")).toBe(false);
  });

  it("does not offer a broken button in an unsupported browser", () => {
    vi.stubGlobal("Notification", undefined);
    render(<BrowserAlerts />);
    expect(screen.getByRole("status").textContent).toContain("supported");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Settings display", () => {
  it("applies the theme and saves only a public language preference", () => {
    render(<ThemeProvider><SettingsPanel /></ThemeProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    expect(localStorage.getItem("averna_theme")).toBe("light");
    expect(screen.getByRole("button", { name: "Light" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Русский" }));
    expect(document.cookie).toContain("averna_lang=ru");
    expect(document.documentElement.lang).toBe("en");
  });
});
