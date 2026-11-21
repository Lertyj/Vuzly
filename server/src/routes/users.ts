import { Router, Request, Response } from "express";
import User from "../models/User";
import { requireAuth } from "../middleware/auth";
import { optionalAuth } from "../middleware/optionalAuth";
import { validate } from "../middleware/validate";
import { updateMeSchema } from "../validation/user";
import { createNotification } from "../utils/notify";
import cache from "../utils/cache";
import { sendPushNotification } from "../utils/push";
const router = Router();

const serializeUser = (user: any, currentUserId?: string) => {
  const followers: string[] = (user.followers || []).map((id: any) =>
    id.toString(),
  );
  const following: string[] = (user.following || []).map((id: any) =>
    id.toString(),
  );

  return {
    _id: user._id,
    name: user.name,
    username: user.username || `user_${user._id.toString().slice(-4)}`,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    followersCount: followers.length,
    followingCount: following.length,
    isFollowing: currentUserId ? followers.includes(currentUserId) : false,
    isMe: currentUserId ? currentUserId === user._id.toString() : false,
    isVerifiedBadge: user.isVerifiedBadge || false, // <--- ВОТ ЭТА СТРОКА
    subscriptionTier: user.subscriptionTier || "none",
    bio: user.bio || "",
  };
};

// PATCH /api/users/me
// server/src/routes/users.ts
// GET /api/users/:id/followers — получить подписчиков
router.get(
  "/:id/followers",
  optionalAuth,
  async (req: Request, res: Response) => {
    try {
      const user = await User.findById(req.params.id)
        .populate("followers", "name username avatarUrl isVerifiedBadge")
        .lean();
      if (!user)
        return res.status(404).json({ message: "Пользователь не найден" });

      // @ts-ignore
      res.json(user.followers || []);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// GET /api/users/:id/following — получить подписки
router.get(
  "/:id/following",
  optionalAuth,
  async (req: Request, res: Response) => {
    try {
      const user = await User.findById(req.params.id)
        .populate("following", "name username avatarUrl isVerifiedBadge")
        .lean();
      if (!user)
        return res.status(404).json({ message: "Пользователь не найден" });

      // @ts-ignore
      res.json(user.following || []);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
router.patch(
  "/me",
  requireAuth,
  validate(updateMeSchema),
  async (req: Request, res: Response) => {
    try {
      // 1. Достаем username из запроса
      const { name, username, email, avatarUrl, bio } = req.body;

      // 2. Проверяем, не занят ли новый ник другим юзером
      if (username && username !== req.user!.username) {
        const existing = await User.findOne({
          username,
          _id: { $ne: req.user!._id },
        });
        if (existing) {
          return res.status(409).json({ message: "Этот никнейм уже занят" });
        }
      }

      // Проверка email (если меняется)
      if (email && email !== req.user!.email) {
        const existing = await User.findOne({
          email,
          _id: { $ne: req.user!._id },
        });
        if (existing) {
          return res.status(409).json({ message: "Этот email уже занят" });
        }
      }

      // 3. Обновляем
      const updated = await User.findByIdAndUpdate(
        req.user!._id,
        {
          ...(name !== undefined && { name }),
          ...(username !== undefined && { username }), // <--- ВОТ ЭТО
          ...(email !== undefined && { email }),
          ...(avatarUrl !== undefined && { avatarUrl }),
          ...(bio !== undefined && { bio }),
        },
        { new: true, runValidators: true },
      ).lean();

      res.json({ user: serializeUser(updated, req.user!._id.toString()) });
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);
// GET /api/users/search?q=...
// ВАЖНО: должен идти до /:id, иначе "search" воспримется как id
router.get("/search", optionalAuth, async (req: Request, res: Response) => {
  try {
    const q = (req.query.q as string | undefined)?.trim() ?? "";
    if (q.length < 2) return res.json([]);

    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    // Ищем по имени И по нику
    const users = await User.find({ $or: [{ name: rx }, { username: rx }] })
      .select("name username avatarUrl followers following isVerifiedBadge")
      .limit(20)
      .lean();

    const userId = req.user?._id.toString();
    const result = users
      .filter((u) => u._id.toString() !== userId)
      .map((u) => serializeUser(u, userId));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});
// GET /api/users/:id — публичный профиль
router.get("/:id", optionalAuth, async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user)
      return res.status(404).json({ message: "Пользователь не найден" });

    res.json({ user: serializeUser(user, req.user?._id.toString()) });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/users/:id/follow
router.post("/:id/follow", requireAuth, async (req: Request, res: Response) => {
  try {
    const targetId = req.params.id;
    const meId = req.user!._id.toString();

    if (targetId === meId) {
      return res.status(400).json({ message: "Нельзя подписаться на себя" });
    }

    const target = await User.findById(targetId);
    if (!target)
      return res.status(404).json({ message: "Пользователь не найден" });

    const me = await User.findById(meId);
    if (!me) return res.status(404).json({ message: "Пользователь не найден" });

    const isFollowing = target.followers.some((id) => id.toString() === meId);

    if (isFollowing) {
      target.followers = target.followers.filter(
        (id) => id.toString() !== meId,
      );
      me.following = me.following.filter((id) => id.toString() !== targetId);
    } else {
      target.followers.push(me._id);
      me.following.push(target._id);
      await createNotification({
        recipient: target._id,
        sender: me._id,
        type: "follow",
      });
      await sendPushNotification(target._id.toString(), {
        title: "Новый подписчик!",
        body: `${me.username || me.name} подписался на тебя`,
        url: `/profile/${me._id}`,
      });
    }

    await target.save();
    await me.save();

    res.json({
      isFollowing: !isFollowing,
      followersCount: target.followers.length,
    });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

export default router;
