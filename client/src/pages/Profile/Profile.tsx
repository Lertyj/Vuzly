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
import { Bookmark, LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import styles from "./Profile.module.css";

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate(); // <-- Перенесли наверх, чтобы не ломать хуки

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  // Модалка для подписчиков/подписок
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

  if (!user) return null; // <-- Возвращаем null только после всех хуков

  const openFollowers = async () => {
    if (!user) return;
    try {
      const data = await getFollowers(user._id);
      setModalData({ title: "Подписчики", users: data });
    } catch (err) {
      console.error(err);
    }
  };

  const openFollowing = async () => {
    if (!user) return;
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

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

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
      await updateMe({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      setMsg({ type: "ok", text: "Профиль обновлён" });
      setEditing(false);
      window.location.reload(); // Обновляем контекст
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
    setErrors({});
    setEditing(false);
    setMsg(null);
  };

  return (
    <div className={styles.page}>
      {/* ШАПКА ПРОФИЛЯ */}
      {!editing && (
        <>
          <div className={styles.header}>
            <div className={styles.info}>
              <h1 className={styles.name}>{user.name}</h1>
              <p className={styles.email}>@{user.username || "user"}</p>

              <div className={styles.stats}>
                <button className={styles.statBtn} onClick={openFollowers}>
                  <strong>{user.followersCount || 0}</strong> подписчиков
                </button>
                <button className={styles.statBtn} onClick={openFollowing}>
                  <strong>{user.followingCount || 0}</strong> подписок
                </button>
              </div>
            </div>

            <div className={styles.avatar}>
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} />
              ) : (
                initials
              )}
            </div>
          </div>

          <div className={styles.actionsRow}>
            <button className={styles.editBtn} onClick={() => setEditing(true)}>
              Редактировать профиль
            </button>
            <Link to="/saved" className={styles.editBtn}>
              <Bookmark size={16} /> Сохранённые
            </Link>
            <button
              className={`${styles.editBtn} ${styles.mobileLogoutBtn}`}
              onClick={handleLogout}
            >
              <LogOut size={16} /> Выйти
            </button>
          </div>
        </>
      )}

      {/* ФОРМА РЕДАКТИРОВАНИЯ */}
      {editing && (
        <div style={{ marginBottom: 32 }}>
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
              {errors.name && <div className={styles.error}>{errors.name}</div>}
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
      )}

      {/* ТЕМА */}
      <div className={styles.themeRow}>
        <div className={styles.themeLabelWrap}>
          {theme === "dark" ? <Moon size={20} /> : <Sun size={20} />}
          <span className={styles.themeLabel}>Тёмная тема</span>
        </div>
        <button
          className={`${styles.switch} ${theme === "dark" ? styles.switchActive : ""}`}
          onClick={toggleTheme}
        >
          <div className={styles.switchCircle} />
        </button>
      </div>

      {/* ВКЛАДКИ */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "posts" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("posts")}
        >
          Ветки
        </button>
        <button
          className={`${styles.tab} ${activeTab === "reposts" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("reposts")}
        >
          Репосты
        </button>
      </div>

      {/* СПИСОК ПОСТОВ */}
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
            />
          ))
        )}
      </div>

      {/* МОДАЛКА ПОДПИСЧИКОВ */}
      {modalData && (
        <UsersListModal
          title={modalData.title}
          users={modalData.users}
          onClose={() => setModalData(null)}
        />
      )}
    </div>
  );
};

export default Profile;
