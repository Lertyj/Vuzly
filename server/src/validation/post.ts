import { z } from "zod";

export const createPostSchema = z.object({
  title: z.string().trim().min(3, "Заголовок минимум 3 символа").max(120),
  description: z
    .string()
    .trim()
    .min(5, "Описание минимум 5 символов")
    .max(2000),
  category: z.enum(["job", "food", "fun", "teammate"]),
  price: z.number().nonnegative().optional(),
  imageUrl: z
    .string()
    .max(500)
    .refine(
      (v) => v === "" || v.startsWith("/uploads/") || /^https?:\/\//i.test(v),
      "Некорректный URL картинки",
    )
    .optional(),
  tags: z.array(z.string().trim().max(20)).max(5).optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;

export const updatePostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Заголовок минимум 3 символа")
    .max(120)
    .optional(),
  description: z
    .string()
    .trim()
    .min(5, "Описание минимум 5 символов")
    .max(2000)
    .optional(),
  category: z.enum(["job", "food", "fun", "teammate"]).optional(),
  price: z.number().nonnegative().optional(),
  imageUrl: z
    .string()
    .max(500)
    .refine(
      (v) => v === "" || v.startsWith("/uploads/") || /^https?:\/\//i.test(v),
      "Некорректный URL картинки",
    )
    .optional(),
  tags: z.array(z.string().trim().max(20)).max(5).optional(),
});

export type UpdatePostInput = z.infer<typeof updatePostSchema>;
