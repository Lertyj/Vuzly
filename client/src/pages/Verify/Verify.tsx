import React, { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { verify, resendCode } from "../../api/auth";

import { useAuth } from "../../context/AuthContext";
import styles from "./Verify.module.css";

const Verify: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  // Получаем email, который передали при редиректе с регистрации
  const email = location.state?.email || "";

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return setError("Введите 6 цифр");

    setError("");
    setLoading(true);
    try {
      const { user } = await verify({ email, code });
      updateUser(user);
      navigate("/"); // Успех! Кидаем на главную
    } catch (err: any) {
      setError(err.response?.data?.message || "Ошибка проверки кода");
    } finally {
      setLoading(false);
    }
  };
  const handleResend = async () => {
    if (cooldown > 0) return;
    try {
      await resendCode(email);
      setError("");
      // Запускаем таймер на 60 секунд
      setCooldown(60);
      const timer = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) clearInterval(timer);
          return prev - 1;
        });
      }, 1000);
      alert("Новый код отправлен!");
    } catch (err: any) {
      setError("Не удалось отправить код заново");
    }
  };
  if (!email) {
    return (
      <div className={styles.page}>
        <div className={styles.form}>
          <h1 className={styles.title}>Ошибка</h1>
          <p className={styles.subtitle}>
            Email не найден. <Link to="/register">Зарегистрируйтесь</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <h1 className={styles.title}>Подтверждение</h1>
        <p className={styles.subtitle}>
          Мы отправили код на <b>{email}</b>
        </p>

        {error && <div className={styles.error}>{error}</div>}

        <input
          className={styles.input}
          value={code}
          onChange={(e) =>
            setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          placeholder="000000"
          autoFocus
        />

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? "Проверяем..." : "Подтвердить"}
        </button>
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0}
          style={{
            background: "none",
            border: "none",
            color: "var(--text-secondary)",
            marginTop: "16px",
            cursor: cooldown > 0 ? "default" : "pointer",
          }}
        >
          {cooldown > 0
            ? `Отправить заново через ${cooldown} сек.`
            : "Отправить код заново"}
        </button>
      </form>
    </div>
  );
};

export default Verify;
