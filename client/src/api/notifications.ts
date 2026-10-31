import api from "./axios";

export type NotificationType = "like" | "follow" | "comment" | "roommate_like";
export interface NotificationSender {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  username?: string;
}

export interface NotificationPost {
  _id: string;
  title: string;
  category: string;
  imageUrl?: string;
}

export interface AppNotification {
  _id: string;
  recipient: string;
  sender: NotificationSender;
  type: NotificationType;
  post?: NotificationPost | null;
  read: boolean;
  createdAt: string;
}

export const getNotifications = async (): Promise<AppNotification[]> => {
  const { data } = await api.get("/notifications");
  return data;
};

export const getUnreadCount = async (): Promise<number> => {
  const { data } = await api.get<{ count: number }>(
    "/notifications/unread-count",
  );
  return data.count;
};

export const markAllRead = async (): Promise<void> => {
  await api.patch("/notifications/read-all");
};

export const markRead = async (id: string): Promise<void> => {
  await api.patch(`/notifications/${id}/read`);
};
