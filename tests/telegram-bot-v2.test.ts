import { describe, expect, it, vi } from "vitest";
import { buildStudentStatus } from "@/lib/telegram/builders";
import { adminSummaryText, studentStatusText } from "@/lib/telegram/messages";
import { IELTS_QUIZ_BANK, parseQuizCallback, pickQuizIndex, quizQuestionMessage, quizResultMessage } from "@/lib/telegram/quiz";
import { handleUpdate, type BotApi, type BotDeps, type BotStore, type ChatLink } from "@/lib/telegram/webhook";
import type { Keyboard } from "@/lib/telegram/types";

interface SentMsg {
  chatId: string;
  text: string;
  keyboard?: Keyboard;
}

function makeHarness(links: ChatLink[], overrides: Partial<BotStore> = {}) {
  const sent: SentMsg[] = [];
  const edited: (SentMsg & { messageId: number })[] = [];
  const answered: { id: string; text?: string }[] = [];

  const api: BotApi = {
    send: vi.fn(async (chatId, text, keyboard) => {
      sent.push({ chatId, text, keyboard });
      return true;
    }),
    edit: vi.fn(async (chatId, messageId, text, keyboard) => {
      edited.push({ chatId, messageId, text, keyboard });
      return true;
    }),
    answerCallback: vi.fn(async (id, text) => {
      answered.push({ id, text });
    }),
  };

  const store: BotStore = {
    redeemCode: vi.fn(async () => ({ status: "invalid" as const })),
    chatLinks: vi.fn(async () => links),
    setChatActive: vi.fn(async () => undefined),
    setParentLanguage: vi.fn(async () => undefined),
    setChatLanguage: vi.fn(async () => undefined),
    removeParentLinks: vi.fn(async () => undefined),
    status: vi.fn(async () => null),
    ...overrides,
  };

  const deps: BotDeps = {
    store,
    api,
    now: () => new Date("2026-12-04T12:00:00Z"),
    appUrl: "https://averna.uz",
  };

  return { deps, store, api, sent, edited, answered };
}

const msgUpdate = (text: string, chatId = 1001, lang = "uz") => ({
  message: {
    message_id: 10,
    chat: { id: chatId, type: "private" },
    from: { id: chatId, is_bot: false, first_name: "Ali", username: "ali", language_code: lang },
    text,
  },
});

const cbUpdate = (data: string, chatId = 1001, messageId = 42, lang = "uz") => ({
  callback_query: {
    id: "cb_1",
    data,
    from: { id: chatId, is_bot: false, first_name: "Ali", username: "ali", language_code: lang },
    message: { message_id: messageId, chat: { id: chatId, type: "private" } },
  },
});

