import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, buttonVariants } from "@/components/ui/button";
import styles from "@/components/ui/button.module.css";

afterEach(cleanup);

describe("shared button interactions", () => {
  it("reserves the raised surface for non-icon actions and keeps one press driver", () => {
    expect(buttonVariants().split(" ")).toContain(styles.surface);
    for (const variant of ["default", "neon", "outline", "secondary", "destructive", "ghost", "link"] as const) {
      const classes = buttonVariants({ variant }).split(" ");
      expect(classes.filter((name) => name === "av-press")).toHaveLength(1);
      expect(classes.includes(styles.surface)).toBe(["default", "neon", "outline", "secondary"].includes(variant));
      expect(buttonVariants({ variant, size: "icon" }).split(" ")).not.toContain(styles.surface);
    }
  });

  it("hydrates the original single link and retains focus, the arrow and both click handlers", () => {
    const click = vi.fn();
    const link = vi.fn();
    const action = (
      <Button asChild variant="outline" onClick={click}>
        <a href="#trial" onClick={link}>Try a lesson<span data-av-arrow aria-hidden>→</span></a>
      </Button>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(action);
    document.body.appendChild(container);
    const serverLink = container.firstElementChild;
    render(action, { container, hydrate: true });
    const anchor = screen.getByRole("link", { name: "Try a lesson" });
    expect(anchor).toBe(serverLink);
    expect(anchor.classList.contains(styles.surface)).toBe(true);
    expect(anchor.classList.contains("focus-visible:ring-2")).toBe(true);
    expect(anchor.getAttribute("href")).toBe("#trial");
    expect(anchor.querySelectorAll("[data-av-arrow]")).toHaveLength(1);
    expect(container.querySelector("button")).toBeNull();
    anchor.focus();
    expect(document.activeElement).toBe(anchor);
    fireEvent.click(anchor);
    expect(click).toHaveBeenCalledTimes(1);
    expect(link).toHaveBeenCalledTimes(1);
  });

  it("keeps disabled controls inert and allows normal form submission and style overrides", () => {
    const ref = createRef<HTMLButtonElement>();
    const onSubmit = vi.fn();
    const form = (disabled: boolean) => (
      <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <Button type="submit" ref={ref} variant="neon" disabled={disabled} className="absolute rounded-xl">Save</Button>
      </form>
    );
    const { rerender } = render(form(true));
    const button = screen.getByRole("button", { name: "Save" });
    expect(ref.current).toBe(button);
    expect(button.classList.contains("absolute")).toBe(true);
    expect(button.classList.contains("relative")).toBe(false);
    expect(button.classList.contains("rounded-xl")).toBe(true);
    fireEvent.click(button);
    expect(onSubmit).not.toHaveBeenCalled();
    rerender(form(false));
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
