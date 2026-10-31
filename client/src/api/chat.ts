import api from "./axios";

export interface ChatUser {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface ChatMessage {
  _id: string;
  conversation: string;
  sender: string;
  text: string;
  createdAt: string;
}

export interface Conversation {
  _id: string;
  participants: ChatUser[];
  lastMessage?: ChatMessage;
  unread: string[]; // <-- ДОБАВИЛИ
  updatedAt: string;
}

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
): Promise<ChatMessage> => {
  const { data } = await api.post(`/chat/${conversationId}/messages`, { text });
  return data;
};

export const getConversationById = async (
  id: string,
): Promise<Conversation> => {
  const { data } = await api.get(`/chat/${id}`);
  return data;
};
