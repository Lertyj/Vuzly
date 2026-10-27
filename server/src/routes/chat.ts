import mongoose from "mongoose";
import { Router, Request, Response } from "express";
import Conversation from "../models/Conversation";
import Message from "../models/Message";
import { requireAuth } from "../middleware/auth";
import { logAction } from "../utils/logger";
import { io } from "../socket";
import { sendPushNotification } from "../utils/push";
const router = Router();

// GET /api/chat — получить все мои диалоги
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user!._id,
    })
      .sort({ updatedAt: -1 })
      .populate("participants", "name email avatarUrl")
      .populate("lastMessage")
      .lean();

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/chat/start/:userId — начать диалог
// ВОТ ОН, ТОТ САМЫЙ ПОТЕРЯВШИЙСЯ РОУТ
router.post(
  "/start/:userId",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const userId = req.params.userId as string;

      if (userId === req.user!._id.toString()) {
        return res.status(400).json({ message: "Нельзя написать самому себе" });
      }

      const targetUserId = new mongoose.Types.ObjectId(userId);

      let conversation = await Conversation.findOne({
        participants: { $all: [req.user!._id, targetUserId] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [req.user!._id, targetUserId],
        });
      }

      res.json(conversation);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
// GET /api/chat/:id — получить информацию о конкретном диалоге
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate("participants", "name email avatarUrl")
      .lean();

    if (!conversation) {
      return res.status(404).json({ message: "Диалог не найден" });
    }

    // Проверяем, что текущий юзер действительно участник этого диалога
    const isParticipant = conversation.participants.some(
      (p: any) => p._id.toString() === req.user!._id.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({ message: "Нет доступа к этому диалогу" });
    }

    res.json(conversation);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});
// GET /api/chat/:id/messages — получить сообщения диалога
router.get(
  "/:id/messages",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const conversationId = req.params.id as string;

      const messages = await Message.find({ conversation: conversationId })
        .sort({ createdAt: 1 }) // Старые сверху
        .lean();

      res.json(messages);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// POST /api/chat/:id/messages — отправить сообщение
router.post(
  "/:id/messages",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const conversationId = req.params.id as string;
      const { text } = req.body;

      if (!text || !text.trim()) {
        return res.status(400).json({ message: "Текст пуст" });
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Диалог не найден" });
      }

      const message = await Message.create({
        conversation: conversation._id,
        sender: req.user!._id,
        text: text.trim(),
      });

      conversation.lastMessage = message._id;
      conversation.updatedAt = new Date();
      await conversation.save();
      const recipient = conversation.participants.find(
        (p) => p.toString() !== req.user!._id.toString(),
      );
      if (recipient) {
        io.to(recipient.toString()).emit("new_message", message);
      }
      if (recipient) {
        await sendPushNotification(recipient.toString(), {
          title: "Новое сообщение",
          body: `${req.user!.username || req.user!.name} написал тебе: ${message.text.substring(0, 30)}${message.text.length > 30 ? "..." : ""}`,
          url: `/messages/${conversation._id}`, // Открываем этот конкретный чат
        });
      }
      logAction(req, "send_message", { conversationId: conversation._id });

      res.status(201).json(message);
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);

export default router;
