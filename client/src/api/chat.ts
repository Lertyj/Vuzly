import api from "./axios";

export interface ChatUser {
  _id: string;
  name: string;
  email: string;

  avatarUrl?: string;
  username?: string; // <-- ДОБАВИЛИ
  isVerifiedBadge?: boolean;
}

export interface ChatMessage {
  _id: string;
  conversation: string;
  sender: string;
  text: string;
  imageUrls?: string[];
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: string;
  replyTo?: ChatMessage | null;
}

export interface Conversation {
  _id: string;
  participants: ChatUser[];
  lastMessage?: ChatMessage;
  unread: string[];
  deletedFor: string[];
  wallpaper: string;
  updatedAt: string;
}
export const editMessage = async (
  convId: string,
  msgId: string,
  text: string,
): Promise<ChatMessage> => {
  const { data } = await api.patch(`/chat/${convId}/messages/${msgId}`, {
    text,
  });
  return data;
};

export const deleteMessage = async (
  convId: string,
  msgId: string,
): Promise<ChatMessage> => {
  const { data } = await api.delete(`/chat/${convId}/messages/${msgId}`);
  return data;
};

export const deleteConversation = async (convId: string): Promise<void> => {
  await api.delete(`/chat/${convId}`);
};

export const updateWallpaper = async (
  convId: string,
  wallpaper: string,
): Promise<Conversation> => {
  const { data } = await api.patch(`/chat/${convId}/wallpaper`, { wallpaper });
  return data;
};
export const getConversations = async (): Promise<Conversation[]> => {
  const { data } = await api.get("/chat");
  return data;
};
export const markChatAsRead = async (id: string): Promise<void> => {
  await api.patch(`/chat/${id}/read`);
};
export const getUnreadChatsCount = async (): Promise<number> => {
  const { data } = await api.get("/chat/unread-total");
  return data.count;
};
export const startConversation = async (
  userId: string,
): Promise<{ _id: string }> => {
  const { data } = await api.post(`/chat/start/${userId}`);
  return data;
};

export const getMessages = async (
  conversationId: string,
): Promise<ChatMessage[]> => {
  const { data } = await api.get(`/chat/${conversationId}/messages`);
  return data;
};

export const sendMessage = async (
  conversationId: string,
  text: string,
  imageUrls?: string[], // <-- ДОБАВИЛИ
  replyTo: string | null = null,
): Promise<ChatMessage> => {
  const { data } = await api.post(`/chat/${conversationId}/messages`, {
    text,
    imageUrls,
    replyTo, // <-- Передаем на бэкенд
  });
  return data;
};

export const getConversationById = async (
  id: string,
): Promise<Conversation> => {
  const { data } = await api.get(`/chat/${id}`);
  return data;
};
