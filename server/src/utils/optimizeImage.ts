export const optimizeCloudinaryUrl = (url: string | undefined): string => {
  if (!url) return "";

  // Проверяем, что это ссылка на Cloudinary
  if (url.includes("res.cloudinary.com") && url.includes("/image/upload/")) {
    // Вставляем параметры f_auto (авто-формат WebP/AVIF) и q_auto (авто-качество)
    return url.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
  }

  return url; // Если это не Cloudinary (например, ссылка из интернета), оставляем как есть
};
