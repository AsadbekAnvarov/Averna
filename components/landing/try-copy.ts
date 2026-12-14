import type { LandingLang } from "@/lib/landing-lang";

// Only the English practice material is shared across locales. Instructions,
// explanations and follow-up exercises are in the visitor's chosen language.
export const passage = "In April, North Library began closing at 8 pm instead of 6 pm from Monday to Friday. Its Saturday opening hours stayed the same. The library will review the new timetable in September.";
export const questions = [
  { prompt: "Before April, what time did North Library close on Fridays?", choices: ["8 pm", "6 pm", "4 pm"], answer: 1 },
  { prompt: "In April, the library extended its Saturday opening hours.", choices: ["True", "False", "Not Given"], answer: 1 },
  { prompt: "North Library hired extra staff to cover the longer hours.", choices: ["True", "False", "Not Given"], answer: 2 },
] as const;

export const edits = [
  "Everyone prefers cars because they are convenient.",
  "Some commuters prefer cars because they are convenient.",
  "Some commuters drive because buses run infrequently after 9 pm.",
  "For example, a nurse finishing a late shift may have to wait an hour for the next bus.",
] as const;

interface TryCopy {
  link: string;
  title: string;
  intro: string;
  story: string;
  question: string;
  fact: string;
  classify: string;
  back: string;
  next: string;
  finish: string;
  retry: string;
  result: string;
  correct: string;
  your: string;
  answer: string;
  practice: string;
  disclaimer: string;
  assessment: { perfect: string; fact: string; confusion: string; contradiction: string; unknown: string };
  skills: [string, string, string];
  why: [string, string, string];
  exercise: [string, string, string, string];
  demo: {
    title: string;
    intro: string;
    play: string;
    pause: string;
    resume: string;
    replay: string;
    transcript: string;
    jump: string;
    steps: [string, string, string, string];
    notes: [string, string, string, string];
  };
}

