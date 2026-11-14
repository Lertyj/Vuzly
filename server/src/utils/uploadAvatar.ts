import cloudinary from "../config/cloudinary";

export const uploadAvatarToCloudinary = async (
  imageUrl: string,
): Promise<string | null> => {
  try {
    const result = await cloudinary.uploader.upload(imageUrl, {
      folder: "vuzly/avatars",
      resource_type: "image",
      // Опционально: можно задать публичный ID на основе ID пользователя
      // public_id: `user_${userId}`,
      // overwrite: true,
    });

    return result.secure_url;
  } catch (error) {
    console.error("Ошибка при загрузке аватарки в Cloudinary:", error);
    return null; // Возвращаем null, если загрузка не удалась
  }
};
