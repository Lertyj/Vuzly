import React, { useRef, useState } from "react";
import { Upload, X, RotateCw } from "lucide-react";
import { uploadImage } from "../../api/uploads";
import styles from "./ImageUploader.module.css";
import { rotateImageUrl } from "../../utils/rotateImage";
interface Props {
  value?: string;
  onChange: (url: string) => void;
}

const ImageUploader: React.FC<Props> = ({ value, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (file: File) => {
    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Можно загружать только изображения");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Файл больше 5 МБ");
      return;
    }

    setLoading(true);
    try {
      const url = await uploadImage(file);
      onChange(url);
    } catch (err: any) {
      setError(err.response?.data?.message || "Не удалось загрузить");
    } finally {
      setLoading(false);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleRemove = () => {
    onChange("");
  };
  const handleRotate = async () => {
    if (!value || rotating) return;
    setRotating(true);
    try {
      const newUrl = await rotateImageUrl(value);
      if (newUrl) onChange(newUrl);
    } catch (err) {
      console.error(err);
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      {value ? (
        <div className={styles.preview}>
          <img src={value} alt="Превью" />

          <button
            type="button"
            className={styles.rotateBtn}
            onClick={handleRotate}
            disabled={rotating}
            title="Повернуть на 90°"
            style={{ right: "44px" }}
          >
            <RotateCw size={16} className={rotating ? styles.spin : ""} />
          </button>

          <button
            type="button"
            className={styles.removeBtn}
            onClick={() => onChange("")}
            title="Удалить"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div
          className={`${styles.dropzone} ${dragOver ? styles.dropzoneActive : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <Upload size={28} color="#999" style={{ marginBottom: 8 }} />
          <p className={styles.dropzoneText}>
            {loading ? "Загружаем..." : "Нажми или перетащи картинку сюда"}
          </p>
          <p className={styles.dropzoneHint}>JPG, PNG, WEBP, GIF · до 5 МБ</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={onInputChange}
        style={{ display: "none" }}
      />

      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
};

export default ImageUploader;
