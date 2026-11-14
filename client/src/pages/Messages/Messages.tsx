import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getConversations, Conversation } from "../../api/chat";
import { searchUsers, PublicUser } from "../../api/users";
import { useAuth } from "../../context/AuthContext";
import { MessageSquare, Search } from "lucide-react";
import styles from "./Messages.module.css";

const Messages = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchResults, setSearchResults] = useState<PublicUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    getConversations()
      .then(setConversations)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (debounced.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    searchUsers(debounced)
      .then(setSearchResults)
      .catch(console.error)
      .finally(() => setIsSearching(false));
  }, [debounced]);

  const initials = (name: string) => (name ? name[0].toUpperCase() : "?");

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Сообщения</h1>

      <div className={styles.searchBox}>
        <Search size={20} color="var(--text-tertiary)" />
        <input
          className={styles.searchInput}
          placeholder="Поиск по нику или имени..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {query.trim().length >= 2 ? (
        <div className={styles.list}>
          {isSearching && <div className={styles.hint}>Поиск...</div>}
          {!isSearching && searchResults.length === 0 && (
            <div className={styles.hint}>Ничего не найдено</div>
          )}

          {!isSearching &&
            searchResults.map((u) => (
              <Link
                key={u._id}
                to={`/profile/${u._id}`}
                className={styles.item}
              >
                <div className={styles.avatar}>
                  {u.avatarUrl ? (
                    <img
                      src={u.avatarUrl}
                      alt={u.name}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    initials(u.name)
                  )}
                </div>
                <div className={styles.info}>
                  <div className={styles.name}>{u.name}</div>
                  {/* ПОКАЗЫВАЕМ НИК ВМЕСТО EMAIL */}
                  <div className={styles.lastMessage}>@{u.username}</div>
                </div>
              </Link>
            ))}
        </div>
      ) : (
        <>
          {loading ? (
            <div className={styles.hint}>Загрузка чатов...</div>
          ) : conversations.length === 0 ? (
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
                const isUnread = conv.unread?.includes(user?._id || ""); // <-- ПРОВЕРКА

                return (
                  <Link
                    key={conv._id}
                    to={`/messages/${conv._id}`}
                    className={styles.item}
                  >
                    <div className={styles.avatar}>
                      {otherUser.avatarUrl ? (
                        <img
                          src={otherUser.avatarUrl}
                          alt={otherUser.name}
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        initials(otherUser.name)
                      )}
                    </div>
                    <div className={styles.info}>
                      <div className={styles.name}>{otherUser.name}</div>
                      <div className={styles.lastMessage}>
                        {conv.lastMessage
                          ? conv.lastMessage.text
                          : "Нет сообщений"}
                      </div>
                    </div>
                    {isUnread && <div className={styles.unreadDot} />}
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Messages;
