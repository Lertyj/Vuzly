import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { ArrowLeft, Moon, Sun, LogOut } from "lucide-react";
import styles from "./Settings.module.css";

const Settings: React.FC = () => {
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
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
        {/* Переключатель темы */}
        <div className={styles.row}>
          <div className={styles.labelWrap}>
            {theme === "dark" ? <Moon size={20} /> : <Sun size={20} />}
            <span className={styles.label}>Тёмная тема</span>
          </div>
          <button
            className={`${styles.switch} ${theme === "dark" ? styles.switchActive : ""}`}
            onClick={toggleTheme}
          >
            <div className={styles.switchCircle} />
          </button>
        </div>

        {/* Кнопка выхода */}
        <button className={styles.logoutBtn} onClick={handleLogout}>
          <LogOut size={20} />
          Выйти из аккаунта
        </button>
      </div>
    </div>
  );
};

export default Settings;
