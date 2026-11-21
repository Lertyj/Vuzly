import { Router } from "express";

const router = Router();

// GET /api/ping
router.get("/", (_req, res) => {
  // Возвращаем 200 OK без похода в базу данных
  res.status(200).send("pong");
});

export default router;
