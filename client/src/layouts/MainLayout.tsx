import React from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  Home,
  Plus,
  User,
  LogOut,
  PlusCircle,
  Users,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import styles from "./MainLayout.module.css";
import { useNotifications } from "../context/NotificationsContext";
interface Props {
  children: React.ReactNode;
}

import { useTheme } from "../context/ThemeContext";
const MainLayout: React.FC<Props> = ({ children }) => {
  const { user, loading, logout } = useAuth();
  const { unreadCount, roommateIncomingCount, chatUnreadCount } =
    useNotifications();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const location = useLocation();
  const currentUser = user;
  if (loading) {
    return <div>Загрузка...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const isChatRoom = /^\/messages\/[^/]+$/.test(location.pathname);
  const initials = currentUser.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const hideMobileNav =
    /^\/messages\/[^/]+$/.test(location.pathname) ||
    /^\/post\/[^/]+$/.test(location.pathname);
  return (
    <div className={styles.layout}>
      {/* Sidebar — десктоп */}
      <aside className={styles.sidebar}>
        <Link to="/" className={styles.logo}>
          <img
            src={theme === "dark" ? "/logo-dark.png" : "/logo-light.png"}
            alt="Vuzly"
            className={styles.logoImg}
          />
        </Link>

        <nav className={styles.nav}>
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <Home size={20} />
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
            <PlusCircle size={20} />
            Создать
          </NavLink>

          {/* ВСТАВЬ ВОТ ЭТОТ БЛОК: */}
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
          {/* ----------------- */}
          {user && (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
              }
            >
              <div className={styles.navItemWrap}>
                <User size={20} />
                {unreadCount > 0 && <span className={styles.badgeDot} />}
              </div>
              Профиль
            </NavLink>
          )}
        </nav>

        <div className={styles.sidebarFooter}>
          {user ? (
            <>
              <div className={styles.userCard}>
                <div className={styles.avatar}>
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} />
                  ) : (
                    initials
                  )}
                </div>
                <div className={styles.userInfo}>
                  <span className={styles.userName}>{user.name}</span>
                  <span className={styles.userEmail}>{user.email}</span>
                </div>
              </div>
              <button className={styles.logoutBtn} onClick={handleLogout}>
                Выйти
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={styles.navItem}
                style={{ justifyContent: "center" }}
              >
                Войти
              </Link>
              <Link
                to="/register"
                className={`${styles.navItem} ${styles.navItemActive}`}
                style={{ justifyContent: "center", marginTop: 8 }}
              >
                Регистрация
              </Link>
            </>
          )}
        </div>
      </aside>

      {/* Контент */}
      <main
        className={`${styles.content} ${hideMobileNav ? styles.noPadding : ""}`}
      >
        {children}
      </main>

      {/* Bottom nav — мобилка */}
      {!hideMobileNav && (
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
          {user && (
            <Link
              to="/create"
              className={styles.createFab}
              aria-label="Создать пост"
            >
              <Plus size={24} />
            </Link>
          )}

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

          {user ? (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
              }
            >
              <div style={{ position: "relative", display: "flex" }}>
                <User size={22} />
                {unreadCount > 0 && <span className={styles.bottomBadgeDot} />}
              </div>
            </NavLink>
          ) : (
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
              }
            >
              <LogOut size={22} />
              Войти
            </NavLink>
          )}
        </nav>
      )}
    </div>
  );
};

export default MainLayout;
