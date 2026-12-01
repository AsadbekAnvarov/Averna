// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AI_ACCOUNT_PAUSE_MS,
  AI_RATE_PAUSE_MS,
  aiPaused,
  aiPauseReason,
  classifyAiFailure,
  noteAiFailure,
  noteAiResponse,
  resetAiHealth,
} from "@/lib/ai-health";
import { aiMentorChat, hasOpenAI, offlineMentorReply } from "@/lib/ai";

const KEY = "sk-test-0123456789abcdefghijklmnop";

describe("AI circuit breaker", () => {
  beforeEach(() => {
    resetAiHealth();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.OPENAI_API_KEY;
  });

  it("classifies billing, auth and rate-limit answers", () => {
    expect(classifyAiFailure(429, "credit_balance_exhausted")).toBe("quota");
    expect(classifyAiFailure(429, "insufficient_quota")).toBe("quota");
    expect(classifyAiFailure(429, "rate_limit_exceeded")).toBe("rate");
    expect(classifyAiFailure(429)).toBe("rate");
    expect(classifyAiFailure(401)).toBe("auth");
    expect(classifyAiFailure(500)).toBeNull();
    expect(classifyAiFailure(400, "context_length_exceeded")).toBeNull();
  });

  it("pauses long for billing and briefly for rate limits", () => {
    const now = 1_000_000;
    noteAiFailure(429, "rate_limit_exceeded", now);
    expect(aiPaused(now + AI_RATE_PAUSE_MS - 1)).toBe(true);
    expect(aiPaused(now + AI_RATE_PAUSE_MS)).toBe(false);

    resetAiHealth();
    noteAiFailure(429, "insufficient_quota", now);
    expect(aiPauseReason(now + AI_ACCOUNT_PAUSE_MS - 1)).toBe("quota");
    expect(aiPaused(now + AI_ACCOUNT_PAUSE_MS)).toBe(false);
  });

  it("a short rate-limit pause never shortens a billing pause", () => {
    const now = 2_000_000;
    noteAiFailure(429, "insufficient_quota", now);
    noteAiFailure(429, "rate_limit_exceeded", now + 1000);
    expect(aiPaused(now + AI_RATE_PAUSE_MS + 5000)).toBe(true);
    expect(aiPauseReason(now + AI_RATE_PAUSE_MS + 5000)).toBe("quota");
  });

  it("ignores ordinary errors", () => {
    expect(noteAiFailure(500)).toBeNull();
    expect(aiPaused()).toBe(false);
  });

  it("reads the error code from a raw response without consuming its body", async () => {
    const res = new Response(JSON.stringify({ error: { code: "insufficient_quota", type: "insufficient_quota" } }), { status: 429 });
    await noteAiResponse(res);
    expect(aiPauseReason()).toBe("quota");
    expect(await res.json()).toMatchObject({ error: { code: "insufficient_quota" } });
  });

  it("hasOpenAI() is false while paused, even with a key", () => {
    process.env.OPENAI_API_KEY = KEY;
    expect(hasOpenAI()).toBe(true);
    noteAiFailure(401);
    expect(hasOpenAI()).toBe(false);
  });

  it("the mentor answers with offline tips when OpenAI refuses, then stays offline", async () => {
    process.env.OPENAI_API_KEY = KEY;
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ error: { code: "credit_balance_exhausted", type: "insufficient_quota", message: "no credits" } }), {
        status: 429,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const question = "How do I improve my writing?";
    await expect(aiMentorChat(question, [])).resolves.toBe(offlineMentorReply(question));
    expect(aiPauseReason()).toBe("quota");

    const calls = fetchMock.mock.calls.length;
    await expect(aiMentorChat(question, [])).resolves.toBe(offlineMentorReply(question));
    expect(fetchMock.mock.calls.length).toBe(calls); // no second request while paused
  });
});
