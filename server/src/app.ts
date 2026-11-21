import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import chatRouter from "./routes/chat";
import authRouter from "./routes/auth";
import usersRouter from "./routes/users";
import postsRouter from "./routes/posts";
import uploadsRouter from "./routes/uploads";
import notificationsRouter from "./routes/notifications";
import commentsRouter from "./routes/comments";
import { apiLimiter } from "./middleware/rateLimit";
import adminRouter from "./routes/admin";
import savedRouter from "./routes/saved";
import * as Sentry from "@sentry/node";
import helmet from "helmet"; // <-- Добавили
import { sanitizeMiddleware } from "./middleware/sanitize";
import hpp from "hpp"; // <-- Добавили
import pushRouter from "./routes/push";
import roommateRouter from "./routes/roommate"; // <-- ИМПОРТ
import pingRouter from "./routes/ping";
const app = express();
app.set("trust proxy", 1);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.set("etag", false);

app.use(helmet({ crossOriginResourcePolicy: false })); // Разрешаем отдавать картинки

// CORS и парсинг
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json({ limit: "10kb" })); // Ограничиваем размер JSON-запроса (защита от переполнения)
app.use(cookieParser());

// Защита от NoSQL-инъекций (удаляет $ и точки из req.body, req.query, req.params)
app.use(sanitizeMiddleware);

// Защита от HTTP Parameter Pollution (когда ?id=1&id=2 превращается в массив)
app.use(hpp());
// API не кэшируется
app.use("/api", apiLimiter, (_req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate");
  next();
});

app.get("/", (_req, res) => {
  res.send("API is running");
});
app.use("/api/saved", savedRouter);
app.use("/api/comments", commentsRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/posts", postsRouter);
app.use("/api/uploads", uploadsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/admin", adminRouter);
app.use("/api/chat", chatRouter);
app.use("/api/push", pushRouter);
app.use("/api/roommate", roommateRouter); // <-- ПОДКЛЮЧЕНИЕ
app.use("/api/ping", pingRouter);
Sentry.setupExpressErrorHandler(app);
export default app;
