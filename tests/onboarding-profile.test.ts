// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ find: vi.fn(), update: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAuth: async () => ({ id: "viewer" }) }));
vi.mock("@/lib/db", () => ({ db: { student: { findUnique: mocks.find, update: mocks.update } } }));
vi.mock("@/lib/db-helpers", () => ({ getGlobalRank: vi.fn(), getGroupRank: vi.fn() }));
import { PUT } from "@/app/api/profile/route";

function save(body: unknown) {
  return PUT(new Request("https://example.test/api/profile", {
    method: "PUT",
    body: JSON.stringify(body),
  }) as Parameters<typeof PUT>[0]);
}

describe("student profile updates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.find.mockResolvedValue({ id: "learner", phone: "555", bio: "Keeps notes", nativeLanguage: "uz" });
    mocks.update.mockResolvedValue({ id: "learner" });
  });

  it("preserves fields that onboarding does not send and ignores privileged fields", async () => {
    const result = await save({ forUserId: "viewer", personalGoal: "Study Abroad", targetBand: "7.5", level: "C2", totalPoints: 5000 });
    expect(result.status).toBe(200);
    expect(mocks.find).toHaveBeenCalledWith({ where: { userId: "viewer" } });
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "learner" },
      data: { personalGoal: "Study Abroad", targetBand: "7.5" },
      select: { id: true },
    });
  });

  it("allows explicit clearing, with name and student updated in one operation", async () => {
    expect((await save({ name: "  Ali  ", phone: "", bio: null, nativeLanguage: " uz " })).status).toBe(200);
    expect(mocks.update.mock.calls[0][0].data).toEqual({ phone: null, bio: null, nativeLanguage: "uz", user: { update: { name: "Ali" } } });
  });

  it("rejects malformed edits rather than clearing data", async () => {
    for (const input of [null, [], { name: "Ali", phone: false }, { targetBand: 7 }, { level: "C2" }]) {
      expect((await save(input)).status).toBe(400);
    }
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects stale onboarding after another account signs in", async () => {
    expect((await save({ forUserId: "previous", targetBand: "7.0" })).status).toBe(409);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("does not write when the account has no student record", async () => {
    mocks.find.mockResolvedValueOnce(null);
    expect((await save({ targetBand: "7.0" })).status).toBe(404);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
