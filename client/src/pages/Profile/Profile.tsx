import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { updateMe } from "../../api/users";
import { getMyPosts, deletePost, Post } from "../../api/posts";
import PostCard from "../../components/PostCard/PostCard";
import styles from "./Profile.module.css";
import ImageUploader from "../../components/ImageUploader/ImageUploader";
import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { Moon, Sun, LogOut } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useNavigate } from "react-router-dom";
const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );
  const [username, setUsername] = useState(user?.username ?? "");

  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"posts" | "reposts">("posts");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  // Подтягиваем посты пользователя
  useEffect(() => {
    setLoadingPosts(true);
    getMyPosts(activeTab) // <-- передаем вкладку
      .then(setPosts)
      .catch((err) => console.error(err))
      .finally(() => setLoadingPosts(false));
  }, [activeTab]); // <-- зависимость

  if (!user) return null;
  const navigate = useNavigate();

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

    // Локальная валидация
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
      // Перезагрузим страницу, чтобы AuthContext подтянул нового user — простой способ
      // (в идеале надо добавить updateUser в AuthContext, см. ниже)
      window.location.reload();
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
    setAvatarUrl(user.avatarUrl ?? "");
    setErrors({});
    setEditing(false);
    setMsg(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.avatar}>
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} />
            ) : (
              initials
            )}
          </div>
          <div className={styles.info}>
            <h1 className={styles.name}>{user.name}</h1>
            <p className={styles.email}>@{user.username}</p>
          </div>

          {!editing && (
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <Link
                to="/saved"
                className={styles.editBtn}
                style={{ display: "flex", alignItems: "center", gap: "6px" }}
              >
                <Bookmark size={16} />
                <span
                  style={{
                    display: window.innerWidth < 500 ? "none" : "inline",
                  }}
                >
                  Сохранённые
                </span>
              </Link>
              <button
                className={styles.editBtn}
                onClick={() => setEditing(true)}
              >
                Изменить
              </button>
            </div>
          )}
        </div>

        {msg && (
          <div
            className={`${styles.serverMsg} ${
              msg.type === "ok" ? styles.msgOk : styles.msgErr
            }`}
          >
            {msg.text}
          </div>
        )}

        {editing && (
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
              <label className={styles.label}>Аватар, необязательно</label>
              <ImageUploader value={avatarUrl} onChange={setAvatarUrl} />
            </div>

            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statValue}>{posts.length}</span>
                <span className={styles.statLabel}>Постов</span>
              </div>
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
        )}
        {/* Переключатель темы */}
        <div className={styles.themeRow}>
          <div className={styles.themeLabelWrap}>
            <span className={styles.themeLabel}>Тёмная тема</span>
          </div>

          <button
            className={`${styles.switch} ${theme === "dark" ? styles.switchActive : ""}`}
            onClick={toggleTheme}
            aria-label="Переключить тему"
          >
            <div className={styles.switchCircle} />
          </button>
        </div>
        {/* Кнопка выхода (видна только на мобилке, на ПК она есть в сайдбаре) */}
        <button onClick={handleLogout} className={styles.mobileLogoutBtn}>
          <LogOut size={18} />
          Выйти из аккаунта
        </button>
      </div>

      <div
        style={{
          display: "flex",
          gap: 20,
          marginBottom: 16,
          borderBottom: "1px solid var(--border-color)",
          paddingBottom: 10,
        }}
      >
        <button
          onClick={() => setActiveTab("posts")}
          style={{
            background: "none",
            border: "none",
            fontSize: 16,
            cursor: "pointer",
            fontWeight: activeTab === "posts" ? 700 : 400,
            color:
              activeTab === "posts"
                ? "var(--text-primary)"
                : "var( --text-tertiary)",
          }}
        >
          Мои посты
        </button>
        <button
          onClick={() => setActiveTab("reposts")}
          style={{
            background: "none",
            border: "none",
            fontSize: 16,
            cursor: "pointer",
            fontWeight: activeTab === "reposts" ? 700 : 400,
            color:
              activeTab === "reposts"
                ? "var(--text-primary)"
                : "var( --text-tertiary)",
          }}
        >
          Мои репосты
        </button>
      </div>
      {loadingPosts && <div className={styles.empty}>Загрузка...</div>}

      {!loadingPosts && posts.length === 0 && (
        <div className={styles.empty}>
          Ты ещё ничего не публиковал.
          <br />
          Нажми «+ Создать», чтобы сделать первую запись.
        </div>
      )}

      {!loadingPosts &&
        posts.map((p) => (
          <PostCard
            key={p._id}
            post={p}
            onDelete={(id) =>
              setPosts((prev) => prev.filter((post) => post._id !== id))
            } // <--- И ВОТ ЭТО
          />
        ))}
    </div>
  );
};

export default Profile;
