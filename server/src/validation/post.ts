import { z } from "zod";

const basePostSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(2000),
  category: z.enum(["job", "food", "fun", "teammate", "general"]),
  price: z.number().nonnegative().optional(),
  salaryMin: z.number().nonnegative().optional(),
  salaryMax: z.number().nonnegative().optional(),
  discount: z.string().max(50).optional(),
  budget: z.number().nonnegative().optional(),
  imageUrl: z.string().max(500).optional(),
  tags: z.array(z.string().trim().max(20)).max(5).optional(),
  address: z.string().max(200).optional(),
});

export const createPostSchema = basePostSchema;
export const updatePostSchema = basePostSchema.partial();
