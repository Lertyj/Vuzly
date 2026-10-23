import { Router, Request, Response } from "express";
import Comment from "../models/Comment";
import Post from "../models/Post";
import { requireAuth } from "../middleware/auth";
import { invalidatePostsCache, invalidateCommentsCache } from "../utils/cache";

const router = Router();

// POST /api/comments/:id/like
router.post("/:id/like", requireAuth, async (req: Request, res: Response) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment)
      return res.status(404).json({ message: "Комментарий не найден" });

    // Если это старый коммент, инициализируем массив
    if (!comment.likes) comment.likes = [];

    const userId = req.user!._id;
    const alreadyLiked = comment.likes.some(
      (id) => id.toString() === userId.toString(),
    );

    if (alreadyLiked) {
      comment.likes = comment.likes.filter(
        (id) => id.toString() !== userId.toString(),
      );
    } else {
      comment.likes.push(userId);
    }

    await comment.save(); // <--- Сохраняем в БД
    invalidateCommentsCache(comment.post.toString()); // <--- Чистим кэш

    res.json({ likesCount: comment.likes.length, isLiked: !alreadyLiked });
  } catch (err) {
    console.error("LIKE ERROR:", err);
    res.status(500).json({ message: (err as Error).message });
  }
});
// PATCH /api/comments/:id — редактирование комментария
router.patch("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Текст не может быть пустым" });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ message: "Комментарий не найден" });
    }

    // Проверяем, что редактирует именно автор
    if (
      comment.author.toString() !== req.user!._id.toString() &&
      req.user!.role !== "admin"
    ) {
      return res.status(403).json({ message: "Нет прав" });
    }

    // Обновляем текст и сохраняем
    comment.text = text.trim();
    await comment.save();

    // Обязательно чистим кэш, чтобы при обновлении страницы отображался новый текст
    invalidateCommentsCache(comment.post.toString());

    // Возвращаем обновленный объект
    const populated = await comment.populate(
      "author",
      "name username avatarUrl",
    );

    res.json({
      ...populated.toObject(),
      isMine: true,
      likesCount: comment.likes?.length || 0,
      isLiked:
        comment.likes?.some(
          (id) => id.toString() === req.user!._id.toString(),
        ) || false,
    });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});
// DELETE /api/comments/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment)
      return res.status(404).json({ message: "Комментарий не найден" });

    const post = await Post.findById(comment.post);
    if (!post) return res.status(404).json({ message: "Пост не найден" });

    const meId = req.user!._id.toString();
    if (
      comment.author.toString() !== meId &&
      post.author.toString() !== meId &&
      req.user!.role !== "admin"
    ) {
      return res.status(403).json({ message: "Нет прав на удаление" });
    }

    await comment.deleteOne();
    await Post.findByIdAndUpdate(comment.post, { $inc: { commentsCount: -1 } });
    invalidateCommentsCache(comment.post.toString());
    invalidatePostsCache();

    res.json({ message: "Удалено" });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

export default router;
