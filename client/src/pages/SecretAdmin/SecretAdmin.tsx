import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { becomeAdmin } from "../../api/auth";
import styles from "./SecretAdmin.module.css";

const SecretAdmin: React.FC = () => {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { updateUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setError("");
    try {
      const data = await becomeAdmin(code.trim());
      updateUser(data.user); // Обновляем контекст (роль станет admin)
      navigate("/"); // Кидаем на главную
    } catch (err: any) {
      setError(err.response?.data?.message || "Ошибка");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <h1 className={styles.title}>Секретная страница</h1>
        <p className={styles.subtitle}>Введите код разработчика</p>

        {error && <div className={styles.error}>{error}</div>}

        <input
          className={styles.input}
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Код доступа"
        />

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? "Проверяем..." : "Активировать"}
        </button>
      </form>
    </div>
  );
};

export default SecretAdmin;
