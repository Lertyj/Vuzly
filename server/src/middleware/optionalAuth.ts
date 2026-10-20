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

export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    let token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      const header = req.headers.authorization;
      if (header?.startsWith("Bearer ")) token = header.slice(7);
    }
    if (!token) return next();

    const payload: JwtPayload = verifyToken(token);
    const user = await User.findById(payload.userId);
    if (user) req.user = user;
  } catch {
    // Игнорируем — просто продолжаем как гость
  }
  next();
};
