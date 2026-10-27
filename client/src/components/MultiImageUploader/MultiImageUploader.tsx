import React, { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { uploadImage } from "../../api/uploads";
import styles from "./MultiImageUploader.module.css";

interface Props {
  values: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
}

const MultiImageUploader: React.FC<Props> = ({
  values,
  onChange,
  maxImages = 6,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFiles = async (files: FileList) => {
    setError("");
    const filesArray = Array.from(files);

    // Проверка лимита
    if (values.length + filesArray.length > maxImages) {
      setError(`Можно загрузить не более ${maxImages} фото`);
      return;
    }

    setLoading(true);
    try {
      // Загружаем все фото параллельно
      const uploadPromises = filesArray.map((file) => uploadImage(file));
      const newUrls = await Promise.all(uploadPromises);
      onChange([...values, ...newUrls]);
    } catch (err) {
      setError("Ошибка при загрузке фото");
    } finally {
      setLoading(false);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFiles(e.target.files);
    e.target.value = ""; // Очистка
  };

  const handleRemove = (indexToRemove: number) => {
    onChange(values.filter((_, i) => i !== indexToRemove));
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.grid}>
        {/* Превью загруженных фото */}
        {values.map((url, i) => (
          <div key={i} className={styles.previewBox}>
            <img src={url} alt={`Preview ${i}`} />
            <button
              type="button"
              className={styles.removeBtn}
              onClick={() => handleRemove(i)}
            >
              <X size={16} />
            </button>
          </div>
        ))}

        {/* Кнопка добавления, если лимит не достигнут */}
        {values.length < maxImages && (
          <div
            className={styles.addBtn}
            onClick={() => inputRef.current?.click()}
          >
            {loading ? (
              <span>Загрузка...</span>
            ) : (
              <>
                <Upload size={24} />
                <span className={styles.addText}>Добавить</span>
              </>
            )}
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={onInputChange}
        style={{ display: "none" }}
      />
      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
};

export default MultiImageUploader;
