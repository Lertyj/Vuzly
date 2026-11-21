import React from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { Home, Users, Plus, MessageSquare, Map, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationsContext";
import styles from "./MainLayout.module.css";

interface Props {
  children: React.ReactNode;
}

const MainLayout: React.FC<Props> = ({ children }) => {
  const { user, loading, logout } = useAuth();
  const { roommateIncomingCount, chatUnreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  // Проверяем, находимся ли мы в конкретном чате (/messages/123)
  const hideNavbar =
    /^\/messages\/[^/]+$/.test(location.pathname) ||
    /^\/post\/[^/]+$/.test(location.pathname);
  const handleScrollTop = (e: React.MouseEvent) => {
    if (location.pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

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
  if (!currentUser) return <Navigate to="/login" replace />;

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
      {/* САЙДБАР */}
      <aside className={styles.sidebar}>
        <Link to="/" className={styles.logo} onClick={handleScrollTop}>
          <img src="/logo-dark.png" alt="Vuzly" className={styles.logoImg} />
        </Link>
        <nav className={styles.nav}>
          <NavLink
            to="/"
            end
            onClick={handleScrollTop}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <Home size={20} /> Главная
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
            <Plus size={20} /> Создать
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
            <Map size={20} /> Карта
          </NavLink>
        </nav>
      </aside>

      {/* КОНТЕНТ (убираем паддинг, если это чат) */}
      <main
        className={`${styles.content} ${hideNavbar ? styles.noPadding : ""}`}
      >
        {children}
      </main>

      {/* НИЖНЯЯ ПАНЕЛЬ (не рендерим вообще, если мы в чате) */}
      {!hideNavbar && (
        <nav className={styles.bottomNav}>
          <NavLink
            to="/"
            end
            onClick={handleScrollTop}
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
              {chatUnreadCount > 0 && (
                <span className={styles.bottomBadgeDot} />
              )}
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
            </div>
          </NavLink>
        </nav>
      )}
    </div>
  );
};

export default MainLayout;
