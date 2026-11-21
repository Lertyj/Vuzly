import api from "./axios";

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role?:
    | "user"
    | "admin"
    | "entrepreneur"
    | "company"
    | "event_entrepreneur"
    | "manager";
  subscriptionTier?: "none" | "plus";
  username: string;
  followersCount: number;
  followingCount: number;
  bio?: string;
  isVerifiedBadge?: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  token?: string;
}

export const register = async (payload: {
  name: string;
  email: string;
  password: string;
  username: string;
}) => {
  const { data } = await api.post("/auth/register", payload);
  return data; // Теперь возвращает { message, email }
};
export const resendCode = async (email: string) => {
  const { data } = await api.post("/auth/resend-code", { email });
  return data;
};
export const verify = async (payload: {
  email: string;
  code: string;
}): Promise<AuthResponse> => {
  const { data } = await api.post("/auth/verify", payload);
  return data;
};

export const login = async (payload: {
  email: string;
  password: string;
}): Promise<AuthResponse & { token?: string }> => {
  const { data } = await api.post("/auth/login", payload);
  return data;
};

export const logout = async (): Promise<void> => {
  await api.post("/auth/logout");
};

export const getMe = async (): Promise<AuthUser> => {
  const { data } = await api.get<{ user: AuthUser }>("/auth/me");
  return data.user;
};

export const becomeAdmin = async (
  code: string,
): Promise<{ user: AuthUser }> => {
  const { data } = await api.post("/auth/become-admin", { code });
  return data;
};
