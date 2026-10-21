import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import styles from "./Register.module.css";

const Register: React.FC = () => {
  const { register, updateUser } = useAuth();
  const navigate = useNavigate();
  const { theme } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const setCookieViaNetlify = async (token: string) => {
    try {
      await fetch("/.netlify/functions/set-cookie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
    } catch (err) {
      console.error("Ошибка установки cookie через Netlify", err);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      const { data } = await api.post("/auth/google", {
        credential: credentialResponse.credential,
      });

      // Ставим куку через Netlify
      if (data.token) await setCookieViaNetlify(data.token);

      updateUser(data.user);
      navigate("/");
    } catch (err) {
      setServerError("Не удалось зарегистрироваться через Google");
    }
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Имя минимум 2 символа";
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Некорректный email";
    if (password.length < 6) e.password = "Пароль минимум 6 символов";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await register(name, email, password);

      // Если бэкенд вернул токен (на случай, если регистрация без верификации)
      if (res && res.token) await setCookieViaNetlify(res.token);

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

        <div style={{ display: "flex", justifyContent: "center" }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setServerError("Ошибка регистрации через Google")}
            theme={theme === "dark" ? "filled_black" : "outline"}
            shape="pill"
            text="signup_with"
          />
        </div>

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
