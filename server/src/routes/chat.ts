import mongoose from "mongoose";
import { Router, Request, Response } from "express";
import Conversation from "../models/Conversation";
import Message from "../models/Message";
import { requireAuth } from "../middleware/auth";

const router = Router();

// GET /api/chat — получить все мои диалоги (исключая удаленные)
router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user!._id,
      deletedFor: { $ne: req.user!._id }, // <-- Исключаем удаленные для меня
    })
      .sort({ updatedAt: -1 })
      .populate("participants", "name email avatarUrl username isVerifiedBadge")
      .populate("lastMessage")
      .lean();
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/chat/unread-total
router.get(
  "/unread-total",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const count = await Conversation.countDocuments({
        participants: req.user!._id,
        unread: req.user!._id,
        deletedFor: { $ne: req.user!._id },
      });
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// POST /api/chat/start/:userId
router.post(
  "/start/:userId",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      if (userId === req.user!._id.toString())
        return res.status(400).json({ message: "Нельзя написать самому себе" });

      const targetUserId = new mongoose.Types.ObjectId(userId as string);
      let conversation = await Conversation.findOne({
        participants: { $all: [req.user!._id, targetUserId] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [req.user!._id, targetUserId],
          unread: [],
        });
      } else {
        // Если чат был удален у меня, восстанавливаем его
        conversation.deletedFor = conversation.deletedFor.filter(
          (id) => id.toString() !== req.user!._id.toString(),
        );
        await conversation.save();
      }
      res.json(conversation);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

router.get(
  "/:id/messages",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const messages = await Message.find({
        conversation: req.params.id as string,
      })
        .sort({ createdAt: 1 })
        .populate("replyTo") // <-- ДОБАВИЛИ: подтягиваем данные сообщения, на которое отвечаем
        .lean();
      res.json(messages);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// PATCH /api/chat/:id/read
router.patch("/:id/read", requireAuth, async (req: Request, res: Response) => {
  try {
    await Conversation.findByIdAndUpdate(req.params.id as string, {
      $pull: { unread: req.user!._id },
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/chat/:id/messages — отправить сообщение (текст или фото)
router.post(
  "/:id/messages",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const conversationId = req.params.id as string;
      const { text, imageUrls, replyTo } = req.body; // <-- ДОБАВИЛИ replyTo

      if ((!text || !text.trim()) && (!imageUrls || imageUrls.length === 0)) {
        return res.status(400).json({ message: "Сообщение пустое" });
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation)
        return res.status(404).json({ message: "Диалог не найден" });

      const message = await Message.create({
        conversation: conversation._id,
        sender: req.user!._id,
        text: text ? text.trim() : "",
        imageUrls: imageUrls || [],
        replyTo: replyTo || null, // <-- ДОБАВИЛИ
      });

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
      conversation.deletedFor = conversation.deletedFor.filter(
        (id) => id.toString() !== req.user!._id.toString(),
      );
      await conversation.save();

      // Возвращаем сообщение с заполненным replyTo
      const populated = await message.populate("replyTo");
      res.status(201).json(populated);
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);
// PATCH /api/chat/:id/messages/:msgId — редактировать сообщение
router.patch(
  "/:id/messages/:msgId",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { text } = req.body;
      const message = await Message.findById(req.params.msgId);
      if (!message)
        return res.status(404).json({ message: "Сообщение не найдено" });
      if (message.sender.toString() !== req.user!._id.toString())
        return res.status(403).json({ message: "Нет прав" });

      message.text = text;
      message.isEdited = true;
      await message.save();
      res.json(message);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// DELETE /api/chat/:id/messages/:msgId — удалить сообщение
router.delete(
  "/:id/messages/:msgId",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const message = await Message.findById(req.params.msgId);
      if (!message)
        return res.status(404).json({ message: "Сообщение не найдено" });
      if (message.sender.toString() !== req.user!._id.toString())
        return res.status(403).json({ message: "Нет прав" });

      message.isDeleted = true;
      message.text = "Сообщение удалено";
      message.imageUrls = [];
      await message.save();
      res.json(message);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// DELETE /api/chat/:id — удалить чат только для себя
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    await Conversation.findByIdAndUpdate(req.params.id as string, {
      $addToSet: { deletedFor: req.user!._id },
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// PATCH /api/chat/:id/wallpaper — установить обои
router.patch(
  "/:id/wallpaper",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      if (req.user!.subscriptionTier !== "plus") {
        return res
          .status(403)
          .json({ message: "Требуется подписка Plus для установки обоев" });
      }
      const { wallpaper } = req.body;
      const conversation = await Conversation.findByIdAndUpdate(
        req.params.id as string,
        { wallpaper: wallpaper || "" },
        { new: true },
      );
      res.json(conversation);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.id)
      .populate("participants", "name email avatarUrl username isVerifiedBadge")
      .lean();
    if (!conv) return res.status(404).json({ message: "Диалог не найден" });
    res.json(conv);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});
export default router;
