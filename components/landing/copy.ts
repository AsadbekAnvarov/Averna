/**
 * Home page copy in Uzbek (default), Russian and English.
 * Plain module: used by the server page and the client form alike.
 * Uzbek Latin uses ʻ (U+02BB) for oʻ/gʻ and ʼ (U+02BC) for the tutuq belgisi.
 */

export const LANDING_LANGS = ["uz", "ru", "en"] as const;
export type LandingLang = (typeof LANDING_LANGS)[number];
export const LANDING_LANG_COOKIE = "averna_lang";

export function isLandingLang(v: unknown): v is LandingLang {
  return typeof v === "string" && (LANDING_LANGS as readonly string[]).includes(v);
}

/** Saved choice first, then the browser's languages, then Uzbek. */
export function pickLandingLang(cookie: string | undefined, acceptLanguage: string | null): LandingLang {
  if (isLandingLang(cookie)) return cookie;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLandingLang(code)) return code;
  }
  return "uz";
}

export interface LandingCopy {
  langName: string;
  nav: { signIn: string; about: string };
  hero: { eyebrow: string; titleLead: string; titleAccent: string; titleTail: string; subtitle: string; ctaPrimary: string; ctaSecondary: string };
  stats: { students: string; tests: string; skillsValue: string; skills: string };
  features: { title: string; items: { title: string; body: string }[] };
  steps: { title: string; items: { title: string; body: string }[] };
  free: { title: string; body: string; points: string[]; cta: string };
  /** Trial request form — kept for later, not shown on the page for now. */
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
  footer: { rights: string };
}

