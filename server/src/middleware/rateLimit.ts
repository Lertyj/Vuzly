import rateLimit from "express-rate-limit";

// Лимит для попыток входа/регистрации (защита от брутфорса)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 20, // 20 попыток с одного IP
  message: { message: "Слишком много попыток. Попробуйте через 15 минут." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Лимит для создания контента (посты, комменты)
export const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 час
  max: 30, // 30 постов/комментов в час
  message: { message: "Вы слишком активны. Дайте серверу отдохнуть." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Общий лимит для всех запросов к API (защита от DDoS)
export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 минута
  max: 100, // 100 запросов в минуту
  message: { message: "Слишком много запросов." },
  standardHeaders: true,
  legacyHeaders: false,
});
