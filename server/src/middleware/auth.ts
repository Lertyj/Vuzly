import { Request, Response, NextFunction } from "express";
import { verifyToken, JwtPayload } from "../utils/jwt";
import User, { IUser } from "../models/User";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

const COOKIE_NAME = process.env.COOKIE_NAME || "studhub_token";

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    let token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      const header = req.headers.authorization;
      if (header?.startsWith("Bearer ")) {
        token = header.slice(7);
      }
    }

    if (!token) {
      return res.status(401).json({ message: "Требуется авторизация" });
    }

    const payload: JwtPayload = verifyToken(token);
    const user = await User.findById(payload.userId);
    if (!user) {
      return res.status(401).json({ message: "Пользователь не найден" });
    }

    req.user = user;
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Невалидный или просроченный токен" });
  }
};
