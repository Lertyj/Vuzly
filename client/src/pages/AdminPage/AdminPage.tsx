import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { BadgeCheck } from "lucide-react";
import styles from "./AdminPage.module.css";

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState<"logs" | "users">("users");
  const [logs, setLogs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === "logs") {
        const { data } = await api.get("/admin/logs");
        setLogs(data);
      } else {
        const { data } = await api.get("/admin/users");
        setUsers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);
  const handleSubscriptionChange = async (userId: string, newTier: string) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/subscription`, {
        subscriptionTier: newTier,
      });
      // Обновляем стейт на основе ответа от сервера
      setUsers(
        users.map((u) =>
          u._id === userId
            ? { ...u, subscriptionTier: data.subscriptionTier }
            : u,
        ),
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Ошибка при смене подписки");
    }
  };
  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      setUsers(
        users.map((u) => (u._id === userId ? { ...u, role: newRole } : u)),
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Ошибка при смене роли");
    }
  };
  const handleResetSwipes = async () => {
    if (
      !window.confirm(
        "Вы уверены, что хотите сбросить ВСЕ свайпы и мэтчи? Анкеты вернутся в поиск.",
      )
    )
      return;

    try {
      await api.delete("/admin/roommate-reset");
      alert("Свайпы успешно сброшены! Теперь все анкеты снова доступны.");
    } catch (err: any) {
      alert(err.response?.data?.message || "Ошибка при сбросе");
    }
  };
  const handleToggleBadge = async (userId: string) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/verify-badge`);
      setUsers(
        users.map((u) =>
          u._id === userId
            ? { ...u, isVerifiedBadge: data.isVerifiedBadge }
            : u,
        ),
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Ошибка при изменении статуса");
    }
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Админ-панель</h1>

      <div className={styles.tabs}>
        <button
          onClick={() => setActiveTab("users")}
          className={`${styles.tab} ${activeTab === "users" ? styles.tabActive : ""}`}
        >
          Пользователи
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          className={`${styles.tab} ${activeTab === "logs" ? styles.tabActive : ""}`}
        >
          Логи
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 40 }}>Загрузка...</div>
      ) : activeTab === "users" ? (
        <div>
          <div
            style={{
              marginBottom: "20px",
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <button
              onClick={handleResetSwipes}
              style={{
                padding: "10px 16px",
                backgroundColor: "var(--danger)",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: 600,
                fontSize: "14px",
              }}
            >
              🔄 Сбросить свайпы (Roommate)
            </button>
          </div>
          {users.map((u) => (
            <div key={u._id} className={styles.userCard}>
              <div className={styles.userInfo}>
                <div className={styles.userName}>
                  {u.name}{" "}
                  <span className={styles.userHandle}>@{u.username}</span>
                </div>
                <div className={styles.userEmail}>{u.email}</div>
              </div>

              <div className={styles.userActions}>
                <button
                  onClick={() => handleToggleBadge(u._id)}
                  className={`${styles.verifyBtn} ${u.isVerifiedBadge ? styles.verifyBtnActive : ""}`}
                >
                  <BadgeCheck size={16} />
                  {u.isVerifiedBadge ? "Проверен" : "Проверить"}
                </button>
                <select
                  value={u.subscriptionTier || "none"}
                  onChange={(e) =>
                    handleSubscriptionChange(u._id, e.target.value)
                  }
                  className={styles.roleSelect}
                  style={{
                    background:
                      u.subscriptionTier === "plus"
                        ? "var(--tertiary)"
                        : "var(--bg-body)",
                    color:
                      u.subscriptionTier === "plus"
                        ? "#fff"
                        : "var(--text-primary)",
                    borderColor:
                      u.subscriptionTier === "plus"
                        ? "var(--tertiary)"
                        : "var(--border-dark)",
                  }}
                >
                  <option value="none">Нет подписки</option>
                  <option value="plus">Plus</option>
                </select>

                <select
                  value={u.role}
                  onChange={(e) => handleRoleChange(u._id, e.target.value)}
                  disabled={u.role === "admin"}
                  className={styles.roleSelect}
                >
                  <option value="user">User</option>
                  <option value="entrepreneur">Entrepreneur</option>
                  <option value="company">Company</option>
                  <option value="event_entrepreneur">Event Entrepreneur</option>
                  <option value="manager">Manager</option> {/* <-- ДОБАВИЛИ */}
                  {u.role === "admin" && <option value="admin">Admin</option>}
                </select>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Время</th>
                <th>Юзер</th>
                <th>Действие</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id}>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                  <td>{log.user?.name || "Гость"}</td>
                  <td>{log.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
