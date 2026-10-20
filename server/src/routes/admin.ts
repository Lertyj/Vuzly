import { Router, Request, Response, NextFunction } from "express";
import UserAction from "../models/UserAction";
import { requireAuth } from "../middleware/auth";

const router = Router();

// Мидлвар для проверки роли админа
const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Доступ только для админа" });
  }
  next();
};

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

export default router;
