import UserAction from "../models/UserAction";
import { Request } from "express";

export const logAction = async (
  req: Request,
  action: string,
  details?: Record<string, any>,
) => {
  try {
    UserAction.create({
      user: req.user?._id,
      action,
      details,
      ip: req.ip,
    }).catch(() => {});
  } catch (err) {
    // Игнорируем ошибки логгера
  }
};
