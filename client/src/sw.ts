/// <reference lib="webworker" />
(self as any).__WB_DISABLE_DEV_LOGS = true;
import { precacheAndRoute } from "workbox-precaching";

declare let self: ServiceWorkerGlobalScope;

// Precache всех ресурсов, сгенерированных Vite
precacheAndRoute(self.__WB_MANIFEST);

// Обработчик push-уведомлений
self.addEventListener("push", (event: PushEvent) => {
  if (!event.data) return;

  const data = event.data.json() as {
    title: string;
    body: string;
    url?: string;
  };

  const options: NotificationOptions = {
    body: data.body,
    icon: "/pwa-192x192.png", // Твоя иконка
    badge: "/pwa-192x192.png",
    data: { url: data.url || "/" },
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Обработчик клика по уведомлению
self.addEventListener("notificationclick", (event: NotificationEvent) => {
  event.notification.close();

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        const url = event.notification.data?.url || "/";

        // Если вкладка с сайтом уже открыта, фокусируемся на ней
        for (const client of clientList) {
          if (client.url === url && "focus" in client) {
            return client.focus();
          }
        }

        // Иначе открываем новую вкладку
        if (self.clients.openWindow) {
          return self.clients.openWindow(url);
        }
      }),
  );
});
