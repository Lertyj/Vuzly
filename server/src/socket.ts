import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import * as cookie from "cookie";
import { verifyToken } from "./utils/jwt";
import User from "./models/User";
import * as Sentry from "@sentry/node";
let io: Server;

export const initSocket = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  // Мидлвар для проверки JWT из куки
  io.use(async (socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie;
      if (!rawCookie) return next(new Error("Нет куки"));

      const parsed = cookie.parse(rawCookie);
      const token = parsed[process.env.COOKIE_NAME || "studhub_token"];
      if (!token) return next(new Error("Нет токена"));

      const payload = verifyToken(token);
      const user = await User.findById(payload.userId);
      if (!user) return next(new Error("Пользователь не найден"));

      // Сохраняем ID пользователя прямо в сокет
      socket.data.userId = user._id.toString();
      next();
    } catch (err) {
      next(new Error("Ошибка авторизации сокета"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("error", (error) => {
      Sentry.captureException(error);
    });
    const userId = socket.data.userId;

    socket.join(userId);

    socket.on("disconnect", () => {});
  });

  return io;
};

export { io };
