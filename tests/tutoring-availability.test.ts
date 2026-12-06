// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ findFirst: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { tutorSlot: { findFirst: mocks.findFirst } } }));
import { tutoringAvailableFor } from "@/lib/tutoring-availability";

describe("1-on-1 tutoring availability", () => {
  beforeEach(() => vi.resetAllMocks());

  it("is available with an open second-teacher slot or the student's own booking", async () => {
    mocks.findFirst.mockResolvedValue({ id: "slot-1" });
    expect(await tutoringAvailableFor("student-1")).toBe(true);
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: { OR: [{ studentId: "student-1" }, { studentId: null, teacher: { isSecondTeacher: true } }] },
      select: { id: true },
    });
  });

  it("is hidden when nothing can be booked", async () => {
    mocks.findFirst.mockResolvedValue(null);
    expect(await tutoringAvailableFor("student-1")).toBe(false);
  });

  it("fails closed when the database is unavailable", async () => {
    mocks.findFirst.mockRejectedValue(new Error("down"));
    expect(await tutoringAvailableFor("student-1")).toBe(false);
  });
});
