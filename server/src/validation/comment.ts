import { z } from "zod";

export const createCommentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Комментарий не может быть пустым")
    .max(1000, "Максимум 1000 символов"),
  parentId: z.string().optional().nullable(), // <-- ДОБАВИЛИ
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
