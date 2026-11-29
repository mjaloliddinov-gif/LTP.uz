"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export const LANGS = [
  { code: "uz", label: "O‘zbekcha" },
  { code: "uz-Cyrl", label: "Ўзбекча" },
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
] as const;

export type Lang = (typeof LANGS)[number]["code"];

const uz = {
  tagline: "Sinfda o‘ynaladigan bilim o‘yini",
  joinTitle: "O‘yinga qo‘shilish",
  codePlaceholder: "O‘yin kodi",
  nicknamePlaceholder: "Ismingiz",
  chooseAvatar: "Zukkoingizni tanlang",
  join: "Qo‘shilish",
  teacherLogin: "O‘qituvchi sifatida kirish",
  email: "Email",
  password: "Parol",
  signIn: "Kirish",
  signUp: "Ro‘yxatdan o‘tish",
  noAccount: "Hisobingiz yo‘qmi?",
  haveAccount: "Hisobingiz bormi?",
  checkEmail: "Emailingizga tasdiqlash xati yuborildi. Xatdagi havolani bosing, so‘ng shu sahifaga qaytib, email va parolingiz bilan kiring.",
  signOut: "Chiqish",
  mySets: "Savollar to‘plamlarim",
  newSet: "Yangi to‘plam",
  setTitle: "To‘plam nomi",
  description: "Tavsif",
  create: "Yaratish",
  save: "Saqlash",
  saved: "Saqlandi",
  delete: "O‘chirish",
  edit: "Tahrirlash",
  host: "O‘yinni boshlash",
  questions: "Savollar",
  addQuestion: "Savol qo‘shish",
  questionText: "Savol matni",
  choice: "Javob",
  correct: "To‘g‘ri",
  addChoice: "Javob qo‘shish",
  timeLimit: "Vaqt (soniya)",
  imageUrl: "Rasm havolasi (ixtiyoriy)",
  empty: "Hali hech narsa yo‘q.",
  back: "Orqaga",
  chooseMode: "O‘yin rejimini tanlang",
  goal: "Maqsad",
  duration: "Davomiyligi (daqiqa, ixtiyoriy)",
  createGame: "O‘yin yaratish",
  joinAt: "Qo‘shilish manzili",
  gameCode: "O‘yin kodi",
  players: "O‘yinchilar",
  waitingPlayers: "O‘quvchilar qo‘shilishini kuting…",
  start: "Boshlash",
  end: "Tugatish",
  leaderboard: "Reyting",
  gameOver: "O‘yin tugadi",
  winner: "G‘olib",
  draw: "Durang",
  waitingStart: "O‘qituvchi o‘yinni boshlashini kuting…",
  youAre: "Siz",
  rightAnswer: "To‘g‘ri!",
  wrongAnswer: "Noto‘g‘ri",
  correctWas: "To‘g‘ri javob",
  next: "Keyingi savol",
  score: "Ball",
  coins: "Tanga",
  steps: "Qadam",
  bricks: "G‘isht",
  streak: "Ketma-ket",
  buyStall: "Do‘kon ochish",
  stalls: "Do‘konlar",
  price: "Narxi",
  teamA: "Ko‘k jamoa",
  teamB: "Qizil jamoa",
  yourTeam: "Sizning jamoangiz",
  playAgain: "Yana o‘ynash",
  timeLeft: "Qolgan vaqt",
  karvonName: "Karvon",
  karvonDesc: "Har to‘g‘ri javob tuyangizni Ipak yo‘li bo‘ylab oldinga yuritadi. Kim birinchi Samarqandga yetsa, g‘olib!",
  bozorName: "Bozor",
  bozorDesc: "To‘g‘ri javoblar uchun tanga yig‘ing, do‘kon oching va daromadingizni oshiring.",
  qalaName: "Qal’a",
  qalaDesc: "Sinf ikki jamoaga bo‘linadi. To‘g‘ri javoblar bilan o‘z qal’angizni birinchi bo‘lib quring!",
  err_game_not_found: "Bunday kodli o‘yin topilmadi.",
  err_nickname_taken: "Bu ism band. Boshqa ism tanlang.",
  err_game_full: "O‘yin to‘lgan.",
  err_bad_nickname: "Ismni to‘g‘ri kiriting.",
  err_set_empty: "Avval to‘plamga savol qo‘shing.",
  err_not_enough_coins: "Tanga yetarli emas.",
  err_max_upgrades: "Hamma do‘konlar ochilgan.",
  err_generic: "Xatolik yuz berdi. Qayta urinib ko‘ring.",
  err_config: "Supabase sozlanmagan. .env.local faylini to‘ldiring.",
};

