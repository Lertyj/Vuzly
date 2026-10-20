import { z } from "zod";

export const updateMeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Имя минимум 2 символа")
    .max(50, "Имя максимум 50 символов")
    .optional(),
  email: z.string().trim().toLowerCase().email("Некорректный email").optional(),
  avatarUrl: z.string().url("Некорректный URL").optional().or(z.literal("")),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
