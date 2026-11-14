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

// PATCH /api/roommate/me/status — деактивация / активация
router.patch("/me/status", requireAuth, async (req: Request, res: Response) => {
  try {
    const { isActive } = req.body;
    const profile = await RoommateProfile.findOneAndUpdate(
      { user: req.user!._id },
      { isActive },
      { new: true },
    );
    if (!profile) return res.status(404).json({ message: "Анкета не найдена" });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// DELETE /api/roommate/me — полное удаление анкеты
router.delete("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    await RoommateProfile.findOneAndDelete({ user: req.user!._id });
    // Также удаляем все лайки, связанные с этим юзером
    await RoommateLike.deleteMany({
      $or: [{ sender: req.user!._id }, { receiver: req.user!._id }],
    });
    res.json({ message: "Анкета и все лайки удалены" });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/roommate/match — анкеты для свайпа
// GET /api/roommate/match — анкеты для свайпа (ВЗАИМНЫЙ ФИЛЬТР)
router.get("/match", requireAuth, async (req: Request, res: Response) => {
  try {
    const myProfile = await RoommateProfile.findOne({
      user: req.user!._id,
    }).lean();
    if (!myProfile) return res.json([]);

    const myLikes = await RoommateLike.find({ sender: req.user!._id }).select(
      "receiver",
    );
    const excludedIds = myLikes.map((like) => like.receiver);
    excludedIds.push(req.user!._id);

    // МАТРИЦА СОВМЕСТИМОСТИ
    // 1. Кого хочу видеть Я (Viewer accepts Target)
    const viewerAcceptsTarget =
      myProfile.oppositeGender === true
        ? {} // Если я "Без разницы", я принимаю всех
        : { gender: myProfile.gender }; // Если я "Только однополые", принимаю только свой пол

    // 2. Кто хочет видеть МЕНЯ (Target accepts Viewer)
    const targetAcceptsViewer = {
      $or: [
        { oppositeGender: true }, // Цели "Без разницы" принимают меня
        { gender: myProfile.gender }, // Цели "Только однополые" принимают меня, если мой пол совпадает с их полом
      ],
    };

    // Объединяем условия: И я хочу их, И они хотят меня
    const filter = {
      user: { $nin: excludedIds },
      firstName: { $exists: true, $ne: "" },
      isActive: true,
      $and: [viewerAcceptsTarget, targetAcceptsViewer],
    };

    const profiles = await RoommateProfile.find(filter).populate(
      "user",
      "name email avatarUrl",
    );

    res.json(profiles);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/roommate/like — лайк или дизлайк
router.post("/like", requireAuth, async (req: Request, res: Response) => {
  try {
    const { targetUserId, comment, isDislike } = req.body;
    const senderId = req.user!._id;

    if (isDislike) {
      await RoommateLike.findOneAndUpdate(
        { sender: senderId, receiver: targetUserId },
        { status: "rejected" },
        { upsert: true },
      );
      return res.json({ success: true, matched: false });
    }

    await RoommateLike.findOneAndUpdate(
      { sender: senderId, receiver: targetUserId },
      { status: "pending", comment },
      { upsert: true },
    );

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

// GET /api/roommate/incoming
router.get("/incoming", requireAuth, async (req: Request, res: Response) => {
  try {
    const likes = await RoommateLike.find({
      receiver: req.user!._id,
      status: "pending",
    }).populate({ path: "sender", select: "name avatarUrl username" });

    const senderIds = likes.map((l) => (l.sender as any)._id);
    // Показываем только активные анкеты
    const profiles = await RoommateProfile.find({
      user: { $in: senderIds },
      isActive: true,
    }).lean();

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

// GET /api/roommate/matches
router.get("/matches", requireAuth, async (req: Request, res: Response) => {
  try {
    const myId = req.user!._id;
    const matches = await RoommateLike.find({
      $or: [{ sender: myId }, { receiver: myId }],
      status: "matched",
    });

    const matchedUserIdsSet = new Set<string>();
    matches.forEach((m) => {
      const otherId =
        m.sender.toString() === myId.toString()
          ? m.receiver.toString()
          : m.sender.toString();
      matchedUserIdsSet.add(otherId);
    });

    // Показываем только активные анкеты
    const profiles = await RoommateProfile.find({
      user: { $in: Array.from(matchedUserIdsSet) },
      isActive: true,
    }).populate("user", "name avatarUrl email");

    res.json(profiles);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/roommate/action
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
