/**
 * Home page copy in Uzbek (default), Russian and English.
 * Plain module: used by the server page and the client form alike.
 * Uzbek Latin uses ʻ (U+02BB) for oʻ/gʻ and ʼ (U+02BC) for the tutuq belgisi.
 */

export { LANDING_LANGS, LANDING_LANG_COOKIE, isLandingLang, pickLandingLang, type LandingLang } from "@/lib/landing-lang";
import type { LandingLang } from "@/lib/landing-lang";

export interface LandingCopy {
  langName: string;
  nav: { signIn: string; about: string };
  hero: { eyebrow: string; titleLead: string; titleAccent: string; titleTail: string; subtitle: string; ctaPrimary: string; ctaSecondary: string };
  stats: { students: string; tests: string; skillsValue: string; skills: string };
  features: { title: string; items: { title: string; body: string }[] };
  difference: {
    title: string;
    subtitle: string;
    teachersBadge: string;
    teachersTitle: string;
    teachersBody: string;
    lessonsBadge: string;
    lessonsTitle: string;
    lessonsBody: string;
    tableTitle: string;
    colFeature: string;
    colTypical: string;
    colAverna: string;
    rows: [string, string, string][];
    moreLink: string;
  };
  desktop: {
    badge: string;
    title: string;
    body: string;
    winBtn: string;
    macBtn: string;
    allReleases: string;
  };
  steps: { title: string; items: { title: string; body: string }[] };
  free: { title: string; body: string; points: string[]; cta: string; telegramCta: string };
  form: {
    title: string;
    subtitle: string;
    name: string;
    namePlaceholder: string;
    phone: string;
    time: string;
    timeAny: string;
    times: { morning: string; afternoon: string; evening: string };
    submit: string;
    sending: string;
    privacy: string;
    successTitle: string;
    successBody: string;
    errors: { invalid_name: string; invalid_phone: string; rate_limited: string; generic: string };
  };
  footer: { location: string; rights: string };
}

