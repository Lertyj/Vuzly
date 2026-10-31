import { Router, Request, Response } from "express";
import RoommateProfile from "../models/RoommateProfile";
import RoommateLike from "../models/RoommateLike";
import { requireAuth } from "../middleware/auth";
import { createNotification } from "../utils/notify";
import { sendPushNotification } from "../utils/push";

const router = Router();

// GET /api/roommate/me
router.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const profile = await RoommateProfile.findOne({ user: req.user!._id });
    res.json(profile || null);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// PUT /api/roommate/me
router.put("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const isExtendedFilled = !!(
      data.housingStatus &&
      data.sleepTimeWeekdays &&
      data.cleanliness
    );
    const profile = await RoommateProfile.findOneAndUpdate(
      { user: req.user!._id },
      { ...data, user: req.user!._id, isExtendedFilled },
      { new: true, upsert: true },
    );
    res.json(profile);
  } catch (err) {
    res.status(400).json({ message: (err as Error).message });
  }
});

// GET /api/roommate/match — анкеты для свайпа
router.get("/match", requireAuth, async (req: Request, res: Response) => {
  try {
    const myLikes = await RoommateLike.find({ sender: req.user!._id }).select(
      "receiver",
    );
    const excludedIds = myLikes.map((like) => like.receiver);
    excludedIds.push(req.user!._id);

    const profiles = await RoommateProfile.find({
      user: { $nin: excludedIds },
      firstName: { $exists: true, $ne: "" },
    }).populate("user", "name email avatarUrl");

    res.json(profiles);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/roommate/like — лайк или дизлайк (СОХРАНЯЕМ КОММЕНТАРИЙ)
router.post("/like", requireAuth, async (req: Request, res: Response) => {
  try {
    const { targetUserId, comment, isDislike } = req.body;
    const senderId = req.user!._id; // <-- Инициализируем отправителя

    if (isDislike) {
      await RoommateLike.findOneAndUpdate(
        { sender: senderId, receiver: targetUserId },
        { status: "rejected" },
        { upsert: true },
      );
      return res.json({ success: true, matched: false });
    }

    // Сохраняем лайк ВМЕСТЕ С КОММЕНТАРИЕМ
    await RoommateLike.findOneAndUpdate(
      { sender: senderId, receiver: targetUserId },
      { status: "pending", comment }, // <-- comment берется из req.body
      { upsert: true },
    );

    // Проверяем взаимный лайк
    const reciprocalLike = await RoommateLike.findOne({
      sender: targetUserId,
      receiver: senderId,
      status: { $in: ["pending", "matched"] },
    });

    let matched = false;
    if (reciprocalLike) {
      matched = true;
      await RoommateLike.updateMany(
        {
          $or: [
            { sender: senderId, receiver: targetUserId },
            { sender: targetUserId, receiver: senderId },
          ],
        },
        { status: "matched" },
      );
    }

    // Уведомления
    await createNotification({
      recipient: targetUserId,
      sender: senderId,
      type: "roommate_like",
    });

    await sendPushNotification(targetUserId, {
      title: matched ? "Взаимный лайк!" : "Кто-то лайкнул твою анкету соседа!",
      body: matched
        ? "Вы совпали! Можете написать друг другу."
        : `Пользователь ${req.user!.name} хочет с тобой жить.`,
      url: `/roommate?tab=${matched ? "matches" : "incoming"}`,
    });

    res.json({ success: true, matched });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/roommate/incoming — кто лайкнул меня (ОТДАЕМ КОММЕНТАРИЙ)
router.get("/incoming", requireAuth, async (req: Request, res: Response) => {
  try {
    const likes = await RoommateLike.find({
      receiver: req.user!._id,
      status: "pending",
    }).populate({ path: "sender", select: "name avatarUrl username" });

    const senderIds = likes.map((l) => (l.sender as any)._id);
    const profiles = await RoommateProfile.find({
      user: { $in: senderIds },
    }).lean();

    // Прикрепляем комментарий к анкете
    const result = profiles.map((profile: any) => {
      const like = likes.find(
        (l) => (l.sender as any)._id.toString() === profile.user.toString(),
      );
      return { ...profile, comment: like ? like.comment : undefined };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/roommate/matches — взаимные лайки
router.get("/matches", requireAuth, async (req: Request, res: Response) => {
  try {
    const myId = req.user!._id;
    const matches = await RoommateLike.find({
      $or: [{ sender: myId }, { receiver: myId }],
      status: "matched",
    });

    const matchedUserIds = matches.map((m) =>
      m.sender.toString() === myId.toString() ? m.receiver : m.sender,
    );

    const profiles = await RoommateProfile.find({
      user: { $in: matchedUserIds },
    }).populate("user", "name avatarUrl email");

    res.json(profiles);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/roommate/action — принять или отклонить входящий лайк
router.post("/action", requireAuth, async (req: Request, res: Response) => {
  try {
    const { targetUserId, action } = req.body;
    const myId = req.user!._id;

    if (action === "reject") {
      await RoommateLike.findOneAndUpdate(
        { sender: targetUserId, receiver: myId },
        { status: "rejected" },
      );
      return res.json({ success: true, matched: false });
    }

    await RoommateLike.updateMany(
      {
        $or: [
          { sender: myId, receiver: targetUserId },
          { sender: targetUserId, receiver: myId },
        ],
      },
      { status: "matched" },
    );

    await RoommateLike.findOneAndUpdate(
      { sender: myId, receiver: targetUserId },
      { status: "matched" },
      { upsert: true },
    );

    res.json({ success: true, matched: true });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/roommate/incoming-count
router.get(
  "/incoming-count",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const count = await RoommateLike.countDocuments({
        receiver: req.user!._id,
        status: "pending",
      });
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

export default router;
