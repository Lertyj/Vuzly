import { Router, Request, Response } from "express";
import Post from "../models/Post";
import User from "../models/User";
import Comment from "../models/Comment";
import { requireAuth } from "../middleware/auth";
import { optionalAuth } from "../middleware/optionalAuth";
import { validate } from "../middleware/validate";
import { createPostSchema, updatePostSchema } from "../validation/post";
import { createCommentSchema } from "../validation/comment";
import { createNotification } from "../utils/notify";
import cache, {
  invalidatePostsCache,
  invalidateCommentsCache,
} from "../utils/cache";
import { logAction } from "../utils/logger";
import { sendPushNotification } from "../utils/push";
import { optimizeCloudinaryUrl } from "../utils/optimizeImage";
import { getCoordinates } from "../utils/geocode";

const router = Router();

// ДОБАВИЛИ location В СПИСОК ПОЛЕЙ
const POST_FIELDS =
  "title description category price salaryMin salaryMax discount budget address nearby location serviceType imageUrl imageUrls tags author likes commentsCount originalPost createdAt";

const serializePost = (
  post: any,
  currentUserId?: string,
  savedPosts?: string[],
  repostedOriginalIds?: string[],
  following?: string[],
) => {
  const obj = post.toObject ? post.toObject() : post;
  const likes: string[] = (obj.likes || []).map((id: any) => id.toString());
  const isSaved = savedPosts ? savedPosts.includes(obj._id.toString()) : false;
  const isFollowingAuthor = following
    ? following.includes(obj.author?._id?.toString())
    : false;

  const originalId = obj.originalPost
    ? (obj.originalPost._id || obj.originalPost).toString()
    : obj._id.toString();
  const isReposted = repostedOriginalIds
    ? repostedOriginalIds.includes(originalId)
    : false;

  // УМНАЯ ЛОГИКА ДЛЯ СТАРЫХ ПОСТОВ
  let finalImageUrls = obj.imageUrls || [];
  if (finalImageUrls.length === 0 && obj.imageUrl) {
    finalImageUrls = [obj.imageUrl];
  }
  const optimizedImageUrls = finalImageUrls.map((url: string) =>
    optimizeCloudinaryUrl(url),
  );
  const optimizedImageUrl = optimizeCloudinaryUrl(obj.imageUrl);

  return {
    ...obj,
    imageUrl: optimizedImageUrl, // <-- Оптимизированная старая картинка
    imageUrls: optimizedImageUrls,
    likes: undefined,
    likesCount: likes.length,
    isLiked: currentUserId ? likes.includes(currentUserId) : false,
    isSaved,
    isReposted,
    isFollowingAuthor,
  };
};

const buildFilter = (
  query: Record<string, any>,
  base: Record<string, any> = {},
) => {
  const filter: Record<string, any> = { ...base };
  if (query.category && query.category !== "all")
    filter.category = query.category;
  if (query.search && typeof query.search === "string" && query.search.trim()) {
    const rx = new RegExp(query.search.trim(), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }
  if (query.tag) filter.tags = query.tag;

  // Фильтр по цене (актуален для general, fun, job)
  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }
  if (query.nearby && typeof query.nearby === "string" && query.nearby.trim()) {
    const rx = new RegExp(query.nearby.trim(), "i");
    filter.nearby = rx;
  }
  if (query.hasLocation === "true") {
    filter.location = { $exists: true, $ne: null };
  }
  return filter;
};

const buildSort = (sort?: string): Record<string, 1 | -1> => {
  if (sort === "old") return { createdAt: 1 };
  if (sort === "price_asc") return { price: 1 };
  if (sort === "price_desc") return { price: -1 };
  return { createdAt: -1 };
};

const getRepostedIds = async (userId?: string) => {
  if (!userId) return [];
  const reposts = await Post.find({
    author: userId,
    originalPost: { $ne: null },
  })
    .select("originalPost")
    .lean();
  return reposts.map((r) => r.originalPost!.toString());
};