export const TRY_COPY: Record<LandingLang, TryCopy> = {
  uz: {
    link: "3 daqiqalik mini-test",
    title: "Reading: matnni qanday tushundingiz?",
    intro: "Matnni oʻqing va 3 ta savolga javob bering. Taxminan 3 daqiqa ketadi. Vaqt cheklanmagan, roʻyxatdan oʻtish shart emas.",
    story: "Matn", question: "Savol",
    fact: "Matndan toʻgʻri javobni toping.",
    classify: "Fikr matnga mos boʻlsa True, zid boʻlsa False, maʼlumot yetarli boʻlmasa Not Given javobini tanlang.",
    back: "Orqaga", next: "Keyingi savol", finish: "Natijani koʻrish", retry: "Qayta ishlash",
    result: "Natijangiz", correct: "Toʻgʻri javoblar", your: "Javobingiz", answer: "Toʻgʻri javob", practice: "Keyingi mashq",
    disclaimer: "Bu faqat uchta javob tahlili. IELTS balini koʻrsatmaydi. Javoblar serverga yuborilmaydi.",
    assessment: {
      perfect: "Siz vaqtni toʻgʻri topdingiz va matnga zid fikrni berilmagan maʼlumotdan ajrata oldingiz.",
      fact: "Avval kutubxonaning eski va yangi ish vaqtini ajratib olaylik.",
      confusion: "Siz vaqtni toʻgʻri topdingiz, lekin False va Not Given javoblarini chalkashtirdingiz.",
      contradiction: "Siz vaqtni toʻgʻri topdingiz. Endi fikrga zid dalilni izlang.",
      unknown: "Siz vaqtni toʻgʻri topdingiz. Ammo xodimlar haqidagi fikrni tasdiqlash yoki rad etish uchun dalil yetarli emas.",
    },
    skills: ["Aniq maʼlumotni topish", "Zid fikrni aniqlash", "Taxminni faktdan ajratish"],
    why: [
      "Juma ish kuniga kiradi. «Instead of 6 pm» avval kutubxona soat 18:00 da yopilganini bildiradi.",
      "Matnda «stayed the same» deyiladi. Bu shanba kunidagi ish vaqti uzaytirilgani haqidagi fikrga zid.",
      "Matn ish jadvali haqida. Yangi xodimlar ishga olingani yoki olinmagani haqida hech narsa aytilmagan.",
    ],
    exercise: [
      "Matndagi vaqtlarni ikkita ustunga yozing: aprelgacha va apreldan boshlab. Keyin birinchi savolni qayta yeching.",
      "«Extended» va «stayed the same» iboralarini solishtiring. Nega ikkalasi ham bir vaqtda toʻgʻri boʻla olmasligini tushuntiring.",
      "Kutubxona yakshanba kuni ochiqmi? Dalil topilmasa, taxmin qilmasdan Not Given javobini tanlang.",
      "Shu matn asosida bitta yolgʻon fikr va bitta tekshirib boʻlmaydigan fikr tuzing. Qaysi birini matn bilan rad eta olasiz?",
    ],
    demo: {
      title: "Writing: 30 soniyalik tahlil", intro: "Averna namoyishi. Namunaviy matn va izohlar, oʻqituvchi yozuvi emas.",
      play: "Tahlilni boshlash", pause: "Pauza", resume: "Davom ettirish", replay: "Qayta koʻrish", transcript: "Barcha izohlarni oʻqish", jump: "Bosqichni tanlang",
      steps: ["Birinchi variant", "Kim haqida?", "Aniq sabab", "Misol"],
      notes: [
        "«Everyone» barcha odamlarni anglatadi. Buni isbotlash qiyin. Kim haqida yozayotganingizni aniqlashtiring.",
        "«Some commuters» aniqroq. Ammo mashina nimasi bilan qulay? Sababini ayting.",
        "Endi sabab aniq: kechqurun avtobus kam qatnaydi. Fikrni hayotiy misol bilan mustahkamlang.",
        "Kechki smenadan qaytayotgan hamshira misoli transport tanlovini tushuntiradi. Endi oʻz misolingizni yozib koʻring.",
      ],
    },
  },
  ru: {
    link: "Мини-тест за 3 минуты",
    title: "Reading: что сказано в тексте?",
    intro: "Прочитайте отрывок и ответьте на 3 вопроса. Это займёт около 3 минут. Регистрация не нужна, ограничения по времени нет.",
    story: "Отрывок", question: "Вопрос",
    fact: "Найдите ответ в тексте.",
    classify: "Выберите True, если текст подтверждает утверждение, False, если ему противоречит, и Not Given, если сведений недостаточно.",
    back: "Назад", next: "Дальше", finish: "Показать результат", retry: "Пройти ещё раз",
    result: "Ваш результат", correct: "Верных ответов", your: "Ваш ответ", answer: "Верный ответ", practice: "Что потренировать",
    disclaimer: "Это разбор трёх ответов, а не оценка IELTS. Ответы не отправляются на сервер.",
    assessment: {
      perfect: "Вы нашли точное время и отличили противоречие от отсутствия информации.",
      fact: "Сначала отделите прежнее время закрытия библиотеки от нового.",
      confusion: "Вы нашли нужный факт, но перепутали False и Not Given.",
      contradiction: "Время вы нашли верно. Теперь проверьте, где текст прямо опровергает утверждение.",
      unknown: "Время вы нашли верно. А вот про сотрудников в тексте недостаточно данных для ответа «да» или «нет».",
    },
    skills: ["Поиск факта", "Противоречие тексту", "Факт или догадка"],
    why: [
      "Пятница входит в промежуток с понедельника по пятницу. Слова «instead of 6 pm» указывают на прежнее время закрытия: 18:00.",
      "Фраза «stayed the same» означает, что часы работы в субботу не изменились. Это прямо противоречит слову «extended».",
      "Отрывок о расписании. В нём не сказано, нанимали ли новых сотрудников. Нельзя ни подтвердить, ни опровергнуть эту мысль.",
    ],
    exercise: [
      "Выпишите часы работы в две колонки: до апреля и с апреля. Затем ещё раз ответьте на первый вопрос.",
      "Сопоставьте «extended» и «stayed the same». Объясните, почему эти две фразы не могут быть верны одновременно.",
      "Открыта ли библиотека в воскресенье? Найдите доказательство в тексте. Если его нет, выбирайте Not Given, а не False.",
      "Придумайте к отрывку одно ложное утверждение и одно, которое нельзя проверить. Какое из них вы можете опровергнуть цитатой?",
    ],
    demo: {
      title: "Writing: разбор за 30 секунд", intro: "Демонстрация Averna. Учебный пример с пояснениями, не запись преподавателя.",
      play: "Начать разбор", pause: "Пауза", resume: "Продолжить", replay: "Смотреть снова", transcript: "Прочитать весь разбор", jump: "Перейти к этапу",
      steps: ["Черновик", "Уточняем, кто", "Добавляем причину", "Приводим пример"],
      notes: [
        "Слово «everyone» означает «все». Доказать это трудно. Уточните, о какой группе людей идёт речь.",
        "«Some commuters» звучит точнее. Но в чём удобство машины? Покажите конкретную причину.",
        "Теперь причина понятна: вечером автобусы ходят редко. Подкрепите мысль примером из жизни.",
        "Пример с медсестрой после поздней смены объясняет выбор транспорта. Теперь попробуйте придумать свой пример.",
      ],
    },
  },
  en: {
    link: "Try a 3-minute quiz",
    title: "Reading: what does the text say?",
    intro: "Read the passage and answer 3 questions. Allow about 3 minutes. There’s no time limit or sign-up.",
    story: "Passage", question: "Question",
    fact: "Find the answer in the passage.",
    classify: "Choose True if the text supports the statement, False if it contradicts it, or Not Given if there isn’t enough information.",
    back: "Back", next: "Next question", finish: "See results", retry: "Try again",
    result: "Your result", correct: "Correct answers", your: "Your answer", answer: "Correct answer", practice: "What to practise next",
    disclaimer: "This is feedback on three answers, not an IELTS score. Your answers are not sent to a server.",
    assessment: {
      perfect: "You found the exact time and distinguished a contradiction from missing information.",
      fact: "First, separate the old closing time from the new one.",
      confusion: "You found the right fact but mixed up False and Not Given.",
      contradiction: "You found the right time. Now look for evidence that directly contradicts a statement.",
      unknown: "You found the right time, but there is too little evidence to decide whether the library hired staff.",
    },
    skills: ["Finding a fact", "Spotting a contradiction", "Separating fact from assumption"],
    why: [
      "Friday is a weekday. The phrase “instead of 6 pm” gives the old closing time: 6 pm.",
      "The text says the Saturday hours “stayed the same”. That directly contradicts “extended”.",
      "The passage describes the timetable. It neither confirms nor denies that the library hired more staff.",
    ],
    exercise: [
      "Make two columns for the library hours: before April and from April onwards. Then try the first question again.",
      "Compare “extended” with “stayed the same”. Explain why both cannot be true at once.",
      "Is the library open on Sundays? Find evidence in the passage. If there is none, choose Not Given rather than False.",
      "Write one false statement and one that cannot be checked against the passage. Which one can you disprove with a quote?",
    ],
    demo: {
      title: "Writing: a 30-second edit", intro: "An Averna demonstration with sample text and feedback, not a teacher recording.",
      play: "Play the edit", pause: "Pause", resume: "Resume", replay: "Replay", transcript: "Read all the feedback", jump: "Go to a step",
      steps: ["First draft", "Narrow the claim", "Give a reason", "Add an example"],
      notes: [
        "“Everyone” is hard to prove. Which group of people do you actually mean?",
        "“Some commuters” is more precise. But why is a car convenient for them? Give a specific reason.",
        "Now we know why: buses are scarce late at night. Support this idea with a real-world example.",
        "A nurse finishing a late shift illustrates the transport problem. Try writing your own example next.",
      ],
    },
  },
};
