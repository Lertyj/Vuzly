import { Router, Request, Response } from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary";
import { requireAuth } from "../middleware/auth";
import streamifier from "streamifier";
import sharp from "sharp"; // <-- ДОБАВИЛИ ИМПОРТ

const router = Router();

const storage = multer.memoryStorage();
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_SIZE = 5 * 1024 * 1024;

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new Error("Разрешены только jpg, png, webp, gif"));
    }
    cb(null, true);
  },
});

router.post("/", requireAuth, (req: Request, res: Response) => {
  upload.single("file")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Файл не загружен" });
    }

    try {
      // 1. СЖИМАЕМ И КОНВЕРТИРУЕМ В WEBP С ПОМОЩЬЮ SHARP
      const webpBuffer = await sharp(req.file.buffer)
        .resize({
          width: 1000,
          withoutEnlargement: true,
        })
        .webp({ quality: 70 }) // 80 - оптимальное качество (файл легкий, картинка четкая)
        .toBuffer();

      // 2. Функция-обертка для загрузки буфера в Cloudinary
      const uploadFromBuffer = (buffer: Buffer) => {
        return new Promise((resolve, reject) => {
          // Генерируем уникальное имя для файла
          const uniqueFileName = `img_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

          const cld_upload_stream = cloudinary.uploader.upload_stream(
            {
              folder: "vuzly",
              resource_type: "image",
              format: "webp",
              public_id: uniqueFileName, // <--- ВОТ ЭТО ЗАСТАВИТ ЕГО БЫТЬ WEBP
            },
            (error, result) => {
              if (error) {
                console.error("Cloudinary Error:", error);
                reject(error);
              } else {
                resolve(result);
              }
            },
          );
          // Превращаем УЖЕ СЖАТЫЙ буфер в поток и отправляем
          streamifier.createReadStream(buffer).pipe(cld_upload_stream);
        });
      };

      // 3. Отправляем сжатый буфер
      const result: any = await uploadFromBuffer(webpBuffer);

      res.status(201).json({ url: result.secure_url });
    } catch (error: any) {
      console.error("Upload catch error:", error);
      res
        .status(500)
        .json({ message: error.message || "Ошибка загрузки в облако" });
    }
  });
});

export default router;
