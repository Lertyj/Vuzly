import React, { useEffect, useState } from "react";
import {
  getVapidPublicKey,
  subscribeToPush,
  unsubscribeFromPush,
} from "../../api/push";
import { urlBase64ToUint8Array } from "../../utils/urlBase64ToUint8Array";
import { useAuth } from "../../context/AuthContext";
import styles from "./PushNotificationManager.module.css";

// Вспомогательная функция: ждем ServiceWorker не дольше 3 секунд
const waitForSW = async (): Promise<ServiceWorkerRegistration> => {
  return navigator.serviceWorker.ready;
};

const PushNotificationManager: React.FC = () => {
  const { user } = useAuth();
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      setIsSupported(true);
      checkSubscription();
    } else {
      setLoading(false);
    }
  }, []);

  const checkSubscription = async () => {
    try {
      const registration = await waitForSW();
      const subscription = await registration.pushManager.getSubscription();
      setIsSubscribed(!!subscription);
    } catch (err) {
      console.error("Ошибка при проверке SW:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    if (!user || loading) return;
    setLoading(true);

    try {
      if (isSubscribed) {
        console.log("⏳ Отписываемся...");
        const registration = await waitForSW();
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          await subscription.unsubscribe();
          await unsubscribeFromPush(subscription.endpoint);
        }
        setIsSubscribed(false);
        console.log("✅ Отписка успешна");
      } else {
        console.log("⏳ Запрашиваем разрешение...");
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          alert(
            "Вы отклонили уведомления. Разрешите их в настройках браузера (иконка замка рядом с URL).",
          );
          setLoading(false);
          return;
        }

        console.log("⏳ Ждем ServiceWorker...");
        const registration = await waitForSW();

        console.log("⏳ Получаем VAPID ключ...");
        const vapidPublicKey = await getVapidPublicKey();
        if (!vapidPublicKey)
          throw new Error("VAPID ключ не найден на сервере (проверь .env)");

        const convertedKey = urlBase64ToUint8Array(vapidPublicKey);

        console.log("⏳ Подписываемся...");
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: convertedKey,
        });

        console.log("⏳ Сохраняем на бэкенде...");
        await subscribeToPush(subscription.toJSON());
        setIsSubscribed(true);
        console.log("✅ Успешная подписка!");
      }
    } catch (err: any) {
      console.error("❌ Ошибка подписки:", err);
      alert(`Ошибка: ${err.message || "Неизвестная ошибка"}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isSupported) {
    return (
      <span style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
        Не поддерживается браузером
      </span>
    );
  }

  return (
    <button
      className={`${styles.switch} ${isSubscribed ? styles.switchActive : ""}`}
      onClick={handleToggle}
      disabled={loading}
      aria-label="Переключить push-уведомления"
    >
      <div className={styles.switchCircle} />
    </button>
  );
};

export default PushNotificationManager;
