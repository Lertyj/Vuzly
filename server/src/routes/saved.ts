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
        populate: { path: "author", select: "name email avatarUrl" },
      })
      .lean();

    if (!user || !user.savedPosts) return res.json([]);

    // Переворачиваем (новые сверху)
    const posts = [...(user.savedPosts as any[])].reverse();

    // Форматируем посты
    const result = posts
      .map((p: any) => {
        if (!p) return null; // Если пост удален, пропускаем
        const likes: string[] = (p.likes || []).map((id: any) => id.toString());
        return {
          ...p,
          isSaved: true,
          likesCount: likes.length,
          isLiked: likes.includes(req.user!._id.toString()),
        };
      })
      .filter(Boolean);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/saved/:postId
router.post("/:postId", requireAuth, async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    const user = await User.findById(req.user!._id);
    if (!user)
      return res.status(404).json({ message: "Пользователь не найден" });

    const isSaved =
      user.savedPosts?.some((id) => id.toString() === postId) || false;

    if (isSaved) {
      // Атомарное удаление
      await User.findByIdAndUpdate(req.user!._id, {
        $pull: { savedPosts: postId },
      });
    } else {
      // Атомарное добавление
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
