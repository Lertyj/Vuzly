import { Router, Request, Response } from "express";
import PushSubscription from "../models/PushSubscription";
import { requireAuth } from "../middleware/auth";

const router = Router();

// GET /api/push/vapid-public-key — отдаем публичный ключ фронтенду
router.get("/vapid-public-key", (_req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

// POST /api/push/subscribe — сохраняем подписку
router.post("/subscribe", requireAuth, async (req: Request, res: Response) => {
  try {
    const { endpoint, keys } = req.body;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ message: "Некорректные данные подписки" });
    }

    // Используем upsert, чтобы обновлять существующую подписку, а не дублировать
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { user: req.user!._id, endpoint, keys },
      { upsert: true, new: true },
    );

    res.status(201).json({ message: "Подписка сохранена" });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/push/unsubscribe — удаляем подписку
router.post(
  "/unsubscribe",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { endpoint } = req.body;
      if (!endpoint) return res.status(400).json({ message: "Нет endpoint" });
      await PushSubscription.deleteOne({ endpoint, user: req.user!._id });
      res.json({ message: "Подписка удалена" });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

export default router;
