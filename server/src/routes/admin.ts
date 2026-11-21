import { Router, Request, Response, NextFunction } from "express";
import UserAction from "../models/UserAction";
import { requireAuth } from "../middleware/auth";
import User from "../models/User";
import RoommateLike from "../models/RoommateLike";
const router = Router();

// Мидлвар для проверки роли админа
const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Доступ только для админа" });
  }
  next();
};
router.delete(
  "/roommate-reset",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      await RoommateLike.deleteMany({});
      res.json({ message: "Все свайпы и мэтчи успешно сброшены!" });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
router.get(
  "/logs",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const logs = await UserAction.find()
        .sort({ createdAt: -1 })
        .limit(100)
        .populate("user", "name email");
      res.json(logs);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
router.get(
  "/users",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const users = await User.find()
        .select(
          "name username email role avatarUrl createdAt subscriptionTier  isVerifiedBadge",
        )
        .sort({ createdAt: -1 })
        .lean();
      res.json(users);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
// PATCH /api/admin/users/:id/verify-badge
router.patch(
  "/users/:id/verify-badge",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const targetUser = await User.findById(req.params.id);
      if (!targetUser)
        return res.status(404).json({ message: "Пользователь не найден" });

      targetUser.isVerifiedBadge = !targetUser.isVerifiedBadge;
      await targetUser.save();

      res.json({ isVerifiedBadge: targetUser.isVerifiedBadge });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
// PATCH /api/admin/users/:id/subscription
// PATCH /api/admin/users/:id/subscription
router.patch(
  "/users/:id/subscription",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const { subscriptionTier } = req.body;

      if (!["none", "plus"].includes(subscriptionTier)) {
        return res.status(400).json({ message: "Неверный тип подписки" });
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { subscriptionTier },
        { new: true }, // <-- Возвращает обновленный документ
      );

      if (!user)
        return res.status(404).json({ message: "Пользователь не найден" });

      res.json({ subscriptionTier: user.subscriptionTier });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
router.patch(
  "/users/:id/role",
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const { role } = req.body;

      // ЗАЩИТА: запрещаем выдавать или забирать роль admin через эту ручку
      if (role === "admin") {
        return res
          .status(403)
          .json({ message: "Нельзя выдать роль администратора" });
      }

      const targetUser = await User.findById(req.params.id);
      if (!targetUser)
        return res.status(404).json({ message: "Пользователь не найден" });

      if (targetUser.role === "admin") {
        return res
          .status(403)
          .json({ message: "Нельзя изменить роль администратора" });
      }

      targetUser.role = role;
      await targetUser.save();

      res.json({ message: "Роль обновлена", role: targetUser.role });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
export default router;
