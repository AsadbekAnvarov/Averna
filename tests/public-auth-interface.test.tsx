import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthLanguage } from "@/app/auth/auth-language";
import AuthLayout from "@/app/auth/layout";
import publicTheme from "@/components/landing/public-theme.module.css";

afterEach(cleanup);

describe("public account controls", () => {
  it("keeps recovery and sign-in descendants inside the same public theme", () => {
    const { container } = render(<AuthLayout><main>Account</main></AuthLayout>);
    expect(container.firstElementChild?.classList.contains(publicTheme.page)).toBe(true);
    expect(screen.getByRole("main").textContent).toBe("Account");
  });

  it("uses native-language labels and full touch targets without marking other languages selected", () => {
    const choose = vi.fn();
    const view = render(<AuthLanguage current="ru" onChange={choose} />);
    const current = screen.getByRole("button", { name: "Русский", pressed: true });
    const english = screen.getByRole("button", { name: "English", pressed: false });
    expect(current.getAttribute("lang")).toBe("ru");
    expect(english.getAttribute("type")).toBe("button");
    for (const control of screen.getAllByRole("button")) {
      expect(control.classList.contains("min-h-11")).toBe(true);
      expect(control.classList.contains("min-w-11")).toBe(true);
    }
    expect(current.classList.contains(publicTheme.languageActive)).toBe(true);
    expect(english.classList.contains(publicTheme.languageActive)).toBe(false);
    fireEvent.click(english);
    expect(choose).toHaveBeenCalledExactlyOnceWith("en");
    view.rerender(<AuthLanguage current="en" onChange={choose} />);
    expect(screen.getByRole("button", { name: "English", pressed: true })).toBe(english);
  });
});