// GET /api/posts
router.get("/", optionalAuth, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    const isFirstPage = page === 1;

    const cacheKey = `posts:all:${req.query.category || "all"}:${req.query.search || ""}:${req.query.tag || ""}:${req.query.minPrice || ""}:${req.query.maxPrice || ""}:${req.query.sort || "new"}:${req.query.nearby || ""}`;
    const following =
      req.user?.following?.map((id: any) => id.toString()) || [];

    let rawPosts: any[] = [];
    let totalCount = 0;

    if (isFirstPage) {
      const cached = cache.get<{ posts: any[]; total: number }>(cacheKey);
      if (cached) {
        rawPosts = cached.posts;
        totalCount = cached.total;
      }
    }

    if (!rawPosts.length) {
      const filter = buildFilter(req.query, { originalPost: null });
      const [foundPosts, count] = await Promise.all([
        Post.find(filter)
          .sort(buildSort(req.query.sort as string))
          .skip(skip)
          .limit(limit)
          .select(POST_FIELDS)
          .lean()
          .populate("author", "name username avatarUrl isVerifiedBadge")
          .populate({
            path: "originalPost",
            populate: {
              path: "author",
              select: "name username avatarUrl isVerifiedBadge",
            },
          }),
        Post.countDocuments(filter),
      ]);
      rawPosts = foundPosts;
      totalCount = count;
      if (isFirstPage)
        cache.set(cacheKey, { posts: rawPosts, total: totalCount });
    }

    const userId = req.user?._id.toString();
    const savedPosts =
      req.user?.savedPosts?.map((id: any) => id.toString()) || [];
    const repostedIds = await getRepostedIds(userId);

    res.json({
      posts: rawPosts.map((p) =>
        serializePost(p, userId, savedPosts, repostedIds, following),
      ),
      total: totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
      hasMore: page * limit < totalCount,
    });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/posts/recommended
router.get(
  "/recommended",
  optionalAuth,
  async (req: Request, res: Response) => {
    try {
      const cacheKey = `posts:recommended`;
      let rawPosts = cache.get<any[]>(cacheKey);
      const following =
        req.user?.following?.map((id: any) => id.toString()) || [];

      if (!rawPosts) {
        rawPosts = await Post.find({ originalPost: null })
          .sort({ likesCount: -1, commentsCount: -1, createdAt: -1 })
          .limit(20)
          .select(POST_FIELDS)
          .lean()
          .populate("author", "name username avatarUrl isVerifiedBadge")
          .populate({
            path: "originalPost",
            populate: {
              path: "author",
              select: "name username avatarUrl isVerifiedBadge",
            },
          });
        cache.set(cacheKey, rawPosts, 600);
      }

      const userId = req.user?._id.toString();
      const savedPosts =
        req.user?.savedPosts?.map((id: any) => id.toString()) || [];
      const repostedIds = await getRepostedIds(userId);

      res.json({
        posts: rawPosts.map((p) =>
          serializePost(p, userId, savedPosts, repostedIds, following),
        ),
        hasMore: false,
      });
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// GET /api/posts/mine
router.get("/mine", requireAuth, async (req: Request, res: Response) => {
  try {
    const type = req.query.type === "reposts" ? "reposts" : "posts";
    const filter =
      type === "reposts"
        ? { author: req.user!._id, originalPost: { $ne: null } }
        : { author: req.user!._id, originalPost: null };
    const following =
      req.user?.following?.map((id: any) => id.toString()) || [];

    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .select(POST_FIELDS)
      .lean()
      .populate("author", "name username avatarUrl isVerifiedBadge")
      .populate({
        path: "originalPost",
        populate: {
          path: "author",
          select: "name username avatarUrl isVerifiedBadge",
        },
      });

    const userId = req.user!._id.toString();
    const savedPosts =
      req.user!.savedPosts?.map((id: any) => id.toString()) || [];
    const repostedIds = await getRepostedIds(userId);
    res.json(
      posts.map((p) =>
        serializePost(p, userId, savedPosts, repostedIds, following),
      ),
    );
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/posts/following
router.get("/following", requireAuth, async (req: Request, res: Response) => {
  try {
    const me = await User.findById(req.user!._id).lean();
    if (!me) return res.status(404).json({ message: "Пользователь не найден" });

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    const following =
      req.user?.following?.map((id: any) => id.toString()) || [];

    const filter = buildFilter(req.query, {
      author: { $in: me.following },
      originalPost: null,
    });
    const [posts, totalCount] = await Promise.all([
      Post.find(filter)
        .sort(buildSort(req.query.sort as string))
        .skip(skip)
        .limit(limit)
        .select(POST_FIELDS)
        .lean()
        .populate("author", "name username avatarUrl isVerifiedBadge")
        .populate({
          path: "originalPost",
          populate: {
            path: "author",
            select: "name username avatarUrl isVerifiedBadge",
          },
        }),
      Post.countDocuments(filter),
    ]);

    const userId = req.user!._id.toString();
    const savedPosts =
      req.user!.savedPosts?.map((id: any) => id.toString()) || [];
    const repostedIds = await getRepostedIds(userId);

    res.json({
      posts: posts.map((p) =>
        serializePost(p, userId, savedPosts, repostedIds, following),
      ),
      total: totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
      hasMore: page * limit < totalCount,
    });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/posts/user/:userId
router.get(
  "/user/:userId",
  optionalAuth,
  async (req: Request, res: Response) => {
    try {
      const userIdParam = req.params.userId as string;
      const type = req.query.type === "reposts" ? "reposts" : "posts";
      const filter =
        type === "reposts"
          ? { author: userIdParam, originalPost: { $ne: null } }
          : { author: userIdParam, originalPost: null };

      const cacheKey = `posts:user:${userIdParam}:${type}`;
      let rawPosts = cache.get<any[]>(cacheKey);
      const following =
        req.user?.following?.map((id: any) => id.toString()) || [];

      if (!rawPosts) {
        rawPosts = await Post.find(filter)
          .sort({ createdAt: -1 })
          .select(POST_FIELDS)
          .lean()
          .populate("author", "name username avatarUrl isVerifiedBadge")
          .populate({
            path: "originalPost",
            populate: {
              path: "author",
              select: "name username avatarUrl isVerifiedBadge",
            },
          });
        cache.set(cacheKey, rawPosts);
      }

      const userId = req.user?._id.toString();
      const savedPosts =
        req.user?.savedPosts?.map((id: any) => id.toString()) || [];
      const repostedIds = await getRepostedIds(userId);
      res.json(
        rawPosts.map((p) =>
          serializePost(p, userId, savedPosts, repostedIds, following),
        ),
      );
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// GET /api/posts/:id
router.get("/:id", optionalAuth, async (req: Request, res: Response) => {
  try {
    const postId = req.params.id as string;
    const cacheKey = `posts:single:${postId}`;
    let rawPost = cache.get<any>(cacheKey);

    if (!rawPost) {
      rawPost = await Post.findById(postId)
        .select(POST_FIELDS)
        .lean()
        .populate("author", "name username avatarUrl isVerifiedBadge")
        .populate({
          path: "originalPost",
          populate: {
            path: "author",
            select: "name username avatarUrl isVerifiedBadge",
          },
        });
      if (!rawPost) return res.status(404).json({ message: "Пост не найден" });
      cache.set(cacheKey, rawPost);
    }
    const following =
      req.user?.following?.map((id: any) => id.toString()) || [];

    const userId = req.user?._id.toString();
    const savedPosts =
      req.user?.savedPosts?.map((id: any) => id.toString()) || [];
    const repostedIds = await getRepostedIds(userId);
    res.json(
      serializePost(rawPost, userId, savedPosts, repostedIds, following),
    );
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/posts
router.post(
  "/",
  requireAuth,
  validate(createPostSchema),
  async (req: Request, res: Response) => {
    try {
      const {
        title,
        description,
        category,
        price,
        salaryMin,
        salaryMax,
        discount,
        budget,
        address,
        nearby,
        imageUrl,
        imageUrls,
        serviceType,
        tags,
      } = req.body;

      if (
        category === "job" &&
        !["company", "admin", "manager"].includes(req.user!.role)
      ) {
        return res.status(403).json({
          message: "Только компании или менеджеры могут публиковать вакансии",
        });
      }

      if (
        category === "food" &&
        !["entrepreneur", "admin", "manager"].includes(req.user!.role)
      ) {
        return res.status(403).json({
          message:
            "Только предприниматели или менеджеры могут публиковать предложения еды",
        });
      }
      if (
        category === "fun" &&
        !["event_entrepreneur", "admin", "manager"].includes(req.user!.role)
      ) {
        return res.status(403).json({
          message:
            "Только организаторы или менеджеры могут публиковать развлечения",
        });
      }

      let location;
      if (address) {
        const coords = await getCoordinates(address);
        if (coords) {
          location = coords;
        }
      }

      const post = await Post.create({
        title,
        description,
        category,
        price,
        salaryMin,
        salaryMax,
        discount,
        budget,
        nearby,
        address,
        location, // <-- СОХРАНЯЕМ КООРДИНАТЫ
        imageUrl: imageUrl || "",
        imageUrls: imageUrls || [],
        tags: tags || [],
        serviceType,
        author: req.user!._id,
      });
      const populated = await post.populate(
        "author",
        "name username avatarUrl isVerifiedBadge",
      );
      invalidatePostsCache();
      logAction(req, "create_post", { postId: post._id, title });
      res.status(201).json(serializePost(populated, req.user!._id.toString()));
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);

// POST /api/posts/:id/repost
router.post("/:id/repost", requireAuth, async (req: Request, res: Response) => {
  try {
    const original = await Post.findById(req.params.id);
    if (!original) return res.status(404).json({ message: "Пост не найден" });

    if (original.originalPost) {
      return res.status(400).json({ message: "Нельзя репостить репост" });
    }

    const existingRepost = await Post.findOne({
      author: req.user!._id,
      originalPost: original._id,
    });

    if (existingRepost) {
      await existingRepost.deleteOne();
      invalidatePostsCache();
      return res.json({ isReposted: false });
    }

    await Post.create({
      title: original.title,
      description: original.description,
      category: original.category,
      price: original.price,
      salaryMin: original.salaryMin,
      salaryMax: original.salaryMax,
      discount: original.discount,
      budget: original.budget,
      imageUrl: original.imageUrl,
      imageUrls: original.imageUrls,
      tags: original.tags,
      location: original.location, // <-- КОПИРУЕМ КООРДИНАТЫ ПРИ РЕПОСТЕ
      author: req.user!._id,
      originalPost: original._id,
    });

    invalidatePostsCache();
    res.json({ isReposted: true });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// PATCH /api/posts/:id
router.patch(
  "/:id",
  requireAuth,
  validate(updatePostSchema),
  async (req: Request, res: Response) => {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ message: "Пост не найден" });
      if (
        post.author.toString() !== req.user!._id.toString() &&
        !["admin", "manager"].includes(req.user!.role)
      ) {
        return res
          .status(403)
          .json({ message: "Нет прав на редактирование/удаление" });
      }

      const {
        title,
        description,
        category,
        price,
        salaryMin,
        salaryMax,
        discount,
        budget,
        address,
        serviceType,
        nearby,
        imageUrl,
        imageUrls,
        tags,
      } = req.body;

      if (title !== undefined) post.title = title;
      if (description !== undefined) post.description = description;
      if (category !== undefined) post.category = category;
      if (price !== undefined) post.price = price;
      if (salaryMin !== undefined) post.salaryMin = salaryMin;
      if (salaryMax !== undefined) post.salaryMax = salaryMax;
      if (discount !== undefined) post.discount = discount;
      if (budget !== undefined) post.budget = budget;
      if (nearby !== undefined) post.nearby = nearby;
      if (serviceType !== undefined) post.serviceType = serviceType;
      if (imageUrl !== undefined) post.imageUrl = imageUrl;
      if (imageUrls !== undefined) post.imageUrls = imageUrls;
      if (tags !== undefined) post.tags = tags;

      // Если изменился адрес, обновляем координаты
      if (address !== undefined) {
        post.address = address;
        if (address) {
          const coords = await getCoordinates(address);
          if (coords) {
            post.location = coords;
          }
        } else {
          post.location = undefined;
        }
      }

      await post.save();
      const populated = await post.populate(
        "author",
        "name username avatarUrl isVerifiedBadge",
      );
      invalidatePostsCache();
      res.json(serializePost(populated, req.user!._id.toString()));
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);

// DELETE /api/posts/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Пост не найден" });
    if (
      post.author.toString() !== req.user!._id.toString() &&
      !["admin", "manager"].includes(req.user!.role)
    ) {
      return res.status(403).json({ message: "Нет прав" });
    }

    await post.deleteOne();
    await Comment.deleteMany({ post: post._id });
    invalidatePostsCache();
    invalidateCommentsCache(post._id.toString());
    res.json({ message: "Удалено" });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// POST /api/posts/:id/like
router.post("/:id/like", requireAuth, async (req: Request, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Пост не найден" });

    const userId = req.user!._id;
    const alreadyLiked = post.likes.some(
      (id) => id.toString() === userId.toString(),
    );

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        (id) => id.toString() !== userId.toString(),
      );
      post.likesCount = Math.max(0, post.likesCount - 1);
    } else {
      post.likes.push(userId);
      post.likesCount += 1;
      await createNotification({
        recipient: post.author,
        sender: userId,
        type: "like",
        post: post._id,
      });
      await sendPushNotification(post.author.toString(), {
        title: "Новый лайк!",
        body: `Кому-то понравился твой пост «${post.title}»`,
        url: `/post/${post._id}`,
      });
    }
    await post.save();
    invalidatePostsCache();
    res.json({ likesCount: post.likesCount, isLiked: !alreadyLiked });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
});

// GET /api/posts/:id/comments
router.get(
  "/:id/comments",
  optionalAuth,
  async (req: Request, res: Response) => {
    try {
      const postId = req.params.id as string;
      const cacheKey = `comments:${postId}`;

      cache.del(cacheKey); // Сбрасываем кэш, чтобы всегда тянуть свежее из БД

      let comments = cache.get<any[]>(cacheKey);

      if (!comments) {
        comments = await Comment.find({ post: postId })
          .sort({ createdAt: 1 })
          .lean()
          .populate("author", "name username avatarUrl isVerifiedBadge");
        cache.set(cacheKey, comments);
      }

      const userId = req.user?._id.toString();
      const result = comments.map((c: any) => {
        const likes = (c.likes || []).map((id: any) => id.toString());
        return {
          ...c,
          likes: undefined,
          likesCount: likes.length,
          isLiked: userId ? likes.includes(userId) : false,
          isMine: userId ? c.author?._id?.toString() === userId : false,
        };
      });

      res.json(result);
    } catch (err) {
      res.status(500).json({ message: (err as Error).message });
    }
  },
);

// POST /api/posts/:id/comments
// POST /api/posts/:id/comments
router.post(
  "/:id/comments",
  requireAuth,
  validate(createCommentSchema),
  async (req: Request, res: Response) => {
    try {
      const postId = req.params.id as string;
      const post = await Post.findById(postId);
      if (!post) return res.status(404).json({ message: "Пост не найден" });

      const { text, parentId } = req.body; // Достаем parentId

      let finalParentId = null;

      // Если это ответ, проверяем: на корневой отвечают или на вложенный?
      if (parentId) {
        const parentComment = await Comment.findById(parentId);
        if (parentComment) {
          // Если у родителя уже есть parentId, значит это ответ на вложенный.
          // Берем корень этой ветки (тот, у кого parentId === null)
          finalParentId = parentComment.parentId
            ? parentComment.parentId
            : parentComment._id;
        }
      }

      const comment = await Comment.create({
        post: post._id,
        author: req.user!._id,
        text: text,
        parentId: finalParentId, // <-- СОХРАНЯЕМ КОРНЕВОЙ ID
      });

      await Post.findByIdAndUpdate(post._id, { $inc: { commentsCount: 1 } });
      await createNotification({
        recipient: post.author,
        sender: req.user!._id,
        type: "comment",
        post: post._id,
      });

      const populated = await comment.populate(
        "author",
        "name username avatarUrl isVerifiedBadge",
      );
      invalidateCommentsCache(post._id.toString());
      invalidatePostsCache();

      res
        .status(201)
        .json({
          ...populated.toObject(),
          isMine: true,
          likesCount: 0,
          isLiked: false,
        });
    } catch (err) {
      res.status(400).json({ message: (err as Error).message });
    }
  },
);
export default router;
