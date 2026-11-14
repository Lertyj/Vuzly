import React from "react";
import { Link, NavLink, Navigate, useNavigate } from "react-router-dom";
import { Home, Users, Plus, MessageSquare, User, Map } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationsContext";
import styles from "./MainLayout.module.css";

interface Props {
  children: React.ReactNode;
}

const MainLayout: React.FC<Props> = ({ children }) => {
  const { user, loading, logout } = useAuth();
  const { unreadCount, roommateIncomingCount, chatUnreadCount } =
    useNotifications();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-tertiary)",
        }}
      >
        Загрузка...
      </div>
    );
  }

  const currentUser = user;
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const initials = currentUser.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className={styles.layout}>
      {/* ================= САЙДБАР (ПК) ================= */}
      <aside className={styles.sidebar}>
        <Link to="/" className={styles.logo}>
          <img src="/logo-dark.png" alt="Vuzly" className={styles.logoImg} />
        </Link>

        <nav className={styles.nav}>
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <div className={styles.navItemWrap}>
              <Home size={20} />
            </div>
            Главная
          </NavLink>

          <NavLink
            to="/roommate"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <div className={styles.navItemWrap}>
              <Users size={20} />
              {roommateIncomingCount > 0 && (
                <span className={styles.badgeDot} />
              )}
            </div>
            Соседи
          </NavLink>

          <NavLink
            to="/create"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <div className={styles.navItemWrap}>
              <Plus size={20} />
            </div>
            Создать
          </NavLink>

          <NavLink
            to="/messages"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <div className={styles.navItemWrap}>
              <MessageSquare size={20} />
              {chatUnreadCount > 0 && <span className={styles.badgeDot} />}
            </div>
            Сообщения
          </NavLink>

          <NavLink
            to="/map"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <div className={styles.navItemWrap}>
              <User size={20} />
              {unreadCount > 0 && <span className={styles.badgeDot} />}
            </div>
            Карта
          </NavLink>
        </nav>
      </aside>

      {/* ================= КОНТЕНТ ================= */}
      <main className={styles.content}>{children}</main>

      {/* ================= НИЖНЯЯ ПАНЕЛЬ (МОБИЛКА) ================= */}
      <nav className={styles.bottomNav}>
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
          }
        >
          <Home size={22} />
        </NavLink>

        <NavLink
          to="/roommate"
          className={({ isActive }) =>
            `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
          }
        >
          <div style={{ position: "relative", display: "flex" }}>
            <Users size={22} />
            {roommateIncomingCount > 0 && (
              <span className={styles.bottomBadgeDot} />
            )}
          </div>
        </NavLink>

        <Link
          to="/create"
          className={styles.createFab}
          aria-label="Создать пост"
        >
          <Plus size={28} />
        </Link>

        <NavLink
          to="/messages"
          className={({ isActive }) =>
            `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
          }
        >
          <div style={{ position: "relative", display: "flex" }}>
            <MessageSquare size={22} />
            {chatUnreadCount > 0 && <span className={styles.bottomBadgeDot} />}
          </div>
        </NavLink>

        <NavLink
          to="/map"
          className={({ isActive }) =>
            `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
          }
        >
          <div style={{ position: "relative", display: "flex" }}>
            <Map size={22} />
            {unreadCount > 0 && <span className={styles.bottomBadgeDot} />}
          </div>
        </NavLink>
      </nav>
    </div>
  );
};

export default MainLayout;
