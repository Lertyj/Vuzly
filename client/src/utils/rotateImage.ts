import { uploadImage } from "../api/uploads";

export const rotateImageUrl = async (
  imageUrl: string,
): Promise<string | null> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.height;
      canvas.height = img.width;

      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(null);

      // Поворачиваем контекст на 90 градусов
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((90 * Math.PI) / 180);

      // Рисуем картинку
      ctx.drawImage(img, -img.width / 2, -img.height / 2);

      // Конвертируем в Blob и отправляем на сервер
      canvas.toBlob(
        async (blob) => {
          if (!blob) return resolve(null);

          const file = new File([blob], "rotated.webp", { type: "image/webp" });
          try {
            const newUrl = await uploadImage(file);
            resolve(newUrl);
          } catch (error) {
            console.error("Ошибка при повороте:", error);
            resolve(null);
          }
        },
        "image/webp",
        0.85,
      ); // Сжимаем в webp, как делает наш бэкенд
    };

    img.onerror = () => resolve(null);
  });
};
