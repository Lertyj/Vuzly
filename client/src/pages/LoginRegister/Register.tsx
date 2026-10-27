import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import styles from "./Register.module.css";

const Register: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [agree, setAgree] = useState(false);
  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Имя минимум 2 символа";
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Некорректный email";
    if (password.length < 6) e.password = "Пароль минимум 6 символов";
    if (username.trim().length < 3) e.username = "Ник минимум 3 символа";
    if (!/^[a-zA-Z0-9_]+$/.test(username))
      e.username = "Только латиница, цифры и _";
    if (!agree) e.agree = "Необходимо принять правила";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register(name, username, email, password);
      navigate("/verify", { state: { email } });
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.errors) {
        const map: Record<string, string> = {};
        data.errors.forEach((e: any) => {
          map[e.field] = e.message;
        });
        setErrors(map);
      } else {
        setServerError(data?.message || "Что-то пошло не так");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <img
          src={theme === "dark" ? "/logo-dark.png" : "/logo-light.png"}
          alt="Vuzly"
          style={{ height: "48px", marginBottom: "24px", objectFit: "contain" }}
        />
        <h1 className={styles.title}>Регистрация</h1>
        <p className={styles.subtitle}>Создай аккаунт в Vuzly</p>

        {serverError && <div className={styles.serverError}>{serverError}</div>}

        <div className={styles.field}>
          <label className={styles.label}>Имя</label>
          <input
            className={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Как тебя зовут?"
          />
          {errors.name && <div className={styles.error}>{errors.name}</div>}
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Никнейм (на латинице)</label>
          <input
            className={styles.input}
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            placeholder="alex_123"
          />
          {errors.username && (
            <div className={styles.error}>{errors.username}</div>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Email</label>
          <input
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
          {errors.email && <div className={styles.error}>{errors.email}</div>}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Пароль</label>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Минимум 6 символов"
            autoComplete="new-password"
          />
          {errors.password && (
            <div className={styles.error}>{errors.password}</div>
          )}
        </div>
        <div className={styles.checkboxRow}>
          <input
            type="checkbox"
            id="agree"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
          />
          <label htmlFor="agree">
            Я согласен с{" "}
            <Link to="/terms" target="_blank">
              правилами
            </Link>{" "}
            и{" "}
            <Link to="/privacy" target="_blank">
              политикой конфиденциальности
            </Link>
          </label>
        </div>
        {errors.agree && <div className={styles.error}>{errors.agree}</div>}
        <button className={styles.submit} type="submit" disabled={submitting}>
          {submitting ? "Создаём..." : "Создать аккаунт"}
        </button>

        <div
          style={{
            margin: "20px 0",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            color: "var(--text-tertiary)",
          }}
        >
          <div
            style={{ flex: 1, height: "1px", background: "var(--border-dark)" }}
          ></div>
          <span style={{ fontSize: "14px" }}>или</span>
          <div
            style={{ flex: 1, height: "1px", background: "var(--border-dark)" }}
          ></div>
        </div>

        {/* Кнопка Google с редиректом */}
        <button
          type="button"
          onClick={() => {
            window.location.href = "/api/auth/google/redirect";
          }}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            width: "100%",
            padding: "14px",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-dark)",
            borderRadius: "var(--radius-md)",
            color: "var(--text-primary)",
            fontSize: "15px",
            fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.2s",
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Продолжить с Google
        </button>

        <div className={styles.footer}>
          Уже есть аккаунт?{" "}
          <Link to="/login" className={styles.link}>
            Войти
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Register;