export const LANDING_COPY: Record<LandingLang, LandingCopy> = {
  uz: {
    langName: "Oʻzbekcha",
    nav: { signIn: "Kirish", about: "Biz haqimizda" },
    hero: {
      eyebrow: "Fargʻonadagi IELTS tayyorlov markazi",
      titleLead: "IELTS imtihoniga",
      titleAccent: "ishonch bilan",
      titleTail: "tayyorlaning",
      subtitle:
        "Haqiqiy imtihon formatidagi mashqlar, Writing va Speaking boʻyicha tezkor AI fikr-mulohaza, Band 8.0+ oʻqituvchilar nazorati va har kuni aniq reja — barchasi bitta platformada.",
      ctaPrimary: "Birinchi dars — bepul",
      ctaSecondary: "Platformaga kirish",
    },
    stats: { students: "oʻquvchi platformada", tests: "topshirilgan mashq testi", skillsValue: "4", skills: "koʻnikma: Reading, Listening, Writing, Speaking" },
    features: {
      title: "Nega aynan Averna?",
      items: [
        { title: "Haqiqiy imtihon kabi", body: "Kompyuterda topshiriladigan IELTS formatidagi Reading, Listening, Writing va Speaking mock imtihonlari." },
        { title: "Tezkor fikr-mulohaza", body: "Writing va Speaking ishlaringiz darhol baholanadi, oʻqituvchingiz esa natijani koʻrib chiqadi." },
        { title: "Har kuni aniq reja", body: "Platforma zaif tomonlaringizni aniqlab, bugungi mashgʻulotni tayyorlaydi va kutilayotgan ballingizni koʻrsatadi." },
        { title: "Jonli Speaking amaliyoti", body: "Har kuni 19:00–21:00 oraligʻida darajangizga mos sherik bilan suhbatlashing va AI Examiner bilan mashq qiling." },
      ],
    },
    difference: {
      title: "Kuchli ustozlar va natijaga qaratilgan tizim",
      subtitle: "Oddiy kurslardan farqimiz — tajribali jamoa, uzunroq darslar va har bir oʻquvchi uchun shaxsiy raqamli platforma.",
      teachersBadge: "IELTS 8.0+ · Band 9.0",
      teachersTitle: "Faqat yuqori balli ustozlar",
      teachersBody: "Barcha oʻqituvchilarimiz rasmiy IELTS 8.0+ natijaga ega, ustozlarimizdan biri esa mukammal Band 9.0 sohibi.",
      lessonsBadge: "2 soat+ darslar",
      lessonsTitle: "Koʻproq jonli amaliyot",
      lessonsBody: "Odatiy 1.5 soat oʻrniga har bir dars 2 soatdan ortiq davom etadi — kurs davomida haftalab qoʻshimcha amaliyot.",
      tableTitle: "Averna va oddiy oʻquv markazi",
      colFeature: "Imkoniyat",
      colTypical: "Oddiy markaz",
      colAverna: "Averna",
      rows: [
        ["Ustozlar darajasi", "Turli xil", "IELTS 8.0+ (biri Band 9.0)"],
        ["Dars davomiyligi", "1.5 soat", "2+ soat"],
        ["AI Writing tekshiruvi", "—", "Bir zumda va batafsil"],
        ["Kunlik Speaking klubi", "Kamdan-kam", "Har kuni 19:00–21:00"],
        ["1-on-1 ikkinchi ustoz", "—", "Bepul band qilinadigan slotlar"],
        ["Natijalar nazorati", "Qogʻozda", "Jonli tahlil va Band prognozi"],
      ],
      moreLink: "Averna haqida batafsil",
    },
    desktop: {
      badge: "Windows va MacBook",
      title: "Averna Desktop dasturini yuklab oling",
      body: "Haqiqiy imtihon muhiti uchun himoyalangan Exam Mode, Pomodoro fokus taymeri va barcha mashqlar — kompyuteringizda bitta dasturda.",
      winBtn: "Windows (.exe)",
      macBtn: "MacBook (.dmg)",
      allReleases: "Barcha versiyalar",
    },
    steps: {
      title: "Qanday boshlanadi?",
      items: [
        { title: "Ariza qoldiring", body: "Ismingiz va raqamingizni yozing — administrator siz bilan bogʻlanib, qulay vaqtni belgilaydi." },
        { title: "Darajangizni aniqlang", body: "Bepul kirish testi orqali hozirgi darajangiz va maqsadli ballingizni birga belgilaymiz." },
        { title: "Guruh va shaxsiy reja", body: "Darajangizga mos guruhga qoʻshilasiz va platformada har kuni aniq reja bilan oʻqiysiz." },
      ],
    },
    free: {
      title: "Birinchi dars — bepul",
      body: "Birinchi darsda oʻqituvchi bilan tanishasiz, platformani sinab koʻrasiz va oʻz darajangizni bilib olasiz — hech qanday toʻlovsiz.",
      points: ["Oʻqituvchi bilan jonli dars", "Darajangizni aniqlovchi kirish testi", "Platformadan foydalanishni koʻrsatib beramiz", "Hech qanday toʻlov va majburiyat yoʻq"],
      cta: "Platformaga kirish",
      telegramCta: "Telegram orqali yozish",
    },
    form: {
      title: "Bepul sinov darsiga yoziling",
      subtitle: "Bir daqiqa ham olmaydi. Administrator qulay vaqtni siz bilan kelishib oladi.",
      name: "Ismingiz",
      namePlaceholder: "Masalan, Aziza",
      phone: "Telefon raqamingiz",
      time: "Qulay vaqt",
      timeAny: "Farqi yoʻq",
      times: { morning: "Ertalab", afternoon: "Kunduzi", evening: "Kechqurun" },
      submit: "Bepul darsga yozilish",
      sending: "Yuborilmoqda…",
      privacy: "Maʼlumotlaringiz faqat siz bilan bogʻlanish uchun ishlatiladi.",
      successTitle: "Rahmat! Arizangiz qabul qilindi",
      successBody: "Administrator tez orada siz bilan bogʻlanadi.",
      errors: {
        invalid_name: "Ismingizni toʻgʻri kiriting.",
        invalid_phone: "Telefon raqamini toʻliq kiriting, masalan +998 90 123 45 67.",
        rate_limited: "Juda koʻp urinish. Birozdan soʻng qayta urinib koʻring.",
        generic: "Yuborib boʻlmadi. Birozdan soʻng qayta urinib koʻring.",
      },
    },
    footer: { location: "Fargʻona, Oʻzbekiston · Har kuni 09:00–21:00", rights: "Barcha huquqlar himoyalangan." },
  },
  ru: {
    langName: "Русский",
    nav: { signIn: "Войти", about: "О нас" },
    hero: {
      eyebrow: "Центр подготовки к IELTS в Фергане",
      titleLead: "Готовьтесь к IELTS",
      titleAccent: "уверенно",
      titleTail: "",
      subtitle:
        "Задания в формате настоящего экзамена, мгновенная AI-проверка Writing и Speaking, преподаватели Band 8.0+ и понятный план на каждый день — всё на одной платформе.",
      ctaPrimary: "Первый урок — бесплатно",
      ctaSecondary: "Войти на платформу",
    },
    stats: { students: "учеников на платформе", tests: "пройденных тренировочных тестов", skillsValue: "4", skills: "навыка: Reading, Listening, Writing, Speaking" },
    features: {
      title: "Почему Averna?",
      items: [
        { title: "Как на настоящем экзамене", body: "Пробные экзамены по Reading, Listening, Writing и Speaking в компьютерном формате IELTS." },
        { title: "Быстрая обратная связь", body: "Ваши Writing и Speaking оцениваются сразу, а преподаватель проверяет результат." },
        { title: "Понятный план на каждый день", body: "Платформа находит слабые места, готовит занятие на сегодня и показывает ожидаемый балл." },
        { title: "Живая практика Speaking", body: "Ежедневный Speaking Club 19:00–21:00 с партнёром вашего уровня и AI Examiner 24/7." },
      ],
    },
    difference: {
      title: "Сильные преподаватели и системная подготовка",
      subtitle: "Мы не обычный курс: проверенные преподаватели, более длинные уроки и собственная цифровая платформа для каждого ученика.",
      teachersBadge: "IELTS 8.0+ · Band 9.0",
      teachersTitle: "Преподаватели высокого уровня",
      teachersBody: "Все преподаватели имеют подтверждённый IELTS 8.0+, а один из наших учителей — обладатель идеального Band 9.0.",
      lessonsBadge: "Уроки 2+ часа",
      lessonsTitle: "Больше живой практики",
      lessonsBody: "Вместо стандартных 1.5 часов каждый урок длится более 2 часов — за курс это даёт недели дополнительной практики.",
      tableTitle: "Averna и обычный учебный центр",
      colFeature: "Критерий",
      colTypical: "Обычный центр",
      colAverna: "Averna",
      rows: [
        ["Уровень преподавателей", "Разный", "IELTS 8.0+ (один Band 9.0)"],
        ["Длительность урока", "1.5 часа", "2+ часа"],
        ["AI-проверка Writing", "—", "Мгновенная и подробная"],
        ["Ежедневный Speaking", "Редко", "Каждый день 19:00–21:00"],
        ["1-on-1 второй учитель", "—", "Бесплатные слоты по записи"],
        ["Контроль прогресса", "На бумаге", "Живой дашборд и прогноз Band"],
      ],
      moreLink: "Подробнее об Averna",
    },
    desktop: {
      badge: "Windows и MacBook",
      title: "Скачайте Averna Desktop",
      body: "Защищённый Exam Mode для сдачи мок-экзаменов как в официальном центре, Pomodoro-таймер и быстрый доступ ко всем тестам.",
      winBtn: "Windows (.exe)",
      macBtn: "MacBook (.dmg)",
      allReleases: "Все версии",
    },
    steps: {
      title: "Как начать?",
      items: [
        { title: "Оставьте заявку", body: "Укажите имя и телефон — администратор свяжется с вами и подберёт удобное время бесплатного урока." },
        { title: "Определите уровень", body: "Вступительный тест покажет ваш текущий уровень, и мы вместе поставим цель по Band." },
        { title: "Группа и личный план", body: "Вы попадёте в группу своего уровня и будете заниматься на платформе каждый день." },
      ],
    },
    free: {
      title: "Первый урок — бесплатно",
      body: "Знакомство с Averna ни к чему не обязывает: на первом уроке вы познакомитесь с преподавателем, попробуете платформу и узнаете свой уровень.",
      points: ["Живой урок с преподавателем", "Вступительный тест на уровень", "Покажем, как пользоваться платформой", "Никакой оплаты и обязательств"],
      cta: "Войти на платформу",
      telegramCta: "Написать в Telegram",
    },
    form: {
      title: "Запишитесь на бесплатный пробный урок",
      subtitle: "Это займёт меньше минуты. Администратор согласует с вами удобное время.",
      name: "Ваше имя",
      namePlaceholder: "Например, Азиза",
      phone: "Номер телефона",
      time: "Удобное время",
      timeAny: "Не важно",
      times: { morning: "Утром", afternoon: "Днём", evening: "Вечером" },
      submit: "Записаться на бесплатный урок",
      sending: "Отправляем…",
      privacy: "Ваши данные используются только для того, чтобы связаться с вами.",
      successTitle: "Спасибо! Заявка принята",
      successBody: "Администратор скоро свяжется с вами.",
      errors: {
        invalid_name: "Пожалуйста, укажите имя.",
        invalid_phone: "Введите номер полностью, например +998 90 123 45 67.",
        rate_limited: "Слишком много попыток. Попробуйте немного позже.",
        generic: "Не удалось отправить. Попробуйте немного позже.",
      },
    },
    footer: { location: "Фергана, Узбекистан · Ежедневно 09:00–21:00", rights: "Все права защищены." },
  },
  en: {
    langName: "English",
    nav: { signIn: "Sign in", about: "About" },
    hero: {
      eyebrow: "IELTS preparation centre in Fergana",
      titleLead: "Prepare for IELTS",
      titleAccent: "with confidence",
      titleTail: "",
      subtitle:
        "Practice in the real exam format, instant AI feedback on Writing and Speaking, Band 8.0+ teachers and a clear plan for every day — all on one platform.",
      ctaPrimary: "Your first lesson is free",
      ctaSecondary: "Sign in to the platform",
    },
    stats: { students: "students on the platform", tests: "practice tests completed", skillsValue: "4", skills: "skills: Reading, Listening, Writing, Speaking" },
    features: {
      title: "Why Averna?",
      items: [
        { title: "Just like the real exam", body: "Computer-delivered IELTS-format mock exams for Reading, Listening, Writing and Speaking." },
        { title: "Fast feedback", body: "Your Writing and Speaking are assessed right away, and your teacher reviews the result." },
        { title: "A clear plan every day", body: "The platform finds your weak spots, prepares today's session and shows your expected band." },
        { title: "Live Speaking practice", body: "Daily 19:00–21:00 Speaking Lobby with classmates at your level plus 24/7 AI Examiner." },
      ],
    },
    difference: {
      title: "Elite teachers and a system built for results",
      subtitle: "Not a typical IELTS course — proven high-scoring teachers, longer lessons and a dedicated digital platform for every student.",
      teachersBadge: "IELTS 8.0+ · Band 9.0",
      teachersTitle: "Proven high-scoring teachers",
      teachersBody: "Every teacher holds a verified IELTS 8.0+ score, and one of our teachers holds a perfect Band 9.0.",
      lessonsBadge: "2h+ lessons",
      lessonsTitle: "More focused class time",
      lessonsBody: "Instead of 1.5 hours, every lesson runs for 2+ hours — adding up to weeks of extra guided practice over a course.",
      tableTitle: "Averna vs. a Typical Centre",
      colFeature: "Feature",
      colTypical: "Typical Centre",
      colAverna: "Averna",
      rows: [
        ["Teacher level", "Varies", "IELTS 8.0+ (one Band 9.0)"],
        ["Lesson length", "1.5 hours", "2+ hours"],
        ["AI Writing feedback", "—", "Instant, detailed"],
        ["Daily Speaking Time", "Rare", "Every day 19:00–21:00"],
        ["1-on-1 Second Teacher", "—", "Free bookable slots"],
        ["Progress tracking", "Paper / none", "Live dashboard + Band forecast"],
      ],
      moreLink: "Learn more about Averna",
    },
    desktop: {
      badge: "Windows & MacBook",
      title: "Download Averna Desktop",
      body: "Protected Exam Mode for realistic mock tests, built-in Pomodoro focus tools and one-click access to every skill.",
      winBtn: "Windows (.exe)",
      macBtn: "MacBook (.dmg)",
      allReleases: "All releases",
    },
    steps: {
      title: "How it starts",
      items: [
        { title: "Request your free lesson", body: "Leave your name and phone number — our administrator will agree a convenient time with you." },
        { title: "Find your level", body: "A free placement test shows where you are now, and we set your target band together." },
        { title: "Group and personal plan", body: "Join a group at your level and study on the platform every day." },
      ],
    },
    free: {
      title: "Your first lesson is free",
      body: "Getting to know Averna costs nothing: in the first lesson you meet your teacher, try the platform and find out your level.",
      points: ["A live lesson with a teacher", "A placement test to find your level", "A walkthrough of the platform", "No payment, no commitment"],
      cta: "Sign in to the platform",
      telegramCta: "Message on Telegram",
    },
    form: {
      title: "Book a free trial lesson",
      subtitle: "It takes less than a minute. An administrator will agree a convenient time with you.",
      name: "Your name",
      namePlaceholder: "e.g. Aziza",
      phone: "Phone number",
      time: "Convenient time",
      timeAny: "Any time",
      times: { morning: "Morning", afternoon: "Afternoon", evening: "Evening" },
      submit: "Book free lesson",
      sending: "Sending…",
      privacy: "Your details are used only to contact you.",
      successTitle: "Thank you! Your request is in",
      successBody: "An administrator will contact you soon.",
      errors: {
        invalid_name: "Please enter your name.",
        invalid_phone: "Enter the full number, e.g. +998 90 123 45 67.",
        rate_limited: "Too many attempts. Please try again a little later.",
        generic: "Could not send. Please try again a little later.",
      },
    },
    footer: { location: "Fergana, Uzbekistan · Daily 09:00–21:00", rights: "All rights reserved." },
  },
};
