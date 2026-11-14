import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";

export default defineConfig({
  build: {
    sourcemap: true, // Обязательно для Sentry
  },
  plugins: [
    react(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate", // Автоматически обновлять приложение при выходе новой версии
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "masked-icon.svg"],
      manifest: {
        name: "Vuzly",
        short_name: "Vuzly",
        description: "Цифровая экосистема для студентов",
        theme_color: "#1C1C1E",
        background_color: "#1C1C1E", // Темный фон для сплэш-экрана
        display: "standalone",
        orientation: "portrait",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      mode: "production",

      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        disableDevLogs: true,
        navigateFallback: undefined,
      },
      devOptions: {
        enabled: true, // <-- Включаем Service Worker в режиме разработки
        type: "module", // <-- Указываем, что наш sw.ts — это ES-модуль
      },
    }),
    sentryVitePlugin({
      org: "vuzly",
      project: "javascript-react",
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
    ViteImageOptimizer({
      webp: { quality: 80 },
      png: { quality: 80 },
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        cookieDomainRewrite: "localhost",
      },
      "/uploads": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
