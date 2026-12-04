/**
 * Built-in IELTS Band 8.0+ Academic Vocabulary, Collocation & Grammar mini-quiz
 * for the Averna Telegram bot (/quiz & inline quiz button).
 *
 * Pure — no I/O, instant response, unit-tested.
 * Callback data fits well inside Telegram's 64-byte limit:
 *   quiz:next           → send / edit to a fresh question
 *   quiz:next:<prevIdx> → next question (avoiding immediate repeat)
 *   quiz:ans:<idx>:<o>  → grade option index `o` for question `idx`
 */

import type { Keyboard, Lang } from "./types";

export interface QuizQuestion {
  topic: "Writing Task 2" | "Academic Collocation" | "Reading & Paraphrase" | "Grammar & Cohesion";
  prompt: string;
  options: readonly [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  explanation: Record<Lang, string>;
  example: string;
}

export const IELTS_QUIZ_BANK: readonly QuizQuestion[] = [
  {
    topic: "Academic Collocation",
    prompt: "Public investment can _____ a pivotal role in reducing urban congestion.",
    options: ["play", "do", "make", "give"],
    correct: 0,
    explanation: {
      en: "Always pair <b>play</b> with <i>a pivotal/crucial/vital role</i> in IELTS Writing Task 2.",
      uz: "IELTS Writing Task 2 da har doim <b>play a pivotal/crucial role</b> (muhim rol oʻynash) birikmasi ishlatiladi.",
      ru: "В IELTS Writing Task 2 устойчивое сочетание — <b>play a pivotal/crucial role</b> (играть ключевую роль).",
    },
    example: "Renewable energy plays a pivotal role in curbing carbon emissions.",
  },
  {
    topic: "Writing Task 2",
    prompt: "Rapid urbanisation often _____ pressure on aging healthcare infrastructure.",
    options: ["exerts", "pushes", "forces", "throws"],
    correct: 0,
    explanation: {
      en: "<b>Exert pressure on</b> is a natural Band 8 academic collocation (stronger than 'put pressure').",
      uz: "<b>Exert pressure on</b> (bosim oʻtkazmoq) — Band 8 darajasidagi akademik birikma.",
      ru: "<b>Exert pressure on</b> (оказывать давление на) — сильная академическая коллокация уровня Band 8.",
    },
    example: "An ageing population exerts considerable pressure on public pension funds.",
  },
  {
    topic: "Grammar & Cohesion",
    prompt: "_____ strict regulations, air quality in major cities remains concerning.",
    options: ["Despite", "Although", "Even though", "However"],
    correct: 0,
    explanation: {
      en: "<b>Despite</b> is followed by a noun phrase (<i>strict regulations</i>), whereas <i>although/even though</i> need a full clause.",
      uz: "<b>Despite</b> dan keyin otli birikma (<i>strict regulations</i>) keladi; <i>although</i> dan keyin esa toʻliq gap kerak.",
      ru: "После <b>Despite</b> ставится существительное (<i>strict regulations</i>), а после <i>although</i> — целое предложение.",
    },
    example: "Despite heavy subsidies, electric car adoption remains uneven.",
  },
  {
    topic: "Academic Collocation",
    prompt: "Governments must take decisive steps to _____ the adverse effects of climate change.",
    options: ["mitigate", "shrink", "soften", "drop"],
    correct: 0,
    explanation: {
      en: "<b>Mitigate the adverse effects</b> means to make negative impacts less severe — classic Band 8 lexical resource.",
      uz: "<b>Mitigate the adverse effects</b> — salbiy oqibatlarni yumshatish/kamaytirish (Band 8 soʻz boyligi).",
      ru: "<b>Mitigate the adverse effects</b> — смягчить негативные последствия (лексика уровня Band 8).",
    },
    example: "Coastal wetlands help mitigate the adverse effects of seasonal flooding.",
  },
  {
    topic: "Reading & Paraphrase",
    prompt: "Which word best paraphrases <i>'widespread across almost every region'</i>?",
    options: ["ubiquitous", "scarce", "obsolete", "negligible"],
    correct: 0,
    explanation: {
      en: "<b>Ubiquitous</b> means present or found everywhere. <i>Scarce</i> = rare, <i>obsolete</i> = outdated, <i>negligible</i> = tiny.",
      uz: "<b>Ubiquitous</b> — hamma joyda uchraydigan. <i>Scarce</i> = kamyob, <i>obsolete</i> = eskirgan, <i>negligible</i> = arzimas.",
      ru: "<b>Ubiquitous</b> — повсеместный. <i>Scarce</i> = редкий, <i>obsolete</i> = устаревший, <i>negligible</i> = незначительный.",
    },
    example: "Smartphones have become virtually ubiquitous in modern classrooms.",
  },
  {
    topic: "Grammar & Cohesion",
    prompt: "Not only _____ commute times, but remote work also lowers office overhead.",
    options: ["does it cut", "it cuts", "cuts it", "it does cut"],
    correct: 0,
    explanation: {
      en: "Starting a sentence with <b>Not only</b> triggers inversion: <i>Not only + auxiliary + subject + verb</i>.",
      uz: "Gap <b>Not only</b> bilan boshlanganda inversiya ishlaydi: <i>Not only + does + it + cut</i>.",
      ru: "После <b>Not only</b> в начале предложения нужна инверсия: <i>Not only + does + it + cut</i>.",
    },
    example: "Not only does early reading boost literacy, it also builds empathy.",
  },
  {
    topic: "Writing Task 2",
    prompt: "Over-reliance on short-form videos can _____ students' attention spans.",
    options: ["undermine", "destroy down", "fall", "reduce off"],
    correct: 0,
    explanation: {
      en: "<b>Undermine</b> (gradually weaken) pairs naturally with abstract nouns like <i>attention, trust, authority, health</i>.",
      uz: "<b>Undermine</b> (asta-sekin zaiflashtirmoq) <i>attention, trust, health</i> kabi mavhum otlar bilan juda tabiiy ishlatiladi.",
      ru: "<b>Undermine</b> (подрывать, ослаблять) идеально сочетается с абстрактными существительными: <i>attention, trust, health</i>.",
    },
    example: "Chronic sleep deprivation can severely undermine academic performance.",
  },
  {
    topic: "Academic Collocation",
    prompt: "The two policies are not mutually exclusive; they _____ a delicate balance.",
    options: ["strike", "hit", "beat", "punch"],
    correct: 0,
    explanation: {
      en: "<b>Strike a balance</b> is the idiomatic academic collocation for balancing competing priorities.",
      uz: "<b>Strike a balance</b> (muvozanatni topmoq/saqlamoq) — eng toʻgʻri akademik ibora.",
      ru: "<b>Strike a balance</b> (найти/соблюсти баланс) — точная академическая коллокация.",
    },
    example: "Schools should strike a balance between exam preparation and creativity.",
  },
  {
    topic: "Reading & Paraphrase",
    prompt: "Which phrase is closest in meaning to <i>'exacerbate a problem'</i>?",
    options: ["make it significantly worse", "solve it permanently", "postpone discussing it", "measure it accurately"],
    correct: 0,
    explanation: {
      en: "<b>Exacerbate</b> means to intensify an already bad situation or problem.",
      uz: "<b>Exacerbate</b> — mavjud muammoni yanada ogʻirlashtirmoq, kuchaytirmoq.",
      ru: "<b>Exacerbate</b> — усугубить уже существующую проблему.",
    },
    example: "Unregulated tourism can exacerbate housing shortages for local residents.",
  },
  {
    topic: "Grammar & Cohesion",
    prompt: "The number of postgraduate applicants _____ steadily over the past decade.",
    options: ["has risen", "have risen", "were rising", "are rising"],
    correct: 0,
    explanation: {
      en: "<b>The number of + plural noun</b> takes a <b>singular</b> verb (<i>has risen</i>), whereas <i>A number of</i> takes plural.",
      uz: "<b>The number of</b> birlik feʼl oladi (<i>has risen</i>); <i>A number of</i> esa koʻplik feʼl oladi.",
      ru: "<b>The number of</b> требует глагол в единственном числе (<i>has risen</i>), а <i>A number of</i> — во множественном.",
    },
    example: "The number of bilingual schools has risen sharply since 2018.",
  },
  {
    topic: "Academic Collocation",
    prompt: "Targeted scholarships can help _____ the gap between rural and urban schools.",
    options: ["bridge", "glue", "stick", "join up"],
    correct: 0,
    explanation: {
      en: "<b>Bridge the gap</b> is the standard Band 8 collocation for reducing inequality or differences.",
      uz: "<b>Bridge the gap</b> — tafovutni kamaytirmoq/yoʻqotmoq.",
      ru: "<b>Bridge the gap</b> — сократить разрыв между двумя группами.",
    },
    example: "High-speed broadband helps bridge the digital divide in rural districts.",
  },
  {
    topic: "Writing Task 2",
    prompt: "A heavy sugar tax may serve as a strong _____ against unhealthy diets.",
    options: ["deterrent", "stopper", "preventer", "blocker"],
    correct: 0,
    explanation: {
      en: "<b>A deterrent against/to</b> means something that discourages undesirable behaviour.",
      uz: "<b>Deterrent</b> — salbiy odat yoki qoidabuzarlikdan tiyib turuvchi omil.",
      ru: "<b>Deterrent</b> — сдерживающий фактор против нежелательного поведения.",
    },
    example: "Strict fines act as an effective deterrent against illegal dumping.",
  },
  {
    topic: "Reading & Paraphrase",
    prompt: "In IELTS Reading, if a study's findings are <i>'inconclusive'</i>, they:",
    options: ["do not prove a definite answer", "are completely fabricated", "confirm every hypothesis", "were published decades ago"],
    correct: 0,
    explanation: {
      en: "<b>Inconclusive</b> means the evidence is insufficient to reach a firm conclusion (watch out for True/False/Not Given traps!).",
      uz: "<b>Inconclusive</b> — aniq xulosa chiqarish uchun yetarli emas (True/False/Not Given savollarida tez-tez uchraydi!).",
      ru: "<b>Inconclusive</b> — неубедительный, не позволяющий сделать точный вывод (частая ловушка в True/False/Not Given!).",
    },
    example: "Initial trials proved inconclusive, prompting a larger follow-up study.",
  },
  {
    topic: "Grammar & Cohesion",
    prompt: "Had the city invested in rail earlier, traffic jams _____ far less severe today.",
    options: ["would be", "will be", "were", "had been"],
    correct: 0,
    explanation: {
      en: "Mixed conditional (past condition → present result): <i>Had + S + V3, S + would + V1 (today)</i>. Great for Band 8 GRA!",
      uz: "Aralash shart gapi (oʻtgan shart → hozirgi natija): <i>Had + S + V3, S + would + V1</i>. Band 8 grammatika belgisi!",
      ru: "Смешанное условное (прошлое условие → результат сейчас): <i>Had + S + V3, S + would + V1</i>. Отлично для Band 8 GRA!",
    },
    example: "Had renewable subsidies started earlier, energy bills would be lower now.",
  },
  {
    topic: "Academic Collocation",
    prompt: "Lifelong learning is widely regarded as a _____ for career resilience.",
    options: ["prerequisite", "must-have thing", "needed", "demand"],
    correct: 0,
    explanation: {
      en: "<b>A prerequisite for</b> means a necessary precondition — concise and formal for IELTS Writing.",
      uz: "<b>A prerequisite for</b> — zaruriy dastlabki shart (rasmiy akademik uslub).",
      ru: "<b>A prerequisite for</b> — необходимое предварительное условие (формальный академический стиль).",
    },
    example: "Digital literacy has become a prerequisite for most modern professions.",
  },
  {
    topic: "Writing Task 2",
    prompt: "Automation brings efficiency, _____ it also displaces routine administrative jobs.",
    options: ["albeit", "whereas", "moreover", "therefore"],
    correct: 1,
    explanation: {
      en: "<b>Whereas</b> contrasts two full clauses cleanly. <i>Albeit</i> introduces a short phrase/adjective without a finite verb.",
      uz: "<b>Whereas</b> ikkita toʻliq gapni qarama-qarshi qoʻyadi. <i>Albeit</i> dan keyin feʼlsiz qisqa ibora keladi.",
      ru: "<b>Whereas</b> противопоставляет две полные части предложения. После <i>albeit</i> глагол не ставится.",
    },
    example: "Urban commuters prefer metros, whereas suburban families rely on cars.",
  },
] as const;

export const QUIZ_CALLBACK_PREFIX = "quiz:";

export type QuizAction =
  | { kind: "next"; excludeIdx: number | null }
  | { kind: "answer"; idx: number; option: number };

export function parseQuizCallback(data: string): QuizAction | null {
  if (!data.startsWith(QUIZ_CALLBACK_PREFIX)) return null;
  if (data === "quiz:next") return { kind: "next", excludeIdx: null };
  const nextM = /^quiz:next:(\d{1,3})$/.exec(data);
  if (nextM) {
    const n = Number(nextM[1]);
    return Number.isInteger(n) && n >= 0 && n < IELTS_QUIZ_BANK.length ? { kind: "next", excludeIdx: n } : { kind: "next", excludeIdx: null };
  }
  const ansM = /^quiz:ans:(\d{1,3}):([0-3])$/.exec(data);
  if (ansM) {
    const idx = Number(ansM[1]);
    const option = Number(ansM[2]);
    if (idx >= 0 && idx < IELTS_QUIZ_BANK.length && option >= 0 && option <= 3) {
      return { kind: "answer", idx, option };
    }
  }
  return null;
}

export function pickQuizIndex(excludeIdx: number | null, seed?: number): number {
  const len = IELTS_QUIZ_BANK.length;
  const raw = Math.abs(Math.floor(seed ?? Math.random() * len)) % len;
  if (excludeIdx != null && raw === excludeIdx) return (raw + 1) % len;
  return raw;
}

const LETTERS = ["A", "B", "C", "D"] as const;

const QUIZ_UI: Record<Lang, { title: string; choose: string; correct: string; wrong: string; example: string; nextBtn: string; menuBtn: string }> = {
  en: {
    title: "🧠 <b>IELTS Band 8+ Mini-Quiz</b>",
    choose: "Choose the best academic option:",
    correct: "✅ <b>Spot on!</b>",
    wrong: "❌ <b>Not quite.</b> Correct answer:",
    example: "💡 <i>Example:</i>",
    nextBtn: "➡️ Next question",
    menuBtn: "🏠 Menu",
  },
  uz: {
    title: "🧠 <b>IELTS Band 8+ Mini-Viktorina</b>",
    choose: "Eng toʻgʻri akademik variantni tanlang:",
    correct: "✅ <b>Ajoyib! Toʻgʻri javob!</b>",
    wrong: "❌ <b>Biroz xato.</b> Toʻgʻri javob:",
    example: "💡 <i>Misol:</i>",
    nextBtn: "➡️ Keyingi savol",
    menuBtn: "🏠 Menyu",
  },
  ru: {
    title: "🧠 <b>IELTS Band 8+ Мини-квиз</b>",
    choose: "Выберите лучший академический вариант:",
    correct: "✅ <b>Точно в цель!</b>",
    wrong: "❌ <b>Не совсем.</b> Правильный ответ:",
    example: "💡 <i>Пример:</i>",
    nextBtn: "➡️ Следующий вопрос",
    menuBtn: "🏠 Меню",
  },
};

export function quizQuestionMessage(idx: number, lang: Lang): { text: string; keyboard: Keyboard } {
  const q = IELTS_QUIZ_BANK[idx] ?? IELTS_QUIZ_BANK[0];
  const ui = QUIZ_UI[lang];
  const lines = [
    `${ui.title} · <i>${q.topic}</i>`,
    "",
    `📝 ${q.prompt}`,
    "",
    ...q.options.map((opt, i) => `<b>${LETTERS[i]}.</b> ${opt}`),
    "",
    ui.choose,
  ];
  const keyboard: Keyboard = [
    [
      { text: `A · ${q.options[0]}`, callback_data: `quiz:ans:${idx}:0` },
      { text: `B · ${q.options[1]}`, callback_data: `quiz:ans:${idx}:1` },
    ],
    [
      { text: `C · ${q.options[2]}`, callback_data: `quiz:ans:${idx}:2` },
      { text: `D · ${q.options[3]}`, callback_data: `quiz:ans:${idx}:3` },
    ],
  ];
  return { text: lines.join("\n"), keyboard };
}

export function quizResultMessage(idx: number, chosen: number, lang: Lang): { text: string; keyboard: Keyboard; isCorrect: boolean } {
  const q = IELTS_QUIZ_BANK[idx] ?? IELTS_QUIZ_BANK[0];
  const ui = QUIZ_UI[lang];
  const isCorrect = chosen === q.correct;
  const answerLabel = `${LETTERS[q.correct]}. ${q.options[q.correct]}`;
  const lines = [
    `${ui.title} · <i>${q.topic}</i>`,
    "",
    `📝 ${q.prompt}`,
    "",
    isCorrect ? `${ui.correct} <b>${answerLabel}</b>` : `${ui.wrong} <b>${answerLabel}</b>`,
    q.explanation[lang],
    "",
    `${ui.example} ${q.example}`,
  ];
  const keyboard: Keyboard = [
    [
      { text: ui.nextBtn, callback_data: `quiz:next:${idx}` },
      { text: ui.menuBtn, callback_data: "nav:menu" },
    ],
  ];
  return { text: lines.join("\n"), keyboard, isCorrect };
}
