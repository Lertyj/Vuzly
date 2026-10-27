import { Router, Request, Response } from "express";
import User from "../models/User";
import { requireAuth } from "../middleware/auth";

const router = Router();

// GET /api/saved
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user!._id)
      .populate({
        path: "savedPosts",
        populate: {
          path: "author",
          select: "name username avatarUrl isVerifiedBadge",
        },
      })
      .lean();

    if (!user || !user.savedPosts) return res.json([]);

    const posts = [...(user.savedPosts as any[])].reverse();

    // ВОТ ТУТ ФИКС: достаем массив твоих подписок
    const following = (user.following || []).map((id: any) => id.toString());
    const userId = req.user!._id.toString();

    const result = posts.map((p: any) => {
      const likes: string[] = (p.likes || []).map((id: any) => id.toString());

      // Проверяем, подписан ли ты на автора
      const isFollowingAuthor = following.includes(p.author?._id?.toString());

      return {
        ...p,
        isSaved: true,
        likesCount: likes.length,
        isLiked: likes.includes(userId),
        isFollowingAuthor, // <--- ПЕРЕДАЕМ ФЛАГ НА ФРОНТ
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/saved/:postId (оставь как было)
router.post("/:postId", requireAuth, async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    const user = await User.findById(req.user!._id);
    if (!user)
      return res.status(404).json({ message: "Пользователь не найден" });

    const isSaved =
      user.savedPosts?.some((id) => id.toString() === postId) || false;

    if (isSaved) {
      await User.findByIdAndUpdate(req.user!._id, {
        $pull: { savedPosts: postId },
      });
    } else {
      await User.findByIdAndUpdate(req.user!._id, {
        $addToSet: { savedPosts: postId },
      });
    }

    res.json({ isSaved: !isSaved });
  } catch (err) {
    console.error("SAVE ERROR:", err);
    res.status(500).json({ message: (err as Error).message });
  }
});

export default router;