export const LANDING_COPY: Record<LandingLang, LandingCopy> = {
  uz: {
    langName: "Oʻzbekcha",
    nav: { signIn: "Kirish", about: "Biz haqimizda" },
    hero: {
      eyebrow: "IELTS tayyorlov markazi",
      titleLead: "IELTS imtihoniga",
      titleAccent: "ishonch bilan",
      titleTail: "tayyorlaning",
      subtitle:
        "Haqiqiy imtihon formatidagi mashqlar, Writing va Speaking boʻyicha tezkor fikr-mulohaza, oʻqituvchi nazorati va har kuni aniq reja — barchasi bitta platformada.",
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
        { title: "Jonli Speaking amaliyoti", body: "Darajangizga mos sherik bilan suhbatlashing va nutqingizni qulay muhitda mashq qiling." },
      ],
    },
    steps: {
      title: "Qanday boshlanadi?",
      items: [
        { title: "Markazga keling", body: "Averna oʻquv markaziga tashrif buyuring — administrator sizni bepul birinchi darsga yozib qoʻyadi." },
        { title: "Darajangizni aniqlang", body: "Kirish testi orqali hozirgi darajangiz va maqsadingizni belgilaymiz." },
        { title: "Guruh va shaxsiy reja", body: "Darajangizga mos guruhga qoʻshilasiz va platformada har kuni oʻqiysiz." },
      ],
    },
    free: {
      title: "Birinchi dars — bepul",
      body: "Averna bilan tanishish hech narsaga majburlamaydi: birinchi darsda oʻqituvchi bilan tanishasiz, platformani sinab koʻrasiz va oʻz darajangizni bilib olasiz.",
      points: ["Oʻqituvchi bilan jonli dars", "Darajangizni aniqlovchi kirish testi", "Platformadan foydalanishni koʻrsatib beramiz", "Hech qanday toʻlov va majburiyat yoʻq"],
      cta: "Platformaga kirish",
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
      submit: "Ariza yuborish",
      sending: "Yuborilmoqda…",
      privacy: "Maʼlumotlaringiz faqat siz bilan bogʻlanish uchun ishlatiladi.",
      successTitle: "Rahmat! Arizangiz qabul qilindi",
      successBody: "Tez orada siz bilan bogʻlanamiz.",
      errors: {
        invalid_name: "Ismingizni toʻgʻri kiriting.",
        invalid_phone: "Telefon raqamini toʻliq kiriting, masalan +998 90 123 45 67.",
        rate_limited: "Juda koʻp urinish. Birozdan soʻng qayta urinib koʻring.",
        generic: "Yuborib boʻlmadi. Birozdan soʻng qayta urinib koʻring.",
      },
    },
    footer: { rights: "Barcha huquqlar himoyalangan." },
  },
  ru: {
    langName: "Русский",
    nav: { signIn: "Войти", about: "О нас" },
    hero: {
      eyebrow: "Центр подготовки к IELTS",
      titleLead: "Готовьтесь к IELTS",
      titleAccent: "уверенно",
      titleTail: "",
      subtitle:
        "Задания в формате настоящего экзамена, быстрая обратная связь по Writing и Speaking, контроль преподавателя и понятный план на каждый день — всё на одной платформе.",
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
        { title: "Живая практика Speaking", body: "Разговаривайте с партнёром вашего уровня и тренируйте речь в комфортной обстановке." },
      ],
    },
    steps: {
      title: "Как начать?",
      items: [
        { title: "Приходите в центр", body: "Загляните в учебный центр Averna — администратор запишет вас на бесплатный первый урок." },
        { title: "Определите уровень", body: "Вступительный тест покажет ваш текущий уровень, и мы вместе поставим цель." },
        { title: "Группа и личный план", body: "Вы попадёте в группу своего уровня и будете заниматься на платформе каждый день." },
      ],
    },
    free: {
      title: "Первый урок — бесплатно",
      body: "Знакомство с Averna ни к чему не обязывает: на первом уроке вы познакомитесь с преподавателем, попробуете платформу и узнаете свой уровень.",
      points: ["Живой урок с преподавателем", "Вступительный тест на уровень", "Покажем, как пользоваться платформой", "Никакой оплаты и обязательств"],
      cta: "Войти на платформу",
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
      submit: "Отправить заявку",
      sending: "Отправляем…",
      privacy: "Ваши данные используются только для того, чтобы связаться с вами.",
      successTitle: "Спасибо! Заявка принята",
      successBody: "Мы скоро с вами свяжемся.",
      errors: {
        invalid_name: "Пожалуйста, укажите имя.",
        invalid_phone: "Введите номер полностью, например +998 90 123 45 67.",
        rate_limited: "Слишком много попыток. Попробуйте немного позже.",
        generic: "Не удалось отправить. Попробуйте немного позже.",
      },
    },
    footer: { rights: "Все права защищены." },
  },
  en: {
    langName: "English",
    nav: { signIn: "Sign in", about: "About" },
    hero: {
      eyebrow: "IELTS preparation centre",
      titleLead: "Prepare for IELTS",
      titleAccent: "with confidence",
      titleTail: "",
      subtitle:
        "Practice in the real exam format, fast feedback on Writing and Speaking, teacher review and a clear plan for every day — all on one platform.",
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
        { title: "Live Speaking practice", body: "Talk with a partner at your level and practise speaking in a comfortable setting." },
      ],
    },
    steps: {
      title: "How it starts",
      items: [
        { title: "Visit the centre", body: "Drop by the Averna learning centre — an administrator will book your free first lesson." },
        { title: "Find your level", body: "A placement test shows where you are now, and we set your goal together." },
        { title: "Group and personal plan", body: "Join a group at your level and study on the platform every day." },
      ],
    },
    free: {
      title: "Your first lesson is free",
      body: "Getting to know Averna costs nothing: in the first lesson you meet your teacher, try the platform and find out your level.",
      points: ["A live lesson with a teacher", "A placement test to find your level", "A walkthrough of the platform", "No payment, no commitment"],
      cta: "Sign in to the platform",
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
      submit: "Send request",
      sending: "Sending…",
      privacy: "Your details are used only to contact you.",
      successTitle: "Thank you! Your request is in",
      successBody: "We will contact you soon.",
      errors: {
        invalid_name: "Please enter your name.",
        invalid_phone: "Enter the full number, e.g. +998 90 123 45 67.",
        rate_limited: "Too many attempts. Please try again a little later.",
        generic: "Could not send. Please try again a little later.",
      },
    },
    footer: { rights: "All rights reserved." },
  },
};
