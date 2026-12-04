import { isLandingLang, LANDING_LANG_COOKIE, type LandingLang } from "@/lib/landing-lang";

/** Reads the saved UZ / RU / EN cookie on the client (safe fallback to "en"). */
export function readClientLang(fallback: LandingLang = "en"): LandingLang {
  if (typeof document === "undefined") return fallback;
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${LANDING_LANG_COOKIE}=([^;]+)`));
  if (m && isLandingLang(m[1])) return m[1];
  const htmlLang = document.documentElement.lang?.slice(0, 2).toLowerCase();
  return isLandingLang(htmlLang) ? htmlLang : fallback;
}

export function writeClientLang(lang: LandingLang) {
  if (typeof document === "undefined") return;
  document.cookie = `${LANDING_LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = lang;
}

export const ABOUT_COPY: Record<
  LandingLang,
  {
    getStarted: string;
    heroLead: string;
    heroAccent: string;
    heroTail: string;
    heroSubtitle: string;
    teachersTitle: string;
    teachersBody: string;
    teachersPoints: [string, string, string];
    lessonsTitle: string;
    lessonsBody: string;
    typicalLabel: string;
    avernaLabel: string;
    perLesson: string;
    lessonsFootnote: string;
    tableTitle: string;
    colFeature: string;
    colTypical: string;
    colAverna: string;
    rows: [string, string, string][];
    moreTitle: string;
    cards: { title: string; text: string }[];
    ctaTitle: string;
    ctaBody: string;
    ctaPrimary: string;
    ctaSecondary: string;
  }
> = {
  uz: {
    getStarted: "Boshlash",
    heroLead: "Nega",
    heroAccent: "Averna",
    heroTail: "boshqacha?",
    heroSubtitle:
      "Biz oddiy IELTS kursi emasmiz. Oʻquvchilarimiz maqsadli balliga tezroq yetishining aniq sabablari.",
    teachersTitle: "Kuchli ustozlar",
    teachersBody:
      "Har bir oʻqituvchimiz oʻzi yuqori ball olgan amaliyotchi. Biz bu yoʻlni bosib oʻtmagan ustozlarni ishga olmaymiz.",
    teachersPoints: [
      "Barcha ustozlar rasmiy IELTS 8.0+ natijaga ega",
      "Ustozlarimizdan biri mukammal Band 9.0 sohibi",
      "Faqat sertifikat emas, balki koʻp yillik oʻqitish tajribasi",
    ],
    lessonsTitle: "Uzunroq darslar",
    lessonsBody: "Sinfda koʻproq vaqt — koʻproq amaliyot, koʻproq fikr-mulohaza va tezroq oʻsish.",
    typicalLabel: "Oddiy markazlar",
    avernaLabel: "Avernada",
    perLesson: "har bir dars",
    lessonsFootnote: "Har darsda +30 daqiqa qoʻshimcha fokuslangan mashgʻulot — kurs davomida haftalab qoʻshimcha amaliyot.",
    tableTitle: "Averna va oddiy markaz",
    colFeature: "Imkoniyat",
    colTypical: "Oddiy markaz",
    colAverna: "Averna",
    rows: [
      ["Ustoz darajasi", "Turli xil", "IELTS 8.0+ (biri 9.0)"],
      ["Dars vaqti", "1.5 soat", "2+ soat"],
      ["AI Writing tekshiruvi", "—", "Bir zumda va batafsil"],
      ["Kunlik Speaking", "Kamdan-kam", "Har kuni 19:00–21:00"],
      ["1-on-1 ikkinchi ustoz", "—", "Bepul band qilinadigan slotlar"],
      ["Natijalar tahlili", "Qogʻozda / yoʻq", "Jonli panel + Learning DNA"],
      ["Davomat jurnali", "Qoʻlda", "Raqamli va shaffof"],
      ["Motivatsiya va sovgʻalar", "—", "Ballar, darajalar, mukofotlar"],
    ],
    moreTitle: "Va yana koʻplab imkoniyatlar",
    cards: [
      { title: "AI tezkor tahlil", text: "Insholaringiz va nutqingiz boʻyicha darhol xulosa hamda 24/7 shaxsiy Averna AI." },
      { title: "Haqiqiy Speaking amaliyoti", text: "Har kungi jonli Speaking Lobby, AI Examiner va talaffuz tahlili." },
      { title: "Kichik va aniq guruhlar", text: "Beginner darajasidan IELTS 7.5+ gacha — har bir dars aynan sizning darajangizga mos." },
      { title: "Sogʻlom raqobat va mukofotlar", text: "Reytinglar, darajalar va real mukofotlar har kuni qaytib oʻqishga undaydi." },
      { title: "Toʻliq shaffoflik", text: "Dars jadvali, davomat, baholar va uy vazifalari — barchasi bitta joyda." },
      { title: "Haqiqiy Mock IELTS imtihonlari", text: "Kompyuter formatidagi toʻliq sinov testlari va real ball prognozi." },
    ],
    ctaTitle: "Maqsadli ballingizga tayyormisiz?",
    ctaBody: "Bepul birinchi darsga yoziling va Band 8.0+ ustozlar bilan tayyorgarlikni boshlang.",
    ctaPrimary: "Bepul darsga yozilish",
    ctaSecondary: "Bosh sahifaga",
  },
  ru: {
    getStarted: "Войти",
    heroLead: "Почему",
    heroAccent: "Averna",
    heroTail: "отличается",
    heroSubtitle:
      "Мы не обычный IELTS-центр. Вот что отличает Averna Learning Centre и помогает ученикам быстрее выходить на целевой балл.",
    teachersTitle: "Сильные преподаватели",
    teachersBody:
      "Каждый наш преподаватель сам прошёл путь до высокого балла. Мы берём в команду только проверенных практиков.",
    teachersPoints: [
      "Все преподаватели имеют подтверждённый IELTS 8.0+",
      "Один из наших преподавателей — обладатель Band 9.0",
      "Годы реального опыта преподавания, а не просто сертификат",
    ],
    lessonsTitle: "Более длинные уроки",
    lessonsBody: "Больше времени в классе — больше живой практики, обратной связи и быстрее результат.",
    typicalLabel: "Обычные центры",
    avernaLabel: "В Averna",
    perLesson: "за урок",
    lessonsFootnote: "+30 минут дополнительной практики на каждом занятии — за курс это складывается в недели учёбы.",
    tableTitle: "Averna и обычный центр",
    colFeature: "Критерий",
    colTypical: "Обычный центр",
    colAverna: "Averna",
    rows: [
      ["Уровень преподавателей", "Разный", "IELTS 8.0+ (один 9.0)"],
      ["Длительность урока", "1.5 часа", "2+ часа"],
      ["AI-проверка Writing", "—", "Мгновенная, подробная"],
      ["Ежедневный Speaking", "Редко", "Каждый день 19:00–21:00"],
      ["1-on-1 второй учитель", "—", "Бесплатная запись на слоты"],
      ["Контроль прогресса", "На бумаге / нет", "Живой дашборд + Learning DNA"],
      ["Журнал посещаемости", "Вручную", "Цифровой и прозрачный"],
      ["Мотивация и призы", "—", "Баллы, уровни и награды"],
    ],
    moreTitle: "И это ещё не всё",
    cards: [
      { title: "Мгновенный AI-разбор", text: "Анализ эссе (Essay X-Ray) и речи, плюс круглосуточный личный Averna AI." },
      { title: "Живая практика Speaking", text: "Вечерний Speaking Lobby, AI Examiner и проверка произношения." },
      { title: "Небольшие группы по уровню", text: "От Beginner до IELTS 7.5+ — программа точно попадает в ваш уровень." },
      { title: "Здоровая мотивация и призы", text: "Рейтинги, уровни и реальные награды помогают заниматься стабильно." },
      { title: "Полная прозрачность", text: "Расписание, посещаемость, оценки и домашние задания всегда под рукой." },
      { title: "Реальные Mock IELTS", text: "Компьютерные пробные экзамены по времени с честным прогнозом Band." },
    ],
    ctaTitle: "Готовы выйти на целевой балл?",
    ctaBody: "Запишитесь на бесплатный первый урок и попробуйте платформу вместе с преподавателями Band 8.0+.",
    ctaPrimary: "Записаться на бесплатный урок",
    ctaSecondary: "На главную",
  },
  en: {
    getStarted: "Sign in",
    heroLead: "Why",
    heroAccent: "Averna",
    heroTail: "is Different",
    heroSubtitle:
      "We're not a typical IELTS centre. Here's what sets Averna Learning Centre apart and why our students reach their target band faster.",
    teachersTitle: "Elite Teachers",
    teachersBody:
      "Every single one of our teachers is a proven high-scorer. We don't hire anyone who hasn't walked the path themselves.",
    teachersPoints: [
      "All teachers score IELTS 8.0+ — real, verified results",
      "One of our teachers holds a perfect Band 9.0",
      "Years of real teaching experience, not just high scores",
    ],
    lessonsTitle: "Longer Lessons",
    lessonsBody: "More time in class means more practice, more feedback, and faster progress.",
    typicalLabel: "Typical centres",
    avernaLabel: "At Averna",
    perLesson: "per lesson",
    lessonsFootnote: "That's 30+ extra minutes of focused learning every single lesson — weeks of extra study over a course.",
    tableTitle: "Averna vs. a Typical Centre",
    colFeature: "Feature",
    colTypical: "Typical Centre",
    colAverna: "Averna",
    rows: [
      ["Teacher level", "Varies", "IELTS 8.0+ (one 9.0)"],
      ["Lesson length", "1.5 hours", "2+ hours"],
      ["AI Writing feedback", "—", "Instant, detailed"],
      ["Daily Speaking Time", "Rare", "Every day 19:00–21:00"],
      ["1-on-1 Second Teacher", "—", "Free bookable slots"],
      ["Progress tracking", "Paper / none", "Live dashboard + Learning DNA"],
      ["Attendance journal", "Manual", "Digital, transparent"],
      ["Motivation & rewards", "—", "Points, levels, prizes"],
    ],
    moreTitle: "And so much more",
    cards: [
      { title: "AI-Powered Feedback", text: "Instant essay X-Ray and speaking band feedback, plus a 24/7 personal Averna AI tutor." },
      { title: "Real Speaking Practice", text: "Daily evening Speaking Lobby, AI Examiner and pronunciation scoring." },
      { title: "Small, Focused Groups", text: "Grouped by level (Beginner to IELTS 7.5+) so every lesson matches where you are." },
      { title: "Healthy Motivation & Prizes", text: "Rankings, levels, streaks and real rewards keep you coming back daily." },
      { title: "Full Transparency", text: "Your schedule, attendance, grades and homework — all visible in one place." },
      { title: "Realistic Mock IELTS", text: "Timed computer-delivered mock tests with an honest band forecast." },
    ],
    ctaTitle: "Ready to reach your target band?",
    ctaBody: "Book your free first lesson and study with Band 8.0+ teachers on a platform built for daily progress.",
    ctaPrimary: "Book free first lesson",
    ctaSecondary: "Back to Home",
  },
};

export const AUTH_COPY: Record<
  LandingLang,
  {
    signInSubtitle: string;
    signInTitle: string;
    signInDesc: string;
    emailOrUser: string;
    emailPlaceholder: string;
    password: string;
    forgotPassword: string;
    confirmEmailLink: string;
    signInBtn: string;
    signingIn: string;
    passwordChanged: string;
    invalidCreds: string;
    genericError: string;
    noAccount: string;
    signUpLink: string;
    backHome: string;
    signUpSubtitle: string;
    signUpTitle: string;
    signUpDesc: string;
    fullName: string;
    namePlaceholder: string;
    username: string;
    usernameHint: string;
    email: string;
    passwordPlaceholder: string;
    goalLabel: string;
    goalPlaceholder: string;
    goalHint: string;
    createBtn: string;
    creatingBtn: string;
    createdSuccess: string;
    haveAccount: string;
    signInLink: string;
    passwordMinError: string;
    goalRequiredError: string;
  }
> = {
  uz: {
    signInSubtitle: "Xush kelibsiz! Davom etish uchun hisobingizga kiring.",
    signInTitle: "Kirish",
    signInDesc: "Platformaga kirish uchun maʼlumotlaringizni kiriting",
    emailOrUser: "Email yoki username",
    emailPlaceholder: "you@gmail.com yoki @username",
    password: "Parol",
    forgotPassword: "Parolni unutdingizmi?",
    confirmEmailLink: "Emailni tasdiqlash / qayta yuborish",
    signInBtn: "Kirish",
    signingIn: "Kirilmoqda…",
    passwordChanged: "Parolingiz yangilandi. Yangi parol bilan kiring.",
    invalidCreds: "Email / username yoki parol notoʻgʻri. Agar email tasdiqlash yoqilgan boʻlsa, avval emailingizni tasdiqlang.",
    genericError: "Xatolik yuz berdi. Qayta urinib koʻring.",
    noAccount: "Hisobingiz yoʻqmi?",
    signUpLink: "Roʻyxatdan oʻtish",
    backHome: "← Bosh sahifaga",
    signUpSubtitle: "Bugunoq IELTS tayyorgarligini boshlang!",
    signUpTitle: "Hisob yaratish",
    signUpDesc: "Averna platformasida shaxsiy mashgʻulotlarni boshlang",
    fullName: "Toʻliq ismingiz",
    namePlaceholder: "Aziza Karimova",
    username: "Username",
    usernameHint: "Email oʻrniga shu username bilan kirishingiz mumkin.",
    email: "Email",
    passwordPlaceholder: "Kamida 8 ta belgi",
    goalLabel: "Ingliz tilini nima maqsadda oʻrganyapsiz?",
    goalPlaceholder: "Maqsadingizni tanlang",
    goalHint: "Bu oʻquv rejangizni sizga moslashtirishga yordam beradi",
    createBtn: "Hisob yaratish",
    creatingBtn: "Yaratilmoqda…",
    createdSuccess: "Hisob yaratildi! Kirish sahifasiga yoʻnaltirilmoqda…",
    haveAccount: "Allaqachon hisobingiz bormi?",
    signInLink: "Kirish",
    passwordMinError: "Parol kamida 8 ta belgidan iborat boʻlishi kerak",
    goalRequiredError: "Iltimos, maqsadingizni tanlang",
  },
  ru: {
    signInSubtitle: "С возвращением! Войдите, чтобы продолжить обучение.",
    signInTitle: "Вход",
    signInDesc: "Введите данные для входа в личный кабинет",
    emailOrUser: "Email или username",
    emailPlaceholder: "you@gmail.com или @username",
    password: "Пароль",
    forgotPassword: "Забыли пароль?",
    confirmEmailLink: "Подтвердить email / отправить ссылку повторно",
    signInBtn: "Войти",
    signingIn: "Выполняется вход…",
    passwordChanged: "Пароль успешно изменён. Войдите с новым паролем.",
    invalidCreds: "Проверьте email / username и пароль. Если требуется подтверждение почты, подтвердите email.",
    genericError: "Произошла ошибка. Попробуйте ещё раз.",
    noAccount: "Нет аккаунта?",
    signUpLink: "Регистрация",
    backHome: "← На главную",
    signUpSubtitle: "Начните путь к целевому IELTS уже сегодня!",
    signUpTitle: "Создать аккаунт",
    signUpDesc: "Персональная подготовка к IELTS на платформе Averna",
    fullName: "Имя и фамилия",
    namePlaceholder: "Азиза Каримова",
    username: "Username",
    usernameHint: "Можно использовать для входа вместо email.",
    email: "Email",
    passwordPlaceholder: "Минимум 8 символов",
    goalLabel: "Зачем вы учите английский?",
    goalPlaceholder: "Выберите цель",
    goalHint: "Поможет настроить рекомендации и план занятий",
    createBtn: "Создать аккаунт",
    creatingBtn: "Создаём аккаунт…",
    createdSuccess: "Аккаунт создан! Перенаправляем на вход…",
    haveAccount: "Уже есть аккаунт?",
    signInLink: "Войти",
    passwordMinError: "Пароль должен быть не короче 8 символов",
    goalRequiredError: "Пожалуйста, выберите вашу цель",
  },
  en: {
    signInSubtitle: "Welcome back! Sign in to continue.",
    signInTitle: "Sign In",
    signInDesc: "Enter your credentials to access your account",
    emailOrUser: "Email or username",
    emailPlaceholder: "you@gmail.com or @username",
    password: "Password",
    forgotPassword: "Forgot password?",
    confirmEmailLink: "Confirm email / resend link",
    signInBtn: "Sign In",
    signingIn: "Signing in…",
    passwordChanged: "Your password was changed. Sign in with the new password.",
    invalidCreds: "Check your email / username and password. If email confirmation is enabled, confirm your email first.",
    genericError: "Something went wrong. Please try again.",
    noAccount: "Don't have an account?",
    signUpLink: "Sign up",
    backHome: "← Back to home",
    signUpSubtitle: "Start your IELTS journey today!",
    signUpTitle: "Create Account",
    signUpDesc: "Build your IELTS practice with Averna",
    fullName: "Full Name",
    namePlaceholder: "John Smith",
    username: "Username",
    usernameHint: "You can sign in with it instead of your email.",
    email: "Email",
    passwordPlaceholder: "Min. 8 characters",
    goalLabel: "Why are you learning English?",
    goalPlaceholder: "Select your goal",
    goalHint: "This helps us personalize your learning experience",
    createBtn: "Create Account",
    creatingBtn: "Creating account…",
    createdSuccess: "Account created! Redirecting to sign in…",
    haveAccount: "Already have an account?",
    signInLink: "Sign in",
    passwordMinError: "Password must be at least 8 characters",
    goalRequiredError: "Please select your learning goal",
  },
};
