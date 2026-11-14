import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  updateMe,
  getFollowers,
  getFollowing,
  PublicUser,
} from "../../api/users";
import { getMyPosts, Post } from "../../api/posts";
import PostCard from "../../components/PostCard/PostCard";
import ImageUploader from "../../components/ImageUploader/ImageUploader";
import UsersListModal from "../../components/UsersListModal/UsersListModal";
import SkeletonCard from "../../components/SkeletonCard/SkeletonCard";
import { Bookmark, X, Settings } from "lucide-react";
import VerifiedBadge from "../../components/VerifiedBadge/VerifiedBadge";
import { Bell } from "lucide-react"; // Добавили Bell
import { useNotifications } from "../../context/NotificationsContext";
import styles from "./Profile.module.css";

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  const [modalData, setModalData] = useState<{
    title: string;
    users: PublicUser[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<"posts" | "reposts">("posts");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  useEffect(() => {
    setLoadingPosts(true);
    getMyPosts(activeTab)
      .then(setPosts)
      .catch((err) => console.error(err))
      .finally(() => setLoadingPosts(false));
  }, [activeTab]);

  if (!user) return null;

  const openFollowers = async () => {
    try {
      const data = await getFollowers(user._id);
      setModalData({ title: "Подписчики", users: data });
    } catch (err) {
      console.error(err);
    }
  };

  const openFollowing = async () => {
    try {
      const data = await getFollowing(user._id);
      setModalData({ title: "Подписки", users: data });
    } catch (err) {
      console.error(err);
    }
  };

  const initials = user.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleSave = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setMsg(null);
    setErrors({});
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Имя минимум 2 символа";
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Некорректный email";
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const updatedUser = await updateMe({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        avatarUrl: avatarUrl.trim(),
        bio: bio.trim(),
      });
      if (updateUser) updateUser(updatedUser);
      setEditing(false);
      setMsg({ type: "ok", text: "Профиль обновлён" });
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.errors) {
        const map: Record<string, string> = {};
        data.errors.forEach((x: any) => (map[x.field] = x.message));
        setErrors(map);
      } else {
        setMsg({ type: "err", text: data?.message || "Не удалось сохранить" });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setName(user.name);
    setEmail(user.email);
    setUsername(user.username ?? "");
    setAvatarUrl(user.avatarUrl ?? "");
    setBio(user.bio ?? "");
    setErrors({});
    setEditing(false);
    setMsg(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.info}>
          <h1 className={styles.name}>
            {user.name}
            {user.isVerifiedBadge && <VerifiedBadge size={24} />}
          </h1>
          <p className={styles.email}>@{user.username || "user"}</p>
          <p className={styles.bioText}>{user.bio}</p>
          <div className={styles.stats}>
            <button className={styles.statBtn} onClick={openFollowers}>
              <strong>{user.followersCount || 0}</strong> подписчиков
            </button>
            <button className={styles.statBtn} onClick={openFollowing}>
              <strong>{user.followingCount || 0}</strong> подписок
            </button>
          </div>
        </div>
        <div
          className={styles.avatar}
          onClick={() => setEditing(true)}
          style={{ cursor: "pointer" }}
          title="Изменить фото профиля"
        >
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
            />
          ) : (
            initials
          )}
        </div>
      </div>

      <div className={styles.actionsRow}>
        {/* Кнопка "Редактировать" (видна только на ПК) */}
        <button
          className={`${styles.editBtn} ${styles.desktopOnly}`}
          onClick={() => setEditing(true)}
        >
          Редактировать
        </button>

        <Link to="/saved" className={styles.editBtn}>
          <Bookmark size={16} /> Сохранённые
        </Link>
        <Link
          to="/notifications"
          className={`${styles.iconBtn} ${styles.bellBtn}`}
          title="Уведомления"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className={styles.badge}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>
        <Link to="/settings" className={styles.iconBtn}>
          <Settings size={20} />
        </Link>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "posts" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("posts")}
        >
          Посты
        </button>
        <button
          className={`${styles.tab} ${activeTab === "reposts" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("reposts")}
        >
          Репосты
        </button>
      </div>

      <div>
        {loadingPosts ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : posts.length === 0 ? (
          <div className={styles.empty}>Здесь пока пусто</div>
        ) : (
          posts.map((p) => (
            <PostCard
              key={p._id}
              post={p}
              onDelete={(id) =>
                setPosts((prev) => prev.filter((post) => post._id !== id))
              }
              onUpdate={(u) =>
                setPosts((prev) =>
                  prev.map((post) => (post._id === u._id ? u : post)),
                )
              }
            />
          ))
        )}
      </div>

      {modalData && (
        <UsersListModal
          title={modalData.title}
          users={modalData.users}
          onClose={() => setModalData(null)}
        />
      )}

      {/* МОДАЛКА РЕДАКТИРОВАНИЯ */}
      {editing && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              handleCancel();
            }
          }}
        >
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Редактировать профиль</h2>
              <button className={styles.closeBtn} onClick={handleCancel}>
                <X size={20} />
              </button>
            </div>
            {msg && (
              <div
                className={`${styles.serverMsg} ${msg.type === "ok" ? styles.msgOk : styles.msgErr}`}
              >
                {msg.text}
              </div>
            )}
            <form onSubmit={handleSave} noValidate>
              <div className={styles.field}>
                <label className={styles.label}>Имя</label>
                <input
                  className={styles.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && (
                  <div className={styles.error}>{errors.name}</div>
                )}
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Никнейм</label>
                <input
                  className={styles.input}
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                />
                {errors.username && (
                  <div className={styles.error}>{errors.username}</div>
                )}
              </div>
              <div className={styles.field}>
                <label className={styles.label}>О себе</label>
                <textarea
                  className={styles.textarea}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={160}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Email</label>
                <input
                  className={styles.input}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && (
                  <div className={styles.error}>{errors.email}</div>
                )}
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Аватар</label>
                <ImageUploader value={avatarUrl} onChange={setAvatarUrl} />
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={saving}
                >
                  {saving ? "Сохраняем..." : "Сохранить"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
