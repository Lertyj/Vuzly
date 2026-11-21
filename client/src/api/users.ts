import api from "./axios";
import { AuthUser } from "./auth";

export interface PublicUser {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  createdAt: string;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  isMe: boolean;
  username: string;
  bio?: string;
  subscriptionTier?: "none" | "plus";
  isVerifiedBadge?: boolean;
  role?:
    | "user"
    | "admin"
    | "entrepreneur"
    | "company"
    | "event_entrepreneur"
    | "manager";
}

export const updateMe = async (payload: {
  name?: string;
  email?: string;
  username?: string; // <--- ВОТ ЭТА СТРОКА
  avatarUrl?: string;
  bio?: string; // <-- ВОТ ЭТА СТРОКА ЧИНИТ ОШИБКУ
}): Promise<AuthUser> => {
  const { data } = await api.patch<{ user: AuthUser }>("/users/me", payload);
  return data.user;
};
export const getFollowers = async (userId: string): Promise<PublicUser[]> => {
  const { data } = await api.get(`/users/${userId}/followers`);
  return data;
};

export const getFollowing = async (userId: string): Promise<PublicUser[]> => {
  const { data } = await api.get(`/users/${userId}/following`);
  return data;
};
export const getUserProfile = async (id: string): Promise<PublicUser> => {
  const { data } = await api.get<{ user: PublicUser }>(`/users/${id}`);
  return data.user;
};

export const toggleFollow = async (
  id: string,
): Promise<{ isFollowing: boolean; followersCount: number }> => {
  const { data } = await api.post(`/users/${id}/follow`);
  return data;
};
export const searchUsers = async (q: string): Promise<PublicUser[]> => {
  if (q.trim().length < 2) return [];
  const { data } = await api.get("/users/search", { params: { q } });
  return data;
};
