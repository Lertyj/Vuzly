import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, UserPlus, MessageCircle, Users } from "lucide-react";
import {
  getNotifications,
  markAllRead,
  markRead,
  AppNotification,
} from "../../api/notifications";
import { useNotifications } from "../../context/NotificationsContext";
import styles from "./Notifications.module.css";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
const timeAgo = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "только что";
  if (min < 60) return `${min} мин назад`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ч назад`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} д назад`;
  return new Date(iso).toLocaleDateString("ru-RU");
};

const Notifications: React.FC = () => {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const { refresh, setUnreadCount } = useNotifications();

  useEffect(() => {
    getNotifications()
      .then(setItems)
      .catch(console.error)
      .finally(() => setLoading(false));

    // Помечаем всё прочитанным сразу при открытии
    markAllRead()
      .then(() => {
        setUnreadCount(0);
        refresh();
      })
      .catch(console.error);
  }, [refresh, setUnreadCount]);

  const handleClick = async (n: AppNotification) => {
    if (n.read) return;
    try {
      await markRead(n._id);
      setItems((prev) =>
        prev.map((item) =>
          item._id === n._id ? { ...item, read: true } : item,
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

  const initials = (name: string) =>
    name
      .split(" ")
      .map((s) => s[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  const renderText = (n: AppNotification) => {
    const senderName = n.sender.name;
    const senderUsername = n.sender.username ? `@${n.sender.username}` : "";

    if (n.type === "like") {
      return (
        <>
          <strong>{senderName}</strong>{" "}
          <span style={{ color: "var(--text-tertiary)" }}>
            {senderUsername}
          </span>{" "}
          лайкнул твой пост
          {n.post ? (
            <span className={styles.postTitle}> «{n.post.title}»</span>
          ) : null}
        </>
      );
    }
    if (n.type === "follow") {
      return (
        <>
          <strong>{senderName}</strong>{" "}
          <span style={{ color: "var(--text-tertiary)" }}>
            {senderUsername}
          </span>{" "}
          подписался на тебя
        </>
      );
    }
    if (n.type === "roommate_like") {
      return (
        <>
          <strong>{n.sender.name}</strong> лайкнул твою анкету соседа
        </>
      );
    }
    return (
      <>
        <strong>{senderName}</strong>{" "}
        <span style={{ color: "var(--text-tertiary)" }}>{senderUsername}</span>{" "}
        оставил комментарий
      </>
    );
  };

  const renderIcon = (type: AppNotification["type"]) => {
    if (type === "like") {
      return (
        <div className={`${styles.iconBadge} ${styles.iconLike}`}>
          <Heart size={12} fill="currentColor" />
        </div>
      );
    }
    if (type === "follow") {
      return (
        <div className={`${styles.iconBadge} ${styles.iconFollow}`}>
          <UserPlus size={12} />
        </div>
      );
    }
    if (type === "roommate_like") {
      return (
        <div className={`${styles.iconBadge} ${styles.iconRoommate}`}>
          <Users size={12} />
        </div>
      );
    }
    return (
      <div className={`${styles.iconBadge} ${styles.iconComment}`}>
        <MessageCircle size={12} />
      </div>
    );
  };

  const getLink = (n: AppNotification): string => {
    if (n.type === "roommate_like") return "/roommate?tab=incoming"; // <-- ДОБАВИЛИ
    if (n.type === "follow") return `/profile/${n.sender._id}`;
    if (n.post) return `/post/${n.post._id}`;
    return "/";
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Уведомления</h1>
      </div>

      {loading && (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      )}

      {!loading && items.length === 0 && (
        <div className={styles.empty}>
          Пока ничего нового
          <br />
          Лайкни чужие посты, подпишись на интересных людей — и здесь появятся
          уведомления
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className={styles.list}>
          {items.map((n) => (
            <Link
              key={n._id}
              to={getLink(n)}
              className={`${styles.item} ${!n.read ? styles.itemUnread : ""}`}
              onClick={() => handleClick(n)}
            >
              <div className={styles.avatar}>
                {n.sender.avatarUrl ? (
                  <img src={n.sender.avatarUrl} alt={n.sender.name} />
                ) : (
                  initials(n.sender.name)
                )}
              </div>
              <div className={styles.body}>
                <p className={styles.text}>{renderText(n)}</p>
                <span className={styles.time}>{timeAgo(n.createdAt)}</span>
              </div>
              {renderIcon(n.type)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
