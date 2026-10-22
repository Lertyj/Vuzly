import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPost, PostCategory, CATEGORY_LABELS } from "../../api/posts";
import styles from "./CreatePost.module.css";
import ImageUploader from "../../components/ImageUploader/ImageUploader";

const CATEGORIES: PostCategory[] = ["job", "food", "fun", "teammate"];

const CreatePost: React.FC = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<PostCategory>("job");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tags, setTags] = useState(""); // <-- должно быть пустой строкой, а не post.tags
  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (title.trim().length < 3) e.title = "Заголовок минимум 3 символа";
    if (description.trim().length < 5)
      e.description = "Описание минимум 5 символов";
    if (price && Number(price) < 0)
      e.price = "Цена не может быть отрицательной";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      await createPost({
        title: title.trim(),
        description: description.trim(),
        category,
        price: price ? Number(price) : undefined,
        imageUrl: imageUrl.trim() || undefined,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      navigate("/");
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.errors) {
        const map: Record<string, string> = {};
        data.errors.forEach((e: any) => {
          map[e.field] = e.message;
        });
        setErrors(map);
      } else {
        setServerError(data?.message || "Не удалось создать пост");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Новая запись</h1>
      <p className={styles.subtitle}>Поделись чем-то полезным со студентами</p>

      {serverError && <div className={styles.serverError}>{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label}>Заголовок</label>
          <input
            className={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Ищу тиммейта на хакатон"
          />
          {errors.title && <div className={styles.error}>{errors.title}</div>}
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Описание</label>
          <textarea
            className={styles.textarea}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Расскажи подробнее..."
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
            placeholder="Например: 500"
          />
          {errors.price && <div className={styles.error}>{errors.price}</div>}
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
        <button className={styles.submit} type="submit" disabled={submitting}>
          {submitting ? "Публикуем..." : "Опубликовать"}
        </button>
      </form>
    </div>
  );
};

export default CreatePost;
