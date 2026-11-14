import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import {
  ArrowLeft,
  Moon,
  Sun,
  LogOut,
  AlertCircle,
  Bell,
  UserPen,
  X,
} from "lucide-react";
import { updateMe } from "../../api/users";
import PushNotificationManager from "../../components/PushNotificationManager/PushNotificationManager";
import IosPushModal from "../../components/IosPushModal/IosPushModal";
import ImageUploader from "../../components/ImageUploader/ImageUploader";
import styles from "./Settings.module.css";

const Settings: React.FC = () => {
  const { user, logout, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [showIosModal, setShowIosModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isIos =
    /iPhone|iPad|iPod/.test(navigator.userAgent) && !(window as any).MSStream;

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const updated = await updateMe({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      if (updateUser) updateUser(updated);
      setEditingProfile(false);
    } catch (err: any) {
      setError(err.response?.data?.message || "Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  };

  const handleCloseEdit = () => {
    if (user) {
      setName(user.name);
      setUsername(user.username ?? "");
      setEmail(user.email);
      setBio(user.bio ?? "");
      setAvatarUrl(user.avatarUrl ?? "");
    }
    setEditingProfile(false);
    setError("");
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link to="/profile" className={styles.backBtn}>
          <ArrowLeft size={24} />
        </Link>
        <h1 className={styles.title}>Настройки</h1>
      </div>

      <div className={styles.content}>
        {/* КНОПКА РЕДАКТИРОВАНИЯ ПРОФИЛЯ (видна только на мобилках) */}
        <button
          className={`${styles.row} ${styles.buttonRow} ${styles.mobileOnly}`}
          onClick={() => setEditingProfile(true)}
        >
          <div className={styles.labelWrap}>
            <UserPen size={20} color="var(--text-primary)" />
            <span className={styles.label}>Редактировать профиль</span>
          </div>
        </button>

        <div className={styles.row}>
          <div className={styles.labelWrap}>
            <Bell size={20} color="var(--text-primary)" />
            <span className={styles.label}>Push-уведомления</span>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <PushNotificationManager />
            {isIos && (
              <button
                className={styles.infoBtn}
                onClick={() => setShowIosModal(true)}
              >
                <AlertCircle size={20} />
              </button>
            )}
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.labelWrap}>
            {theme === "dark" ? (
              <Moon size={20} color="var(--text-primary)" />
            ) : (
              <Sun size={20} color="var(--text-primary)" />
            )}
            <span className={styles.label}>Тёмная тема</span>
          </div>
          <button
            className={`${styles.switch} ${theme === "dark" ? styles.switchActive : ""}`}
            onClick={toggleTheme}
          >
            <div className={styles.switchCircle} />
          </button>
        </div>

        <button className={styles.logoutBtn} onClick={handleLogout}>
          <LogOut size={20} />
          Выйти из аккаунта
        </button>
      </div>
      <div className={styles.legalLinks}>
        <Link to="/privacy">Политика конфиденциальности</Link>
        <span className={styles.dot}>•</span>
        <Link to="/terms">Правила использования</Link>
      </div>

      {showIosModal && <IosPushModal onClose={() => setShowIosModal(false)} />}

      {editingProfile && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              handleCloseEdit();
            }
          }}
        >
          <div className={styles.modalContent}>
            {/* ... (форма редактирования точно такая же, как в Profile.tsx) ... */}
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Редактировать профиль</h2>
              <button className={styles.closeBtn} onClick={handleCloseEdit}>
                <X size={20} />
              </button>
            </div>
            {error && (
              <div className={styles.error} style={{ marginBottom: 16 }}>
                {error}
              </div>
            )}
            <form onSubmit={handleSaveProfile} noValidate>
              <div className={styles.field}>
                <label className={styles.label}>Имя</label>
                <input
                  className={styles.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Никнейм</label>
                <input
                  className={styles.input}
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                />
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
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Аватар</label>
                <ImageUploader value={avatarUrl} onChange={setAvatarUrl} />
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={handleCloseEdit}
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

export default Settings;