export type Dict = typeof uz;

const ru: Dict = {
  tagline: "Познавательная игра для класса",
  joinTitle: "Присоединиться к игре",
  codePlaceholder: "Код игры",
  nicknamePlaceholder: "Ваше имя",
  chooseAvatar: "Выберите своего Зукко",
  join: "Войти в игру",
  teacherLogin: "Войти как учитель",
  email: "Email",
  password: "Пароль",
  signIn: "Войти",
  signUp: "Регистрация",
  noAccount: "Нет аккаунта?",
  haveAccount: "Уже есть аккаунт?",
  checkEmail: "Письмо с подтверждением отправлено на почту. Нажмите ссылку в письме, затем вернитесь сюда и войдите с email и паролем.",
  signOut: "Выйти",
  mySets: "Мои наборы вопросов",
  newSet: "Новый набор",
  setTitle: "Название набора",
  description: "Описание",
  create: "Создать",
  save: "Сохранить",
  saved: "Сохранено",
  delete: "Удалить",
  edit: "Редактировать",
  host: "Начать игру",
  questions: "Вопросы",
  addQuestion: "Добавить вопрос",
  questionText: "Текст вопроса",
  choice: "Ответ",
  correct: "Верный",
  addChoice: "Добавить ответ",
  timeLimit: "Время (сек)",
  imageUrl: "Ссылка на картинку (необязательно)",
  empty: "Пока ничего нет.",
  back: "Назад",
  chooseMode: "Выберите режим игры",
  goal: "Цель",
  duration: "Длительность (мин, необязательно)",
  createGame: "Создать игру",
  joinAt: "Адрес для входа",
  gameCode: "Код игры",
  players: "Игроки",
  waitingPlayers: "Ждём, пока ученики присоединятся…",
  start: "Начать",
  end: "Завершить",
  leaderboard: "Рейтинг",
  gameOver: "Игра окончена",
  winner: "Победитель",
  draw: "Ничья",
  waitingStart: "Ждём, когда учитель начнёт игру…",
  youAre: "Вы",
  rightAnswer: "Верно!",
  wrongAnswer: "Неверно",
  correctWas: "Правильный ответ",
  next: "Следующий вопрос",
  score: "Очки",
  coins: "Монеты",
  steps: "Шаги",
  bricks: "Кирпичи",
  streak: "Серия",
  buyStall: "Открыть лавку",
  stalls: "Лавки",
  price: "Цена",
  teamA: "Синяя команда",
  teamB: "Красная команда",
  yourTeam: "Ваша команда",
  playAgain: "Играть снова",
  timeLeft: "Осталось времени",
  karvonName: "Караван",
  karvonDesc: "Каждый верный ответ продвигает вашего верблюда по Шёлковому пути. Кто первым дойдёт до Самарканда, тот победил!",
  bozorName: "Базар",
  bozorDesc: "Собирайте монеты за верные ответы, открывайте лавки и увеличивайте доход.",
  qalaName: "Крепость",
  qalaDesc: "Класс делится на две команды. Постройте свою крепость первыми с помощью верных ответов!",
  err_game_not_found: "Игра с таким кодом не найдена.",
  err_nickname_taken: "Это имя занято. Выберите другое.",
  err_game_full: "Игра заполнена.",
  err_bad_nickname: "Введите корректное имя.",
  err_set_empty: "Сначала добавьте вопросы в набор.",
  err_not_enough_coins: "Недостаточно монет.",
  err_max_upgrades: "Все лавки уже открыты.",
  err_generic: "Произошла ошибка. Попробуйте ещё раз.",
  err_config: "Supabase не настроен. Заполните файл .env.local.",
};

