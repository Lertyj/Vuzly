import React, { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getMessages,
  sendMessage,
  ChatMessage,
  getConversationById,
  ChatUser,
  markChatAsRead,
} from "../../api/chat"; // <-- Импорт
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { ArrowLeft, Send } from "lucide-react";
import { useNotifications } from "../../context/NotificationsContext";

import styles from "./ChatRoom.module.css";

const ChatRoom = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const socket = useSocket();
  const { refreshChatCount } = useNotifications(); // <-- Достаем функцию

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [otherUser, setOtherUser] = useState<ChatUser | null>(null); // <-- Добавили стейт для собеседника
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Фокусируемся на инпуте, когда компонент монтируется
    // Используем setTimeout, чтобы подождать, пока прогрузится DOM
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);

    return () => clearTimeout(timer);
  }, []);
  // Загружаем сообщения и инфу о собеседнике
  useEffect(() => {
    if (!id) return;

    markChatAsRead(id)
      .then(() => {
        refreshChatCount(); // Обновляем точку в навбаре
      })
      .catch(console.error);
    // 1. Загружаем сообщения
    getMessages(id).then((data) => {
      setMessages(data);
      setLoading(false);
    });

    // 2. Загружаем инфу о диалоге, чтобы найти собеседника
    getConversationById(id)
      .then((conv) => {
        const other = conv.participants.find((p) => p._id !== user?._id);
        if (other) setOtherUser(other);
      })
      .catch(console.error);

    // Подписка на новые сообщения
    if (socket) {
      socket.on("new_message", (newMsg: ChatMessage) => {
        if (newMsg.conversation === id) {
          setMessages((prev) => [...prev, newMsg]);
          markChatAsRead(id).then(refreshChatCount);
        }
      });
      return () => {
        socket.off("new_message");
      };
    }
  }, [id, socket, user?._id, refreshChatCount]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !id) return;

    const msgText = text;
    setText("");
    try {
      const newMsg = await sendMessage(id, msgText);
      setMessages((prev) => [...prev, newMsg]);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link to="/messages" className={styles.backBtn}>
          <ArrowLeft size={24} />
        </Link>

        {/* Аватарка и имя собеседника (ссылка на профиль) */}
        {otherUser ? (
          <Link to={`/profile/${otherUser._id}`} className={styles.userLink}>
            <div className={styles.avatar}>
              {otherUser.avatarUrl ? (
                <img
                  src={otherUser.avatarUrl}
                  alt={otherUser.name}
                  referrerPolicy="no-referrer"
                />
              ) : (
                otherUser.name[0].toUpperCase()
              )}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{otherUser.name}</span>
            </div>
          </Link>
        ) : (
          <h2 className={styles.title}>Диалог</h2>
        )}
      </div>

      <div className={styles.messages}>
        {loading && (
          <div style={{ textAlign: "center", color: "var(--text-tertiary)" }}>
            Загрузка...
          </div>
        )}

        {messages.map((m) => {
          const isMe = m.sender === user?._id;
          return (
            <div
              key={m._id}
              className={`${styles.messageWrapper} ${isMe ? styles.messageWrapperMe : styles.messageWrapperThem}`}
            >
              <div
                className={`${styles.bubble} ${isMe ? styles.bubbleMe : styles.bubbleThem}`}
              >
                {m.text}
              </div>
              <div className={`${styles.time} ${!isMe ? styles.timeThem : ""}`}>
                {new Date(m.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className={styles.form}>
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Написать сообщение..."
          className={styles.input}
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className={styles.sendBtn}
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
};

export default ChatRoom;
