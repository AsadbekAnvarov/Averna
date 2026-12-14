import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

const m = vi.hoisted(() => ({ rows: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { generatedTest: { findMany: m.rows } } }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn(async () => ({ user: { id: "mock-student" } })) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), redirect: vi.fn() }));
vi.mock("@/lib/homework/exam-homework", () => ({ examHomeworkFor: vi.fn() }));
vi.mock("@/components/exam/exam-shell", () => ({
  ExamShell: ({ left, children }: { left: ReactNode; children: ReactNode }) => <main>{left}{children}</main>,
}));
vi.mock("@/components/l1/l1-hint", () => ({ L1Hint: () => null }));

import Page from "@/app/learning/writing/[taskType]/page";
import { chartFile } from "@/lib/writing-images/registry";
import registry from "@/lib/writing-images/registry.json";

const asset = registry.charts[3];
const file = chartFile(asset);
const id = "cdi-writing-04-task1";
const data = { id, title: "Averna CDI Writing 4 · Task 1", prompt: "Summarise the information shown in the original chart.",
  type: "Imported CDI", imageUrl: "https://old.public.blob.vercel-storage.com/" + file,
  imported: { provider: "user-supplied-cdi", file: "Writing-Task-04.html", sha256: asset.sourceSha256, importVersion: 1 },
};
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  m.rows.mockResolvedValue([{ id, data }]);
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.setAttribute("open", ""); } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute("open"); } },
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

describe("Writing → Task 1 → Start", () => {
  it("retains the actual visual after renumbering; zoom and retry preserve the learner's essay", async () => {
    const page = await Page({ params: Promise.resolve({ taskType: "task1" }), searchParams: Promise.resolve({ p: id }) });
    render(page);
    const src = "/api/writing/charts/" + file;
    expect(screen.getByAltText("Original Task 1 diagram").getAttribute("src")).toBe(src);
    const essay = screen.getByLabelText("Your essay") as HTMLTextAreaElement;
    fireEvent.change(essay, { target: { value: "My first paragraph" } });
    fireEvent.click(screen.getByRole("button", { name: /Enlarge original task 1/i }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("img")?.getAttribute("src")).toBe(src);
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(dialog.querySelector("img")?.style.width).toBe("150%");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.error(screen.getByAltText("Original Task 1 diagram"));
    fireEvent.click(screen.getByRole("button", { name: "Retry diagram" }));
    expect(screen.getByAltText("Original Task 1 diagram").getAttribute("src")).toBe(src + "?retry=1");
    expect(essay.value).toBe("My first paragraph");
    expect(data.imageUrl).toContain("old.public.blob");
    expect(fetch).not.toHaveBeenCalled();
  });
});
