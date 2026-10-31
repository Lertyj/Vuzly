import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { getUnreadCount } from "../api/notifications";
import { getIncomingLikesCount } from "../api/roommate";
import { getUnreadChatsCount } from "../api/chat";
import { useAuth } from "./AuthContext";

interface NotificationsContextValue {
  unreadCount: number;
  roommateIncomingCount: number;
  chatUnreadCount: number;
  refresh: () => Promise<void>;
  setUnreadCount: (n: number) => void;
  refreshRoommateCount: () => Promise<void>;
  refreshChatCount: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null,
);

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [roommateIncomingCount, setRoommateIncomingCount] = useState(0);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!user) return setUnreadCount(0);
    try {
      setUnreadCount(await getUnreadCount());
    } catch {}
  }, [user]);

  const refreshRoommateCount = useCallback(async () => {
    if (!user) return setRoommateIncomingCount(0);
    try {
      setRoommateIncomingCount(await getIncomingLikesCount());
    } catch {}
  }, [user]);

  const refreshChatCount = useCallback(async () => {
    if (!user) return setChatUnreadCount(0);
    try {
      setChatUnreadCount(await getUnreadChatsCount());
    } catch {}
  }, [user]);

  useEffect(() => {
    refresh();
    refreshRoommateCount();
    refreshChatCount();

    if (!user) return;
    const interval = setInterval(() => {
      refresh();
      refreshRoommateCount();
      refreshChatCount();
    }, 30000);

    return () => clearInterval(interval);
  }, [refresh, refreshRoommateCount, refreshChatCount, user]);

  return (
    <NotificationsContext.Provider
      value={{
        unreadCount,
        roommateIncomingCount,
        chatUnreadCount,
        refresh,
        setUnreadCount,
        refreshRoommateCount,
        refreshChatCount,
      }}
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
