import React, { useState } from "react";
import {
  updatePost,
  Post,
  PostCategory,
  CATEGORY_LABELS,
} from "../../api/posts";
import ImageUploader from "../ImageUploader/ImageUploader";
import styles from "./EditPostModal.module.css";

interface Props {
  post: Post;
  onClose: () => void;
  onSaved: (updated: Post) => void;
}

const CATEGORIES: PostCategory[] = ["job", "food", "fun", "teammate"];

const EditPostModal: React.FC<Props> = ({ post, onClose, onSaved }) => {
  const [title, setTitle] = useState(post.title);
  const [description, setDescription] = useState(post.description);
  const [category, setCategory] = useState<PostCategory>(post.category);
  const [price, setPrice] = useState(post.price ? String(post.price) : "");
  const [imageUrl, setImageUrl] = useState(post.imageUrl ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [tags, setTags] = useState(post.tags?.join(", ") || "");
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const errs: Record<string, string> = {};
    if (title.trim().length < 3) errs.title = "Минимум 3 символа";
    if (description.trim().length < 5) errs.description = "Минимум 5 символов";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const updated = await updatePost(post._id, {
        title: title.trim(),
        description: description.trim(),
        category,
        price: price ? Number(price) : 0,
        imageUrl: imageUrl || "",
      });
      onSaved(updated);
    } catch (err: any) {
      setServerError(err.response?.data?.message || "Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>Редактировать пост</h2>

        {serverError && <div className={styles.serverError}>{serverError}</div>}

        <form onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label}>Заголовок</label>
            <input
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errors.title && <div className={styles.error}>{errors.title}</div>}
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Описание</label>
            <textarea
              className={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            {errors.description && (
              <div className={styles.error}>{errors.description}</div>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Категория</label>
            <select
              className={styles.select}
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategory)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Цена (Br), необязательно</label>
            <input
              className={styles.input}
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Картинка, необязательно</label>
            <ImageUploader value={imageUrl} onChange={setImageUrl} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Теги (через запятую)</label>
            <input
              className={styles.input}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="react, node, хакатон"
            />
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={onClose}
              disabled={saving}
            >
              Отмена
            </button>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={saving}
            >
              {saving ? "Сохраняем..." : "Сохранить"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPostModal;
