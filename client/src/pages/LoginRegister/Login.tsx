import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import styles from "./Register.module.css";

const Login: React.FC = () => {
  const { login, updateUser } = useAuth();
  const navigate = useNavigate();
  const { theme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Вспомогательная функция для установки куки через Netlify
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

      // Если бэкенд вернул токен, ставим куку через Netlify
      if (data.token) await setCookieViaNetlify(data.token);

      updateUser(data.user);
      navigate("/");
    } catch (err) {
      setServerError("Не удалось войти через Google");
    }
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError("");
    setSubmitting(true);
    try {
      const res = await login(email, password);

      // Ставим куку через Netlify
      if (res && res.token) await setCookieViaNetlify(res.token);

      navigate("/");
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.needsVerification) {
        navigate("/verify", { state: { email } });
      } else {
        setServerError(data?.message || "Что-то пошло не так");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <img
          src={theme === "dark" ? "/logo-dark.png" : "/logo-light.png"}
          alt="Vuzly"
          style={{ height: "48px", marginBottom: "24px", objectFit: "contain" }}
        />
        <h1 className={styles.title}>Вход</h1>
        <p className={styles.subtitle}>С возвращением в Vuzly</p>

        {serverError && <div className={styles.serverError}>{serverError}</div>}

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
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Пароль</label>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Введите пароль"
            autoComplete="current-password"
          />
        </div>

        <button className={styles.submit} type="submit" disabled={submitting}>
          {submitting ? "Входим..." : "Войти"}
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
            onError={() => setServerError("Ошибка входа через Google")}
            theme={theme === "dark" ? "filled_black" : "outline"}
            shape="pill"
            text="continue_with"
          />
        </div>

        <div className={styles.footer}>
          Нет аккаунта?{" "}
          <Link to="/register" className={styles.link}>
            Зарегистрироваться
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Login;
