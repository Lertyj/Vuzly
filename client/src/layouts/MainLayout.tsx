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
  Bell,
  Search,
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
  const { unreadCount } = useNotifications();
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
            to="/notifications"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <div className={styles.navItemWrap}>
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className={styles.badge}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </div>
            Уведомления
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
          <NavLink
            to="/search"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <Search size={20} />
            Поиск людей
          </NavLink>

          {/* ВСТАВЬ ВОТ ЭТОТ БЛОК: */}
          <NavLink
            to="/messages"
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
            }
          >
            <MessageSquare size={20} />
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
              <User size={20} />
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
        className={`${styles.content} ${isChatRoom ? styles.contentChat : ""}`}
      >
        {children}
      </main>

      {/* Bottom nav — мобилка */}
      {!isChatRoom && (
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
            to="/notifications"
            className={({ isActive }) =>
              `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
            }
            style={{ position: "relative" }}
          >
            <Bell size={22} />
            {unreadCount > 0 && (
              <span className={styles.bottomBadge}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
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
            <MessageSquare size={22} />
          </NavLink>

          {user ? (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `${styles.bottomItem} ${isActive ? styles.bottomItemActive : ""}`
              }
            >
              <User size={22} />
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
