import { Router, Request, Response } from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary";
import { requireAuth } from "../middleware/auth";
import streamifier from "streamifier";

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
      // Функция-обертка для загрузки буфера в Cloudinary
      const uploadFromBuffer = (buffer: Buffer) => {
        return new Promise((resolve, reject) => {
          const cld_upload_stream = cloudinary.uploader.upload_stream(
            { folder: "vuzly", resource_type: "image" },
            (error, result) => {
              if (error) {
                console.error("Cloudinary Error:", error); // Логируем ошибку
                reject(error);
              } else {
                resolve(result);
              }
            },
          );
          // Превращаем буфер в поток и отправляем
          streamifier.createReadStream(buffer).pipe(cld_upload_stream);
        });
      };

      const result: any = await uploadFromBuffer(req.file.buffer);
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
