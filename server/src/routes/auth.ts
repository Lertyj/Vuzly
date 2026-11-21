import { Router, Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User";
import { hashPassword, comparePassword } from "../utils/password";
import { signToken } from "../utils/jwt";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { registerSchema, loginSchema } from "../validation/auth";
import { sendVerificationCode } from "../utils/mailer";
import { logAction } from "../utils/logger";
import { uploadAvatarToCloudinary } from "../utils/uploadAvatar";

const router = Router();
const COOKIE_NAME = process.env.COOKIE_NAME || "studhub_token";
const IS_PROD = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: IS_PROD,
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

const publicUser = (user: any) => ({
  _id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  avatarUrl: user.avatarUrl,
  role: user.role,
  followersCount: user.followers?.length || 0,
  followingCount: user.following?.length || 0,
  bio: user.bio || "",
  isVerifiedBadge: user.isVerifiedBadge || false,
  subscriptionTier: user.subscriptionTier || "none",
});

// --- Классическая регистрация ---
router.post(
  "/register",
  validate(registerSchema),
  async (req: Request, res: Response) => {
    try {
      const { name, username, email, password } = req.body;

      // Проверяем и почту, и ник
      let user = await User.findOne({ $or: [{ email }, { username }] });

      if (user && user.isVerified) {
        return res
          .status(409)
          .json({ message: "Пользователь с таким email или ником уже есть" });
      }

      const hashed = await hashPassword(password);
      const code = Math.floor(100000 + Math.random() * 900000).toString();

      if (user && !user.isVerified) {
        // Если юзер есть, но не подтвержден, обновляем данные
        user.name = name;
        user.username = username;
        user.password = hashed;
        user.verificationCode = code;
        await user.save();
      } else {
        // Создаем нового
        user = await User.create({
          name,
          username,
          email,
          password: hashed,
          isVerified: false,
          verificationCode: code,
        });
      }

      try {
        await sendVerificationCode(email, code);
      } catch (mailError) {
        console.error("❌ ОШИБКА ОТПРАВКИ ПИСЬМА:", mailError);
        return res
          .status(500)
          .json({ message: "Не удалось отправить письмо." });
      }

      res
        .status(201)
        .json({ message: "Код подтверждения отправлен на почту", email });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// --- Проверка почты ---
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
    if (user.verificationCode !== code)
      return res.status(400).json({ message: "Неверный код" });

    user.isVerified = true;
    user.verificationCode = undefined;
    await user.save();

    const token = signToken({ userId: user._id.toString() });
    res.cookie(COOKIE_NAME, token, cookieOptions);
    res.json({ user: publicUser(user), token });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

router.post(
  "/become-admin",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { code } = req.body;
      if (!code) return res.status(400).json({ message: "Введите код" });

      if (code !== process.env.ADMIN_SECRET_CODE) {
        return res.status(403).json({ message: "Неверный секретный код" });
      }

      const user = await User.findById(req.user!._id);
      if (!user)
        return res.status(404).json({ message: "Пользователь не найден" });

      user.role = "admin";
      await user.save();

      res.json({ user: publicUser(user) });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
// --- Классический вход ---
router.post(
  "/login",
  validate(loginSchema),
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email }).select("+password");
      if (!user)
        return res.status(401).json({ message: "Неверный email или пароль" });

      const isMatch = await comparePassword(password, user.password!);
      if (!isMatch)
        return res.status(401).json({ message: "Неверный email или пароль" });
      if (!user.isVerified)
        return res
          .status(403)
          .json({ message: "Почта не подтверждена", needsVerification: true });

      const token = signToken({ userId: user._id.toString() });
      res.cookie(COOKIE_NAME, token, cookieOptions);
      res.json({ user: publicUser(user), token });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// --- Выход и профиль ---
router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: 0 });
  res.json({ message: "Вы вышли" });
});

router.get("/me", requireAuth, async (req: Request, res: Response) => {
  res.json({ user: publicUser(req.user) });
});

// --- Google OAuth ---
const googleServerClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI,
);

router.get("/google/redirect", (req, res) => {
  const authorizeUrl = googleServerClient.generateAuthUrl({
    access_type: "offline",
    scope: [
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
    prompt: "consent",
  });
  res.redirect(authorizeUrl);
});

router.get("/google/callback", async (req: Request, res: Response) => {
  try {
    const { code } = req.query;
    if (!code)
      return res.redirect(
        `${process.env.CLIENT_URL || "http://localhost:5173"}/login?error=access_denied`,
      );

    const { tokens } = await googleServerClient.getToken(code as string);
    googleServerClient.setCredentials(tokens);

    const ticket = await googleServerClient.verifyIdToken({
      idToken: tokens.id_token!,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email)
      throw new Error("Не удалось получить email от Google");

    let user = await User.findOne({ email: payload.email });
    if (!user) {
      // Если пользователь новый, загружаем его аватарку в Cloudinary
      let finalAvatarUrl = payload.picture || "";

      if (payload.picture) {
        console.log("⏳ Загружаем аватарку Google в Cloudinary...");
        const cloudinaryUrl = await uploadAvatarToCloudinary(payload.picture);
        if (cloudinaryUrl) {
          finalAvatarUrl = cloudinaryUrl; // Используем URL из Cloudinary
          console.log("✅ Аватарка успешно перенесена!");
        } else {
          console.log(
            "⚠️ Не удалось перенести аватарку, используем оригинальную ссылку Google.",
          );
        }
      }

      user = await User.create({
        name: payload.name || "Google User",
        username: `google_${Math.floor(Math.random() * 10000)}`, // или своя логика
        email: payload.email,
        password: `google-oauth-${Math.random().toString(36).slice(-8)}`,
        avatarUrl: finalAvatarUrl, // <-- Сохраняем URL из Cloudinary
        isVerified: true,
      });
    }

    const token = signToken({ userId: user._id.toString() });
    res.cookie(COOKIE_NAME, token, cookieOptions);
    res.redirect(process.env.CLIENT_URL || "http://localhost:5173");
  } catch (error) {
    console.error("Google OAuth Callback Error:", error);
    res.redirect(
      `${process.env.CLIENT_URL || "http://localhost:5173"}/login?error=google_auth_failed`,
    );
  }
});

export default router;
