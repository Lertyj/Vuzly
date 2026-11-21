import React, { useState } from "react";
import { RefreshCw, X } from "lucide-react";
import styles from "./PwaUpdateToast.module.css";

interface Props {
  onUpdate: () => void;
}

const PwaUpdateToast: React.FC<Props> = ({ onUpdate }) => {
  const [isVisible, setIsVisible] = useState(false);

  // Мы будем вызывать этот метод из main.tsx
  React.useEffect(() => {
    const handleShow = () => setIsVisible(true);
    window.addEventListener("pwa-update-available", handleShow);
    return () => window.removeEventListener("pwa-update-available", handleShow);
  }, []);

  if (!isVisible) return null;

  return (
    <div className={styles.toast}>
      <div className={styles.content}>
        <RefreshCw size={20} className={styles.icon} />
        <div className={styles.textWrap}>
          <div className={styles.title}>Доступно обновление</div>
          <div className={styles.subtitle}>
            Перезагрузите страницу, чтобы применить изменения
          </div>
        </div>
      </div>
      <div className={styles.actions}>
        <button
          className={styles.updateBtn}
          onClick={() => {
            onUpdate();
            setIsVisible(false);
          }}
        >
          Обновить
        </button>
        <button className={styles.closeBtn} onClick={() => setIsVisible(false)}>
          <X size={18} />
        </button>
      </div>
    </div>
  );
};

export default PwaUpdateToast;
