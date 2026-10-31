import mongoose from "mongoose";
import { Router, Request, Response } from "express";
import Conversation from "../models/Conversation";
import Message from "../models/Message";
import { requireAuth } from "../middleware/auth";
import { logAction } from "../utils/logger";

const router = Router();

// GET /api/chat — получить все мои диалоги
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user!._id,
    })
      .sort({ updatedAt: -1 })
      .populate("participants", "name email avatarUrl username")
      .populate("lastMessage")
      .lean();

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/chat/unread-total — количество диалогов с непрочитанными
router.get(
  "/unread-total",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const count = await Conversation.countDocuments({
        participants: req.user!._id,
        unread: req.user!._id,
      });
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// POST /api/chat/start/:userId — начать диалог
router.post(
  "/start/:userId",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      if (userId === req.user!._id.toString()) {
        return res.status(400).json({ message: "Нельзя написать самому себе" });
      }

      const targetUserId = new mongoose.Types.ObjectId(userId as string);

      let conversation = await Conversation.findOne({
        participants: { $all: [req.user!._id, targetUserId] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [req.user!._id, targetUserId],
          unread: [],
        });
      }

      res.json(conversation);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// GET /api/chat/:id/messages — получить сообщения диалога
router.get(
  "/:id/messages",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const conversationId = req.params.id as string;
      const messages = await Message.find({ conversation: conversationId })
        .sort({ createdAt: 1 })
        .lean();

      res.json(messages);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// PATCH /api/chat/:id/read — отметить диалог как прочитанный
router.patch("/:id/read", requireAuth, async (req: Request, res: Response) => {
  try {
    const conversationId = req.params.id as string; // <-- ФИКС ТИПА ТУТ

    await Conversation.findByIdAndUpdate(conversationId, {
      $pull: { unread: req.user!._id },
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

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

      // Находим получателя и добавляем его в unread
      const recipient = conversation.participants.find(
        (p) => p.toString() !== req.user!._id.toString(),
      );

      if (recipient) {
        await Conversation.findByIdAndUpdate(conversationId, {
          $addToSet: { unread: recipient },
        });
      }

      conversation.lastMessage = message._id;
      conversation.updatedAt = new Date();
      await conversation.save();

      logAction(req, "send_message", { conversationId: conversation._id });

      res.status(201).json(message);
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);

export default router;