const en: Dict = {
  tagline: "A knowledge game for the classroom",
  joinTitle: "Join a game",
  codePlaceholder: "Game code",
  nicknamePlaceholder: "Your name",
  chooseAvatar: "Pick your Zukko",
  join: "Join",
  teacherLogin: "Teacher sign in",
  email: "Email",
  password: "Password",
  signIn: "Sign in",
  signUp: "Sign up",
  noAccount: "No account yet?",
  haveAccount: "Already have an account?",
  checkEmail: "We sent a confirmation link to your email. Click it, then come back here and sign in with your email and password.",
  signOut: "Sign out",
  mySets: "My question sets",
  newSet: "New set",
  setTitle: "Set title",
  description: "Description",
  create: "Create",
  save: "Save",
  saved: "Saved",
  delete: "Delete",
  edit: "Edit",
  host: "Host game",
  questions: "Questions",
  addQuestion: "Add question",
  questionText: "Question text",
  choice: "Answer",
  correct: "Correct",
  addChoice: "Add answer",
  timeLimit: "Time (seconds)",
  imageUrl: "Image link (optional)",
  empty: "Nothing here yet.",
  back: "Back",
  chooseMode: "Choose a game mode",
  goal: "Goal",
  duration: "Duration (minutes, optional)",
  createGame: "Create game",
  joinAt: "Join at",
  gameCode: "Game code",
  players: "Players",
  waitingPlayers: "Waiting for students to join…",
  start: "Start",
  end: "End game",
  leaderboard: "Leaderboard",
  gameOver: "Game over",
  winner: "Winner",
  draw: "Draw",
  waitingStart: "Waiting for the teacher to start…",
  youAre: "You",
  rightAnswer: "Correct!",
  wrongAnswer: "Wrong",
  correctWas: "Correct answer",
  next: "Next question",
  score: "Score",
  coins: "Coins",
  steps: "Steps",
  bricks: "Bricks",
  streak: "Streak",
  buyStall: "Open a stall",
  stalls: "Stalls",
  price: "Price",
  teamA: "Blue team",
  teamB: "Red team",
  yourTeam: "Your team",
  playAgain: "Play again",
  timeLeft: "Time left",
  karvonName: "Caravan",
  karvonDesc: "Every correct answer moves your camel along the Silk Road. First to reach Samarkand wins!",
  bozorName: "Bazaar",
  bozorDesc: "Earn coins for correct answers, open stalls and grow your income.",
  qalaName: "Fortress",
  qalaDesc: "The class splits into two teams. Build your fortress first with correct answers!",
  err_game_not_found: "No game found with that code.",
  err_nickname_taken: "That name is taken. Pick another one.",
  err_game_full: "The game is full.",
  err_bad_nickname: "Please enter a valid name.",
  err_set_empty: "Add some questions to the set first.",
  err_not_enough_coins: "Not enough coins.",
  err_max_upgrades: "All stalls are already open.",
  err_generic: "Something went wrong. Please try again.",
  err_config: "Supabase is not configured. Fill in .env.local.",
};

// O'zbek lotin matnini kirillga o'girish (interfeys matnlari uchun)
export function latinToCyrillic(input: string): string {
  const pairs: [RegExp, string][] = [
    [/O[‘'`ʻ]/g, "Ў"], [/o[‘'`ʻ]/g, "ў"],
    [/G[‘'`ʻ]/g, "Ғ"], [/g[‘'`ʻ]/g, "ғ"],
    [/Sh/g, "Ш"], [/SH/g, "Ш"], [/sh/g, "ш"],
    [/Ch/g, "Ч"], [/CH/g, "Ч"], [/ch/g, "ч"],
    [/Yo/g, "Ё"], [/yo/g, "ё"], [/Yu/g, "Ю"], [/yu/g, "ю"],
    [/Ya/g, "Я"], [/ya/g, "я"], [/Ye/g, "Е"], [/ye/g, "е"],
    [/(^|[\s(«"])E/g, "$1Э"], [/(^|[\s(«"])e/g, "$1э"],
    [/[’ʼ]/g, "ъ"],
  ];
  let s = input;
  for (const [re, rep] of pairs) s = s.replace(re, rep);
  const map: Record<string, string> = {
    a: "а", b: "б", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к",
    l: "л", m: "м", n: "н", o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у",
    v: "в", x: "х", y: "й", z: "з", c: "с",
  };
  return s.replace(/[A-Za-z]/g, (ch) => {
    const lower = ch.toLowerCase();
    const cyr = map[lower] ?? ch;
    return ch === lower ? cyr : cyr.toUpperCase();
  });
}

const uzCyrl: Dict = Object.fromEntries(
  Object.entries(uz).map(([k, v]) => [k, k === "err_config" ? v : latinToCyrillic(v)]),
) as Dict;

export const DICTS: Record<Lang, Dict> = { uz, "uz-Cyrl": uzCyrl, ru, en };

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: Dict };
const I18nContext = createContext<Ctx>({ lang: "uz", setLang: () => {}, t: uz });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("uz");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("zukko-lang") as Lang | null;
      if (saved && saved in DICTS) setLangState(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("zukko-lang", l);
    } catch {}
  }, []);

  return <I18nContext.Provider value={{ lang, setLang, t: DICTS[lang] }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

// Supabase xatosini tarjima qilingan matnga aylantiradi
export function errorText(t: Dict, err: unknown): string {
  const msg = err && typeof err === "object" && "message" in err ? String((err as { message: unknown }).message) : String(err);
  const key = `err_${msg}` as keyof Dict;
  return key in t ? t[key] : msg && msg.length < 120 ? msg : t.err_generic;
}
