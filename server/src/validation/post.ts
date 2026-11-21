import { z } from "zod";

const basePostSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(2000),
  category: z.enum(["job", "food", "fun", "teammate", "general", "services"]),
  price: z.number().nonnegative().optional(),
  salaryMin: z.number().nonnegative().optional(),
  salaryMax: z.number().nonnegative().optional(),
  discount: z.string().max(50).optional(),
  budget: z.number().nonnegative().optional(),
  imageUrl: z.string().max(500).optional(),
  imageUrls: z.array(z.string().max(500)).max(6, "Максимум 6 фото").optional(),
  tags: z.array(z.string().trim().max(20)).max(5).optional(),
  serviceType: z.enum(["provide", "need"]).optional(),
  address: z.string().max(200).optional(),
  nearby: z.string().max(100, "Максимум 100 символов").optional(),
});

export const createPostSchema = basePostSchema;
export const updatePostSchema = basePostSchema.partial();
