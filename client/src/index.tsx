import React from "react";
import ReactDOM from "react-dom/client";
import * as Sentry from "@sentry/react";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import "./index.css";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { registerSW } from "virtual:pwa-register";
registerSW({ immediate: true });
// Инициализация Sentry
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN || "",
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration(),
  ],
  tracesSampleRate: 1.0,
  // Добавляем эти две строки:
  replaysSessionSampleRate: 0.3, // Записывать 10% всех сессий
  replaysOnErrorSampleRate: 1.0, // Записывать 100% сессий, где произошла ошибка
});
window.addEventListener("unhandledrejection", (event) => {
  Sentry.captureException(event.reason);
});
window.addEventListener("error", (event) => {
  // Игнорируем ошибки загрузки картинок или скриптов (они не критичны)
  if (event.message?.includes("Script error.")) return;
  Sentry.captureException(event.error);
});
const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement,
);

root.render(
  <Sentry.ErrorBoundary>
    <ErrorBoundary>
      <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
        <App />
      </GoogleOAuthProvider>
    </ErrorBoundary>
  </Sentry.ErrorBoundary>,
);
