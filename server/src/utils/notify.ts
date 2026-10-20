import Notification, { NotificationType } from "../models/Notification";
import { Types } from "mongoose";
import { io } from "../socket";
interface CreateNotificationInput {
  recipient: Types.ObjectId | string;
  sender: Types.ObjectId | string;
  type: NotificationType;
  post?: Types.ObjectId | string;
}

export const createNotification = async (data: CreateNotificationInput) => {
  try {
    // Не создаём уведомление самому себе
    if (data.recipient.toString() === data.sender.toString()) return null;

    const notification = await Notification.create({
      recipient: data.recipient,
      sender: data.sender,
      type: data.type,
      ...(data.post !== undefined && { post: data.post }),
    });
    if (notification) {
      // Отправляем уведомление получателю
      io.to(data.recipient.toString()).emit("new_notification");
    }
    return notification;
  } catch (err) {
    console.error("Не удалось создать уведомление:", err);
    return null;
  }
};