describe("Averna Telegram Bot 2.0", () => {
  it("gives unlinked guests an interactive welcome menu with Trial, Placement, IELTS Quiz & Connect buttons", async () => {
    const { deps, sent } = makeHarness([]);
    await handleUpdate(msgUpdate("/start"), deps);
    expect(sent).toHaveLength(1);
    expect(sent[0].text).toContain("Averna IELTS");
    const buttons = (sent[0].keyboard ?? []).flat();
    expect(buttons.some((b) => b.url === "https://averna.uz/#trial")).toBe(true);
    expect(buttons.some((b) => b.url === "https://averna.uz/placement")).toBe(true);
    expect(buttons.some((b) => b.callback_data === "quiz:next")).toBe(true);
    expect(buttons.some((b) => b.url === "https://averna.uz/settings#telegram")).toBe(true);
  });

  it("lets guests play /quiz and grades answers inline via callback", async () => {
    const { deps, sent, edited, answered } = makeHarness([]);
    await handleUpdate(msgUpdate("/quiz", 1001, "en"), deps);
    expect(sent).toHaveLength(1);
    expect(sent[0].text).toContain("IELTS Band 8+ Mini-Quiz");

    await handleUpdate(cbUpdate("quiz:ans:0:0", 1001, 55, "en"), deps);
    expect(answered[0]).toEqual({ id: "cb_1", text: "✅" });
    expect(edited).toHaveLength(1);
    expect(edited[0].text).toContain("Spot on!");
    expect(edited[0].text).toContain("Example:");
    expect((edited[0].keyboard ?? []).flat().some((b) => b.callback_data === "quiz:next:0")).toBe(true);
  });

  it("shows student interactive menu, /homework list with overdue badge, and unlocks /lang for students", async () => {
    const studentLink: ChatLink = {
      id: "l1",
      role: "student",
      userId: "u_stu",
      studentId: null,
      language: "en",
      active: true,
      name: "Madina",
    };
    const setChatLanguage = vi.fn(async () => undefined);
    const { deps, sent, edited } = makeHarness([studentLink], {
      setChatLanguage,
      studentHomework: vi.fn(async () => ({
        name: "Madina",
        total: 2,
        items: [
          { id: "h1", title: "Writing Task 2: Urbanisation", dueDate: new Date("2026-12-03T18:00:00Z"), overdue: true },
          { id: "h2", title: "Reading Passage 3", dueDate: new Date("2026-12-06T18:00:00Z"), overdue: false },
        ],
      })),
    });

    await handleUpdate(msgUpdate("/menu"), deps);
    const menuBtns = (sent[0].keyboard ?? []).flat();
    expect(menuBtns.some((b) => b.callback_data === "nav:homework")).toBe(true);
    expect(menuBtns.some((b) => b.callback_data === "quiz:next")).toBe(true);

    await handleUpdate(msgUpdate("/homework"), deps);
    expect(sent[1].text).toContain("Writing Task 2: Urbanisation");
    expect(sent[1].text).toContain("overdue");

    await handleUpdate(msgUpdate("/lang"), deps);
    const langBtns = (sent[2].keyboard ?? []).flat();
    expect(langBtns.map((b) => b.callback_data)).toEqual(["lang:uz", "lang:ru", "lang:en"]);

    await handleUpdate(cbUpdate("lang:ru", 1001, 77), deps);
    expect(setChatLanguage).toHaveBeenCalledWith("1001", "ru");
    expect(edited[0].text).toContain("Язык: русский");
  });

  it("includes latest IELTS band scores and overall band in student /status", () => {
    const now = new Date("2026-12-04T12:00:00Z");
    const status = buildStudentStatus(
      { name: "Jasur", currentStreak: 5, lastActiveDate: now, streakFreezes: 1 },
      null,
      0,
      now,
      { READING: 7.5, LISTENING: 8.0, WRITING: 6.5, SPEAKING: 7.0 }
    );
    expect(status.overallBand).toBe(7.5);
    const text = studentStatusText("en", status);
    expect(text).toContain("Latest IELTS Band:");
    expect(text).toContain("7.5");
    expect(text).toContain("R 7.5 · L 8.0 · W 6.5 · S 7.0");
  });

  it("shows teachers their /reviews queue with a 1-tap Start Reviewing link", async () => {
    const teacherLink: ChatLink = {
      id: "l2",
      role: "teacher",
      userId: "u_t",
      studentId: null,
      language: "uz",
      active: true,
      name: "Dilshod",
    };
    const { deps, sent } = makeHarness([teacherLink], {
      staffReviews: vi.fn(async () => ({
        total: 3,
        items: [
          {
            testId: "test_abc",
            studentName: "Sardor",
            groupName: "IELTS 7.5",
            skill: "WRITING" as const,
            label: "Writing Task 2",
            aiBand: 6.5,
            submittedAt: new Date("2026-12-04T10:00:00Z"),
          },
        ],
      })),
    });

    await handleUpdate(msgUpdate("/reviews"), deps);
    expect(sent).toHaveLength(1);
    expect(sent[0].text).toContain("Tekshiruv navbati");
    expect(sent[0].text).toContain("Sardor");
    expect(sent[0].text).toContain("AI 6.5");
    const btns = (sent[0].keyboard ?? []).flat();
    expect(btns.some((b) => b.url === "https://averna.uz/teacher/reviews/test_abc")).toBe(true);
  });

  it("lets admins inspect /leads and update lead status in 1 tap, while blocking non-admins", async () => {
    const adminLink: ChatLink = {
      id: "l3",
      role: "admin",
      userId: "u_adm",
      studentId: null,
      language: "uz",
      active: true,
      name: "Admin",
    };
    const updateLeadStatus = vi.fn(async () => ({ ok: true, fullName: "Aziza Karimova" }));
    const adminLeads = vi.fn(async () => ({
      openCount: 1,
      items: [
        {
          id: "lead_12345",
          fullName: "Aziza Karimova",
          phone: "+998901234567",
          status: "NEW",
          note: "Manba: bosh sahifa (bepul sinov darsi) · Qulay vaqt: kechqurun",
          createdAt: new Date("2026-12-04T09:00:00Z"),
          fromWebsite: true,
        },
      ],
    }));

    const { deps, sent, edited } = makeHarness([adminLink], { adminLeads, updateLeadStatus });
    await handleUpdate(msgUpdate("/leads"), deps);
    expect(sent[0].text).toContain("Aziza Karimova");
    expect(sent[0].text).toContain("Saytdan");
    const leadBtns = (sent[0].keyboard ?? []).flat();
    expect(leadBtns.some((b) => b.callback_data === "lead:SCHEDULED:lead_12345")).toBe(true);

    await handleUpdate(cbUpdate("lead:SCHEDULED:lead_12345", 1001, 88), deps);
    expect(updateLeadStatus).toHaveBeenCalledWith("lead_12345", "SCHEDULED");
    expect(edited[0].text).toContain("Aziza Karimova");
    expect(edited[0].text).toContain("Rejalashtirilgan");

    // Non-admin forging lead callback must be rejected
    const studentHarness = makeHarness(
      [{ id: "l1", role: "student", userId: "u_s", studentId: null, language: "en", active: true, name: "Student" }],
      { updateLeadStatus: vi.fn(), adminLeads }
    );
    await handleUpdate(cbUpdate("lead:SCHEDULED:lead_12345", 2002, 99), studentHarness.deps);
    expect(studentHarness.store.updateLeadStatus).not.toHaveBeenCalled();
  });

  it("includes open/today trial leads in adminSummaryText without any payment fields", () => {
    const txt = adminSummaryText(
      "uz",
      {
        day: new Date("2026-12-04T00:00:00Z"),
        newStudents: 3,
        placementsFinished: 5,
        reviewsWaiting: 4,
        homeworkCreated: 2,
        openLeads: 7,
        newLeadsToday: 2,
      },
      "daily"
    );
    expect(txt).toContain("Yangi sinov darsi arizalari: 7 (bugun +2)");
    expect(txt.toLowerCase()).not.toContain("toʻlov");
  });

  it("validates IELTS_QUIZ_BANK integrity and callback parsing", () => {
    expect(IELTS_QUIZ_BANK.length).toBeGreaterThanOrEqual(16);
    for (let i = 0; i < IELTS_QUIZ_BANK.length; i++) {
      const q = IELTS_QUIZ_BANK[i];
      expect(q.options).toHaveLength(4);
      expect(q.correct).toBeGreaterThanOrEqual(0);
      expect(q.correct).toBeLessThanOrEqual(3);
      expect(q.explanation.uz.length).toBeGreaterThan(5);
      expect(q.explanation.ru.length).toBeGreaterThan(5);
      expect(q.explanation.en.length).toBeGreaterThan(5);
      const rendered = quizQuestionMessage(i, "en");
      for (const b of rendered.keyboard.flat()) {
        expect((b.callback_data ?? "").length).toBeLessThanOrEqual(64);
      }
      const graded = quizResultMessage(i, q.correct, "uz");
      expect(graded.isCorrect).toBe(true);
    }
    expect(parseQuizCallback("quiz:next")).toEqual({ kind: "next", excludeIdx: null });
    expect(parseQuizCallback("quiz:next:3")).toEqual({ kind: "next", excludeIdx: 3 });
    expect(parseQuizCallback("quiz:ans:2:1")).toEqual({ kind: "answer", idx: 2, option: 1 });
    expect(parseQuizCallback("quiz:ans:999:0")).toBeNull();
    expect(pickQuizIndex(3, 3)).not.toBe(3);
  });
});
