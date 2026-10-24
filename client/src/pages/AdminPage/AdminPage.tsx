import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import styles from "./AdminPage.module.css"; // Создай файл, если нет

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

  return (
    <div style={{ padding: 24, maxWidth: 1000, margin: "0 auto" }}>
      <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 24 }}>
        Админ-панель
      </h1>

      <div
        style={{
          display: "flex",
          gap: 16,
          marginBottom: 24,
          borderBottom: "1px solid var(--border-color)",
        }}
      >
        <button
          onClick={() => setActiveTab("users")}
          style={{
            padding: "12px 24px",
            background: "none",
            border: "none",
            borderBottom:
              activeTab === "users" ? "2px solid var(--accent)" : "none",
            color:
              activeTab === "users"
                ? "var(--text-primary)"
                : "var(--text-secondary)",
            fontSize: 16,
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Пользователи
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          style={{
            padding: "12px 24px",
            background: "none",
            border: "none",
            borderBottom:
              activeTab === "logs" ? "2px solid var(--accent)" : "none",
            color:
              activeTab === "logs"
                ? "var(--text-primary)"
                : "var(--text-secondary)",
            fontSize: 16,
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Логи
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 40 }}>Загрузка...</div>
      ) : activeTab === "users" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {users.map((u) => (
            <div
              key={u._id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: 16,
                background: "var(--bg-surface)",
                borderRadius: 12,
                border: "1px solid var(--border-color)",
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>
                  {u.name}{" "}
                  <span style={{ color: "var(--text-tertiary)" }}>
                    @{u.username}
                  </span>
                </div>
                <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                  {u.email}
                </div>
              </div>
              <div>
                <select
                  value={u.role}
                  onChange={(e) => handleRoleChange(u._id, e.target.value)}
                  disabled={u.role === "admin"}
                >
                  <option value="user">User</option>
                  <option value="entrepreneur">Entrepreneur</option>
                  <option value="company">Company</option>
                  <option value="event_entrepreneur">
                    Event Entrepreneur
                  </option>{" "}
                  {/* <-- НОВОЕ */}
                  {u.role === "admin" && <option value="admin">Admin</option>}
                </select>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <table
          style={{
            width: "100%",
            textAlign: "left",
            borderCollapse: "collapse",
          }}
        >
          <thead>
            <tr
              style={{
                background: "var(--bg-surface)",
                color: "var(--text-secondary)",
              }}
            >
              <th style={{ padding: 12 }}>Время</th>
              <th style={{ padding: 12 }}>Юзер</th>
              <th style={{ padding: 12 }}>Действие</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr
                key={log._id}
                style={{ borderBottom: "1px solid var(--border-color)" }}
              >
                <td style={{ padding: 12 }}>
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td style={{ padding: 12 }}>{log.user?.name || "Гость"}</td>
                <td style={{ padding: 12 }}>{log.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AdminPage;
