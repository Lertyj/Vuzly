import { Router, Request, Response } from "express";
import User from "../models/User";
import { hashPassword, comparePassword } from "../utils/password";
import { signToken } from "../utils/jwt";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { registerSchema, loginSchema } from "../validation/auth";
import { sendVerificationCode } from "../utils/mailer";
import { logAction } from "../utils/logger";
import { OAuth2Client } from "google-auth-library";
const router = Router();
const COOKIE_NAME = process.env.COOKIE_NAME || "studhub_token";
const IS_PROD = process.env.NODE_ENV === "production";
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const cookieOptions = {
  httpOnly: true,
  secure: IS_PROD,
  sameSite: (IS_PROD ? "none" : "lax") as "none" | "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

const publicUser = (user: any) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarUrl,
  role: user.role,
});

// POST /api/auth/register
router.post(
  "/register",
  validate(registerSchema),
  async (req: Request, res: Response) => {
    try {
      const { name, email, password } = req.body;

      let user = await User.findOne({ email });

      // Если юзер уже есть и ОН ПОДТВЕРЖДЕН — кидаем ошибку
      if (user && user.isVerified) {
        return res
          .status(409)
          .json({ message: "Пользователь с таким email уже есть" });
      }

      const hashed = await hashPassword(password);
      const code = Math.floor(100000 + Math.random() * 900000).toString();

      if (user && !user.isVerified) {
        // Если юзер есть, но не подтвержден — обновляем данные и код
        user.name = name;
        user.password = hashed;
        user.verificationCode = code;
        await user.save();
      } else {
        // Если юзера нет — создаем нового
        user = await User.create({
          name,
          email,
          password: hashed,
          isVerified: false,
          verificationCode: code,
        });
      }

      // Пытаемся отправить код
      try {
        await sendVerificationCode(email, code);
      } catch (mailError) {
        // Если письмо не ушло, выводим ошибку в консоль сервера
        console.error("❌ ОШИБКА ОТПРАВКИ ПИСЬМА:", mailError);
        return res.status(500).json({
          message:
            "Не удалось отправить письмо. Проверьте настройки почты на сервере.",
        });
      }

      res.status(201).json({
        message: "Код подтверждения отправлен на почту",
        email,
      });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// POST /api/auth/resend-code
router.post("/resend-code", async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email }).select("+verificationCode");

    if (!user)
      return res.status(404).json({ message: "Пользователь не найден" });
    if (user.isVerified)
      return res.status(400).json({ message: "Почта уже подтверждена" });

    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationCode = newCode;
    await user.save();

    await sendVerificationCode(email, newCode);
    res.json({ message: "Новый код отправлен" });
  } catch (err) {
    console.error("❌ ОШИБКА ОТПРАВКИ ПИСЬМА:", err);
    res.status(500).json({ message: "Ошибка отправки письма" });
  }
});

// POST /api/auth/verify
router.post("/verify", async (req: Request, res: Response) => {
  try {
    const { email, code } = req.body;
    if (!email || !code)
      return res.status(400).json({ message: "Email и код обязательны" });

    const user = await User.findOne({ email }).select(
      "+password +verificationCode",
    );
    if (!user)
      return res.status(404).json({ message: "Пользователь не найден" });
    if (user.isVerified)
      return res.status(400).json({ message: "Почта уже подтверждена" });

    if (user.verificationCode !== code) {
      return res.status(400).json({ message: "Неверный код" });
    }

    user.isVerified = true;
    user.verificationCode = undefined;
    await user.save();

    const token = signToken({ userId: user._id.toString() });
    res.cookie(COOKIE_NAME, token, cookieOptions);

    logAction(req, "register_verify", { email: user.email });
    res.json({ user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/auth/login
router.post(
  "/login",
  validate(loginSchema),
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email }).select("+password");
      if (!user)
        return res.status(401).json({ message: "Неверный email или пароль" });

      const isMatch = await comparePassword(password, user.password);
      if (!isMatch)
        return res.status(401).json({ message: "Неверный email или пароль" });

      if (!user.isVerified) {
        return res
          .status(403)
          .json({ message: "Почта не подтверждена", needsVerification: true });
      }

      const token = signToken({ userId: user._id.toString() });
      res.cookie(COOKIE_NAME, token, cookieOptions);

      logAction(req, "login", { email: user.email });
      res.json({ user: publicUser(user) });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
// POST /api/auth/google
router.post("/google", async (req: Request, res: Response) => {
  try {
    const { credential } = req.body; // Сюда прилетает JWT-токен от Google

    // Верифицируем токен через официальную библиотеку Google
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(400).json({ message: "Ошибка верификации Google" });
    }

    // Ищем пользователя по email
    let user = await User.findOne({ email: payload.email });

    if (!user) {
      // Если юзера нет, создаем нового.
      // Ставим isVerified: true, так как Google уже подтвердил почту.
      user = await User.create({
        name: payload.name || "Google User",
        email: payload.email,
        password: "google-oauth-" + Math.random().toString(36).slice(-8), // Заглушка для пароля
        avatarUrl: payload.picture || "",
        isVerified: true,
      });
    }

    // Генерируем наш JWT и ставим куку
    const token = signToken({ userId: user._id.toString() });
    res.cookie(COOKIE_NAME, token, cookieOptions);

    logAction(req, "login_google", { email: user.email });
    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error("Google auth error:", err);
    res.status(401).json({ message: "Неверный Google токен" });
  }
});
// ... остальные роуты (logout, me) оставляем без изменений ...
router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: 0 });
  res.json({ message: "Вы вышли" });
});

router.get("/me", requireAuth, async (req: Request, res: Response) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
