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
  hero: { titleLead: string; titleAccent: string; subtitle: string; ctaPrimary: string; more: string };
  sample: { title: string; before: string; why: string; after: string; next: string; task: string };
  about: { title: string; group: string; groupBody: string; personal: string; personalBody: string; tools: string; description: string };
  stats: { students: string; tests: string; skillsValue: string; skills: string };
  features: { title: string; items: { title: string; body: string }[] };
  desktop: {
    badge: string;
    title: string;
    body: string;
    winBtn: string;
    macBtn: string;
    allReleases: string;
  };
  steps: { title: string; items: { title: string; body: string }[] };
  free: { title: string; body: string; points: string[] };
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
      titleLead: "Fargʻonada",
      titleAccent: "IELTS tayyorgarligi",
      subtitle: "Ustoz bilan darsda mashq qiling, uyda esa shaxsiy rejangiz boʻyicha davom eting. Writing va Speaking boʻyicha fikr-mulohaza keyingi mashqni tanlashga yordam beradi.",
      ctaPrimary: "Bepul darsga yozilish",
      more: "Averna haqida",
    },
    sample: {
      title: "Tahlil namunasi",
      before: "Birinchi variant",
      why: "Sotuv ulushi qanchaga oshganini aniq koʻrsating. 20% dan 35% gacha oʻsish 15 foiz punktini tashkil etadi.",
      after: "Tahrirdan soʻng",
      next: "Endi keyingi davrni ham shu usulda taqqoslang.",
      task: "Keyingi mashq",
    },
    about: {
      title: "Avernada taʼlim qanday tashkil etilgan?",
      group: "Ustoz bilan dars",
      groupBody: "Fargʻonadagi markazimizda IELTS savollarini muhokama qiling, javoblaringizni tahlil qiling va guruhingiz bilan muntazam mashq qiling.",
      personal: "Mustaqil tayyorgarlik",
      personalBody: "Darsdan keyin platformadan uy vazifalarini oching, oʻtgan xatolaringizni takrorlang va toʻrtta koʻnikma boʻyicha natijalaringizni kuzating.",
      tools: "Oʻquvchining imkoniyatlari",
      description: "Fargʻonada IELTS tayyorgarligi: ustoz bilan darslar, sinov imtihonlari va Writing hamda Speaking boʻyicha fikr-mulohaza. Birinchi dars bepul.",
    },
    stats: { students: "oʻquvchi platformada", tests: "topshirilgan mashq testi", skillsValue: "4", skills: "koʻnikma: Reading, Listening, Writing, Speaking" },
    features: {
      title: "Nega aynan Averna?",
      items: [
        { title: "Haqiqiy imtihon kabi", body: "Kompyuterda topshiriladigan IELTS formatidagi Reading, Listening, Writing va Speaking mock imtihonlari." },
        { title: "Tezkor fikr-mulohaza", body: "Writing va Speaking ishlaringiz darhol baholanadi, oʻqituvchingiz esa natijani koʻrib chiqadi." },
        { title: "Har kuni aniq reja", body: "Platforma zaif tomonlaringizni aniqlab, bugungi mashgʻulotni tayyorlaydi va kutilayotgan ballingizni koʻrsatadi." },
        { title: "Jonli Speaking amaliyoti", body: "Darajangizga mos sherik bilan suhbatlashing yoki AI Examiner bilan mashq qiling." },
      ],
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
    },
    form: {
      title: "Bepul sinov darsiga yoziling",
      subtitle: "Administrator qulay vaqtni siz bilan kelishib oladi.",
      name: "Ismingiz",
      namePlaceholder: "Masalan, Aziza",
      phone: "Telefon raqamingiz",
      time: "Qulay vaqt",
      timeAny: "Farqi yoʻq",
      times: { morning: "Ertalab", afternoon: "Kunduzi", evening: "Kechqurun" },
      submit: "Bepul darsga yozilish",
      sending: "Yuborilmoqda…",
      privacy: "Telefon raqamingiz darsni kelishish uchun kerak. Jadval, daraja va manba boʻyicha hisobotda ism va telefon raqami koʻrsatilmaydi.",
      successTitle: "Rahmat! Arizangiz qabul qilindi",
      successBody: "Administrator tez orada siz bilan bogʻlanadi.",
      errors: {
        invalid_name: "Ismingizni toʻgʻri kiriting.",
        invalid_phone: "Telefon raqamini toʻliq kiriting, masalan +998 90 123 45 67.",
        rate_limited: "Juda koʻp urinish. Birozdan soʻng qayta urinib koʻring.",
        generic: "Yuborib boʻlmadi. Birozdan soʻng qayta urinib koʻring.",
      },
    },
    footer: { location: "Fargʻona, Oʻzbekiston", rights: "Barcha huquqlar himoyalangan." },
  },
  ru: {
    langName: "Русский",
    nav: { signIn: "Войти", about: "О нас" },
    hero: {
      titleLead: "Подготовка к IELTS",
      titleAccent: "в Фергане",
      subtitle: "Занимайтесь с преподавателем в центре и продолжайте дома по личному плану. Разбор Writing и Speaking подскажет, что именно потренировать на следующем занятии.",
      ctaPrimary: "Записаться на бесплатный урок",
      more: "Об Averna",
    },
    sample: {
      title: "Пример разбора",
      before: "Первый вариант",
      why: "Покажите, насколько выросла доля продаж. Рост с 20% до 35% составляет 15 процентных пунктов.",
      after: "После правки",
      next: "Сравните долю продаж за следующий период по тому же принципу.",
      task: "Следующее задание",
    },
    about: {
      title: "Как учатся в Averna",
      group: "На занятии в центре",
      groupBody: "Вместе с преподавателем разбирайте задания IELTS, обсуждайте свои ответы и практикуйте разговорную речь в группе своего уровня.",
      personal: "Между занятиями",
      personalBody: "На платформе вы найдёте домашнее задание, вернётесь к прошлым ошибкам и сможете отследить прогресс по каждому из четырёх навыков.",
      tools: "Возможности для учеников",
      description: "Подготовка к IELTS в Фергане: занятия с преподавателем, пробные экзамены и разбор Writing и Speaking. Первый урок бесплатно.",
    },
    stats: { students: "учеников на платформе", tests: "пройденных тренировочных тестов", skillsValue: "4", skills: "навыка: Reading, Listening, Writing, Speaking" },
    features: {
      title: "Почему Averna?",
      items: [
        { title: "Как на настоящем экзамене", body: "Пробные экзамены по Reading, Listening, Writing и Speaking в компьютерном формате IELTS." },
        { title: "Быстрая обратная связь", body: "Ваши Writing и Speaking оцениваются сразу, а преподаватель проверяет результат." },
        { title: "Понятный план на каждый день", body: "Платформа находит слабые места, готовит занятие на сегодня и показывает ожидаемый балл." },
        { title: "Живая практика Speaking", body: "Тренируйте устную речь с партнёром своего уровня или отвечайте на вопросы AI Examiner." },
      ],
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
    },
    form: {
      title: "Запишитесь на бесплатный пробный урок",
      subtitle: "Администратор согласует с вами удобное время.",
      name: "Ваше имя",
      namePlaceholder: "Например, Азиза",
      phone: "Номер телефона",
      time: "Удобное время",
      timeAny: "Не важно",
      times: { morning: "Утром", afternoon: "Днём", evening: "Вечером" },
      submit: "Записаться на бесплатный урок",
      sending: "Отправляем…",
      privacy: "Телефон нужен для согласования урока. В отчётах по расписанию, уровню и источнику заявки нет имён и телефонов.",
      successTitle: "Спасибо! Заявка принята",
      successBody: "Администратор скоро свяжется с вами.",
      errors: {
        invalid_name: "Пожалуйста, укажите имя.",
        invalid_phone: "Введите номер полностью, например +998 90 123 45 67.",
        rate_limited: "Слишком много попыток. Попробуйте немного позже.",
        generic: "Не удалось отправить. Попробуйте немного позже.",
      },
    },
    footer: { location: "Фергана, Узбекистан", rights: "Все права защищены." },
  },
  en: {
    langName: "English",
    nav: { signIn: "Sign in", about: "About" },
    hero: {
      titleLead: "IELTS preparation",
      titleAccent: "in Fergana",
      subtitle: "Learn with a teacher in class and keep practising at home with a personal plan. Feedback on your Writing and Speaking helps you decide what to work on next.",
      ctaPrimary: "Book a free lesson",
      more: "About Averna",
    },
    sample: {
      title: "Sample feedback",
      before: "First draft",
      why: "Show the size of the change. A rise from 20% to 35% is an increase of 15 percentage points.",
      after: "Revised version",
      next: "Try the same comparison for the next period.",
      task: "Next task",
    },
    about: {
      title: "How learning works at Averna",
      group: "In the classroom",
      groupBody: "Work through IELTS tasks with a teacher, discuss your answers and practise speaking with classmates at your level at our centre in Fergana.",
      personal: "Between lessons",
      personalBody: "Open your homework, revisit past mistakes and follow your progress in all four skills on the Averna platform.",
      tools: "Tools for your studies",
      description: "Prepare for IELTS in Fergana with guided lessons, mock exams and feedback on Writing and Speaking. Your first lesson is free.",
    },
    stats: { students: "students on the platform", tests: "practice tests completed", skillsValue: "4", skills: "skills: Reading, Listening, Writing, Speaking" },
    features: {
      title: "Why Averna?",
      items: [
        { title: "Just like the real exam", body: "Computer-delivered IELTS-format mock exams for Reading, Listening, Writing and Speaking." },
        { title: "Fast feedback", body: "Your Writing and Speaking are assessed right away, and your teacher reviews the result." },
        { title: "A clear plan every day", body: "The platform finds your weak spots, prepares today's session and shows your expected band." },
        { title: "Live Speaking practice", body: "Speak with a classmate at your level or practise answering questions with the AI Examiner." },
      ],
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
    },
    form: {
      title: "Book a free trial lesson",
      subtitle: "An administrator will agree a convenient time with you.",
      name: "Your name",
      namePlaceholder: "e.g. Aziza",
      phone: "Phone number",
      time: "Convenient time",
      timeAny: "Any time",
      times: { morning: "Morning", afternoon: "Afternoon", evening: "Evening" },
      submit: "Book free lesson",
      sending: "Sending…",
      privacy: "We use your number to arrange your lesson. Reports on schedules, levels and referral sources exclude names and phone numbers.",
      successTitle: "Thank you! Your request is in",
      successBody: "An administrator will contact you soon.",
      errors: {
        invalid_name: "Please enter your name.",
        invalid_phone: "Enter the full number, e.g. +998 90 123 45 67.",
        rate_limited: "Too many attempts. Please try again a little later.",
        generic: "Could not send. Please try again a little later.",
      },
    },
    footer: { location: "Fergana, Uzbekistan", rights: "All rights reserved." },
  },
};
