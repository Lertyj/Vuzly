import axios from "axios";
import * as Sentry from "@sentry/react"; // <-- Импорт
const API_URL = import.meta.env.VITE_API_URL || "";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Если сервер упал (500) или запрос не дошел (Network Error)
    if (!error.response || error.response.status >= 500) {
      Sentry.captureException(error, {
        extra: {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
        },
      });
    }
    return Promise.reject(error);
  },
);

export default api;
