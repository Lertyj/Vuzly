import { z } from "zod";

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(50).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(20)
    .regex(/^[a-z0-9_]+$/, "Только латиница, цифры и _")
    .optional(), // <-- ДОБАВИЛИ
  email: z.string().trim().toLowerCase().email().optional(),
  avatarUrl: z.string().url().optional().or(z.literal("")),
  bio: z
    .string()
    .max(160, "Описание не должно превышать 160 символов")
    .optional(), // <-- ДОБАВИЛИ
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
