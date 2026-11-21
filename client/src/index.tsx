import React from "react";
import ReactDOM from "react-dom/client";
import * as Sentry from "@sentry/react";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { registerSW } from "virtual:pwa-register";

import App from "./App";
import "./index.css";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import PwaUpdateToast from "./components/PwaUpdateToast/PwaUpdateToast"; // <-- Импорт тоста

// 1. Инициализация Sentry
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN || "",
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration(),
  ],
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0.3,
  replaysOnErrorSampleRate: 1.0,
});

window.addEventListener("unhandledrejection", (event) => {
  Sentry.captureException(event.reason);
});
window.addEventListener("error", (event) => {
  if (event.message?.includes("Script error.")) return;
  Sentry.captureException(event.error);
});

// 2. Регистрация Service Worker
let updateSW: (reloadPage?: boolean) => Promise<void>;

updateSW = registerSW({
  onNeedRefresh() {
    // Вместо confirm, мы отправляем кастомное событие
    window.dispatchEvent(new Event("pwa-update-available"));
  },
  onOfflineReady() {
    console.log("Приложение готово к работе офлайн");
  },
});

// 3. Рендер
const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element not found");

const root = ReactDOM.createRoot(rootElement);

root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <GoogleOAuthProvider
        clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ""}
      >
        <App />
        <PwaUpdateToast onUpdate={() => updateSW(true)} />
      </GoogleOAuthProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
