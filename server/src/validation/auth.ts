import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Имя минимум 2 символа")
    .max(50, "Имя максимум 50 символов"),
  email: z.string().trim().toLowerCase().email("Некорректный email"),
  password: z
    .string()
    .min(6, "Пароль минимум 6 символов")
    .max(72, "Пароль максимум 72 символа"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Некорректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
