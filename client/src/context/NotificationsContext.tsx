import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { getUnreadCount } from "../api/notifications";
import { useAuth } from "./AuthContext";
import { useSocket } from "./SocketContext";
interface NotificationsContextValue {
  unreadCount: number;
  refresh: () => Promise<void>;
  setUnreadCount: (n: number) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null,
);

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const socket = useSocket();
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      const count = await getUnreadCount();
      setUnreadCount(count);
    } catch {
      // игнорируем
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Слушаем сокет
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = () => {
      // Просто обновляем счетчик, когда прилетает пуш
      refresh();
    };

    socket.on("new_notification", handleNewNotification);

    return () => {
      socket.off("new_notification", handleNewNotification);
    };
  }, [socket, refresh]);
  return (
    <NotificationsContext.Provider
      value={{ unreadCount, refresh, setUnreadCount }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = (): NotificationsContextValue => {
  const ctx = useContext(NotificationsContext);
  if (!ctx)
    throw new Error(
      "useNotifications must be used within NotificationsProvider",
    );
  return ctx;
};
