import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cookie } from "lucide-react";
import styles from "./CookieConsent.module.css";

const CookieConsent: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie_consent");
    if (!consent) {
      // Показываем баннер с небольшой задержкой, чтобы не перекрывать загрузку
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("cookie_consent", "true");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className={styles.banner}>
      <div className={styles.content}>
        <Cookie size={24} className={styles.icon} />
        <p className={styles.text}>
          Мы используем файлы cookie для авторизации и улучшения работы сайта.
          Продолжая использовать Vuzly, вы соглашаетесь с{" "}
          <Link to="/privacy" className={styles.link}>
            Политикой конфиденциальности
          </Link>
          .
        </p>
      </div>
      <button className={styles.acceptBtn} onClick={handleAccept}>
        Принять
      </button>
    </div>
  );
};

export default CookieConsent;
