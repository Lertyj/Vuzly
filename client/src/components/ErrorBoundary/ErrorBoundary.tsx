import React, { Component, ErrorInfo, ReactNode } from "react";
import * as Sentry from "@sentry/react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    // Отправляем ошибку в Sentry
    Sentry.captureException(error, { extra: { errorInfo } });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{ padding: 40, textAlign: "center", fontFamily: "sans-serif" }}
        >
          <h1 style={{ fontSize: 24, marginBottom: 16 }}>
            😵 Упс, что-то сломалось
          </h1>
          <p style={{ color: "var( --text-secondary)", marginBottom: 24 }}>
            Мы уже получили сигнал об ошибке и работаем над исправлением.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "12px 24px",
              background: "var(--text-primary)",
              color: "var(--bg-surface)",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontSize: 16,
            }}
          >
            Перезагрузить страницу
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
