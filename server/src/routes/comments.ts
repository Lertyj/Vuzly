import { Router, Request, Response } from "express";
import Comment from "../models/Comment";
import Post from "../models/Post";
import { requireAuth } from "../middleware/auth";
import { invalidatePostsCache, invalidateCommentsCache } from "../utils/cache";
import { validate } from "../middleware/validate";
import { createCommentSchema } from "../validation/comment";
import { createNotification } from "../utils/notify";
import { createLimiter } from "../middleware/rateLimit";
const router = Router();

// DELETE /api/comments/:id — удалить комментарий
// Разрешено: автор комментария ИЛИ автор поста
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment)
      return res.status(404).json({ message: "Комментарий не найден" });

    const post = await Post.findById(comment.post);
    if (!post) return res.status(404).json({ message: "Пост не найден" });

    const meId = req.user!._id.toString();
    const isCommentAuthor = comment.author.toString() === meId;
    const isPostAuthor = post.author.toString() === meId;

    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ message: "Нет прав на удаление" });
    }

    await comment.deleteOne();
    await Post.findByIdAndUpdate(comment.post, { $inc: { commentsCount: -1 } });

    // Инвалидируем кэш комментариев и постов (изменился commentsCount)
    invalidateCommentsCache(comment.post.toString());
    invalidatePostsCache();

    res.json({ message: "Удалено" });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});
// -------- POST /api/posts/:id/comments --------
router.post(
  "/:id/comments",
  requireAuth,
  createLimiter,
  validate(createCommentSchema),
  async (req: Request, res: Response) => {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ message: "Пост не найден" });

      const comment = await Comment.create({
        post: post._id,
        author: req.user!._id,
        text: req.body.text,
      });

      await Post.findByIdAndUpdate(post._id, { $inc: { commentsCount: 1 } });

      await createNotification({
        recipient: post.author,
        sender: req.user!._id,
        type: "comment",
        post: post._id,
      });

      const populated = await comment.populate(
        "author",
        "name email avatarUrl",
      );

      invalidateCommentsCache(post._id.toString());
      invalidatePostsCache();

      res.status(201).json({
        ...populated.toObject(),
        isMine: true,
      });
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);

export default router;
