import React, { useEffect, useState } from "react";
import api from "../../api/axios";

const AdminPage = () => {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    api.get("/admin/logs").then((res) => setLogs(res.data));
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h1>Логи действий (Админ)</h1>
      <table
        style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}
      >
        <thead>
          <tr style={{ background: "var(--bg-hover)" }}>
            <th>Время</th>
            <th>Юзер</th>
            <th>Действие</th>
            <th>Детали</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr
              key={log._id}
              style={{ borderBottom: "1px solid var(--border-color)" }}
            >
              <td>{new Date(log.createdAt).toLocaleString()}</td>
              <td>{log.user?.name || "Гость"}</td>
              <td>{log.action}</td>
              <td>{JSON.stringify(log.details)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
export default AdminPage;
