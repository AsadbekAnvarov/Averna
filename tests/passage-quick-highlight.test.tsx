import { afterEach, describe, expect, it, beforeAll, beforeEach, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PassagePane } from "@/components/exam/passage-pane";

vi.mock("@/components/l1/l1-hint", () => ({ L1Hint: () => null }));

const passage = {
  id: "p1",
  title: "Bees",
  paragraphs: [{ text: "Honey bees communicate through a dance that shows direction." }],
};

const rect = { x: 10, y: 10, top: 10, left: 10, bottom: 30, right: 110, width: 100, height: 20, toJSON: () => ({}) } as DOMRect;

beforeAll(() => {
  Range.prototype.getClientRects = function () {
    return [rect] as unknown as DOMRectList;
  };
  Range.prototype.getBoundingClientRect = () => rect;
  if (typeof window.PointerEvent === "undefined") {
    // jsdom has no PointerEvent: fireEvent would drop pointerType.
    class PointerEventPolyfill extends MouseEvent {
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? "mouse";
      }
    }
    (window as unknown as { PointerEvent: unknown }).PointerEvent = PointerEventPolyfill;
  }
});

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  window.getSelection()?.removeAllRanges();
  vi.useRealTimers();
});

function selectWords(from: number, to: number) {
  const p = document.querySelector('[data-para="0"]') as HTMLElement;
  const node = p.firstChild!.nodeType === Node.TEXT_NODE ? p.firstChild! : p.querySelector("span")!.firstChild!;
  const range = document.createRange();
  range.setStart(node, from);
  range.setEnd(node, to);
  const sel = window.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(range);
}

/** Drag-select with the mouse, then release. */
function mouseSelect(from: number, to: number, clickCount = 1) {
  const text = document.querySelector('[data-para="0"]') as HTMLElement;
  fireEvent.pointerDown(text, { pointerType: "mouse", button: 0 });
  fireEvent.mouseDown(text, { detail: clickCount });
  selectWords(from, to);
  fireEvent.pointerUp(text, { pointerType: "mouse" });
  act(() => {
    vi.runAllTimers();
  });
}

describe("Reading quick highlight", () => {
  it("highlights a mouse selection on release, with no toolbar click", () => {
    render(<PassagePane passage={passage as never} attemptId="a1" />);
    mouseSelect(0, 10); // "Honey bees"
    const mark = document.querySelector("mark[data-s]");
    expect(mark?.textContent).toBe("Honey bees");
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("shows the toolbar instead when quick highlight is switched off", () => {
    render(<PassagePane passage={passage as never} attemptId="a2" />);
    fireEvent.click(screen.getByRole("switch", { name: /quick highlight/i }));
    expect(localStorage.getItem("averna-quick-highlight")).toBe("0");
    mouseSelect(0, 10);
    expect(document.querySelector("mark[data-s]")).toBeNull();
    expect(screen.getByRole("toolbar")).toBeTruthy();
  });

  it("keeps the toolbar for a double-clicked word when the dictionary is on", () => {
    render(<PassagePane passage={passage as never} attemptId="a3" lookup />);
    mouseSelect(0, 5, 2);
    expect(document.querySelector("mark[data-s]")).toBeNull();
    expect(screen.getByRole("button", { name: /look up/i })).toBeTruthy();
  });

  it("H highlights the current selection", () => {
    render(<PassagePane passage={passage as never} attemptId="a4" />);
    fireEvent.click(screen.getByRole("switch", { name: /quick highlight/i })); // toolbar mode
    mouseSelect(11, 22); // "communicate"
    fireEvent.keyDown(document, { key: "h" });
    expect(document.querySelector("mark[data-s]")?.textContent).toBe("communicate");
  });

  it("uses the colour picked in the header", () => {
    render(<PassagePane passage={passage as never} attemptId="a5" />);
    fireEvent.click(screen.getByRole("radio", { name: /green highlight/i }));
    mouseSelect(0, 5);
    const mark = document.querySelector("mark[data-s]") as HTMLElement;
    expect(mark.style.backgroundColor).toContain("74, 222, 128");
  });
});
