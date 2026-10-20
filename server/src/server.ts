import "dotenv/config";
import * as Sentry from "@sentry/node"; // <-- Импорт Sentry
import http from "http";
import app from "./app";
import connectDB from "./config/db";
import { initSocket } from "./socket";

// Инициализация Sentry (вставь свой DSN)
Sentry.init({
  dsn: process.env.SENTRY_DSN || "",
  environment: process.env.NODE_ENV || "development",
  tracesSampleRate: 1.0,
});

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
};

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection:", reason);
  Sentry.captureException(reason);
});
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  Sentry.captureException(error);

  // Даем Sentry время отправить лог, прежде чем процесс умрет
  setTimeout(() => {
    process.exit(1);
  }, 1000);
});
start();
