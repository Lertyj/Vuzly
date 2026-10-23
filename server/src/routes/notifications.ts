import { Router, Request, Response } from "express";
import Notification from "../models/Notification";
import { requireAuth } from "../middleware/auth";

const router = Router();

// GET /api/notifications
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const notifications = await Notification.find({ recipient: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()
      .populate("sender", "name username avatarUrl") // <-- Добавили username
      .populate("post", "title category imageUrl");

    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/notifications/unread-count
router.get(
  "/unread-count",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const count = await Notification.countDocuments({
        recipient: req.user!._id,
        read: false,
      });
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// PATCH /api/notifications/read-all
router.patch("/read-all", requireAuth, async (req: Request, res: Response) => {
  try {
    await Notification.updateMany(
      { recipient: req.user!._id, read: false },
      { $set: { read: true } },
    );
    res.json({ message: "Все прочитаны" });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// PATCH /api/notifications/:id/read
router.patch("/:id/read", requireAuth, async (req: Request, res: Response) => {
  try {
    const notif = await Notification.findById(req.params.id);
    if (!notif) return res.status(404).json({ message: "Не найдено" });

    if (notif.recipient.toString() !== req.user!._id.toString()) {
      return res.status(403).json({ message: "Нет доступа" });
    }

    notif.read = true;
    await notif.save();
    res.json(notif);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

export default router;
