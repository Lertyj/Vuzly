import { Router, Request, Response } from "express";
import User from "../models/User";
import { requireAuth } from "../middleware/auth";
import { optionalAuth } from "../middleware/optionalAuth";
import { validate } from "../middleware/validate";
import { updateMeSchema } from "../validation/user";
import { createNotification } from "../utils/notify";
import cache from "../utils/cache";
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
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    followersCount: followers.length,
    followingCount: following.length,
    isFollowing: currentUserId ? followers.includes(currentUserId) : false,
    isMe: currentUserId ? currentUserId === user._id.toString() : false,
  };
};

// PATCH /api/users/me
router.patch(
  "/me",
  requireAuth,
  validate(updateMeSchema),
  async (req: Request, res: Response) => {
    try {
      const { name, email, avatarUrl } = req.body;

      if (email && email !== req.user!.email) {
        const existing = await User.findOne({
          email,
          _id: { $ne: req.user!._id },
        });
        if (existing) {
          return res.status(409).json({ message: "Этот email уже занят" });
        }
      }

      const updated = await User.findByIdAndUpdate(
        req.user!._id,
        {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email }),
          ...(avatarUrl !== undefined && { avatarUrl }),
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

    const cacheKey = `users:search:${q.toLowerCase()}`;
    let users = cache.get<any[]>(cacheKey);

    if (!users) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      users = await User.find({ $or: [{ name: rx }, { email: rx }] })
        .select("name email avatarUrl followers following")
        .limit(20)
        .lean();
      cache.set(cacheKey, users);
    }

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
