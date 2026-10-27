import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext<Socket | null>(null);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!user) {
      if (socket) socket.disconnect();
      setSocket(null);
      return;
    }

    // 1. Берем адрес бэкенда из переменных окружения (Vercel/Netlify)
    const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

    // 2. Подключаемся НАПРЯМУЮ к Render, минуя прокси Netlify
    const newSocket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket"], // <--- Принудительно используем WebSocket
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]); // Убрал socket из зависимостей, чтобы избежать бесконечного цикла

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
