import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getConversations, Conversation } from "../../api/chat";
import { useAuth } from "../../context/AuthContext";
import { MessageSquare, Search } from "lucide-react";
import styles from "./Messages.module.css";

const Messages = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getConversations()
      .then(setConversations)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return <div style={{ padding: 40, textAlign: "center" }}>Загрузка...</div>;

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Сообщения</h1>

      {/* Кнопка перехода в поиск людей */}
      <Link to="/search" className={styles.searchLink}>
        <Search size={20} color="var(--text-tertiary)" />
        <span>Поиск людей...</span>
      </Link>

      {conversations.length === 0 ? (
        <div className={styles.empty}>
          <MessageSquare
            size={48}
            style={{ margin: "0 auto 16px", opacity: 0.3 }}
          />
          <p>У вас пока нет диалогов</p>
          <p style={{ fontSize: 14, marginTop: 8 }}>
            Найдите друзей через поиск выше!
          </p>
        </div>
      ) : (
        <div className={styles.list}>
          {conversations.map((conv) => {
            const otherUser = conv.participants.find(
              (p) => p._id !== user?._id,
            );
            if (!otherUser) return null;

            return (
              <Link
                key={conv._id}
                to={`/messages/${conv._id}`}
                className={styles.item}
              >
                <div className={styles.avatar}>
                  {otherUser.avatarUrl ? (
                    <img src={otherUser.avatarUrl} alt={otherUser.name} />
                  ) : (
                    otherUser.name[0]
                  )}
                </div>
                <div className={styles.info}>
                  <div className={styles.name}>{otherUser.name}</div>
                  <div className={styles.lastMessage}>
                    {conv.lastMessage ? conv.lastMessage.text : "Нет сообщений"}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Messages;
