import React, { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth";
import { AuthUser } from "../api/auth";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<any>;
  register: (
    name: string,
    username: string,
    email: string,
    password: string,
  ) => Promise<any>;

  logout: () => Promise<void>;
  updateUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchUser = async (retries = 3) => {
      try {
        const user = await authApi.getMe();
        if (isMounted) setUser(user);
      } catch (err: any) {
        if (!isMounted) return;

        // Если сервер вернул 401, значит куки реально нет или она протухла
        if (err.response?.status === 401) {
          setUser(null);
        }
        // Если ошибка сети или сервер спит (5xx), пробуем еще раз
        else if (retries > 0) {
          console.log(
            `Сервер просыпается (осталось попыток: ${retries})... Ждем 4 секунды.`,
          );
          setTimeout(() => fetchUser(retries - 1), 4000);
          return; // Не отключаем loading, чтобы MainLayout показывал "Загрузку"
        } else {
          setUser(null); // Если 3 попытки не помогли
        }
      } finally {
        if (isMounted && retries === 3) setLoading(false);
      }
    };

    fetchUser();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    setUser(data.user);
    return data; // <-- Возвращаем весь ответ (включая token)
  };

  const register = async (
    name: string,
    username: string,
    email: string,
    password: string,
  ) => {
    const data = await authApi.register({ name, username, email, password });
    // Не ставим юзера сразу, так как нужно подтверждение почты, просто возвращаем data
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  };

  const updateUser = (u: AuthUser) => setUser(u);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
