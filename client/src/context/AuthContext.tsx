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

    // Функция с логикой повторных попыток
    const fetchUser = async (retries = 3) => {
      try {
        const user = await authApi.getMe();
        if (isMounted) setUser(user);
      } catch (err: any) {
        if (!isMounted) return;

        // Если сервер вернул 401 (токен протух) — сбрасываем сессию
        if (err.response?.status === 401) {
          setUser(null);
        }
        // Если это сетевая ошибка (сервер спит) или 502/504 — пробуем еще раз
        else if (retries > 0) {
          console.warn(
            `Сервер не отвечает. Повторная попытка через 15 сек. (Осталось: ${retries})`,
          );
          setTimeout(() => fetchUser(retries - 1), 50000);
          return; // Не отключаем загрузку, чтобы лоадер крутился дальше
        } else {
          setUser(null); // Все 3 попытки провалились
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
