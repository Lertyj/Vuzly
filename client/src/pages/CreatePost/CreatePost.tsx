import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPost, PostCategory, CATEGORY_LABELS } from "../../api/posts";
import ImageUploader from "../../components/ImageUploader/ImageUploader";
import { useAuth } from "../../context/AuthContext"; // <-- ДОБАВИЛИ ИМПОРТ
import styles from "./CreatePost.module.css";

const CATEGORIES: PostCategory[] = [
  "job",
  "food",
  "fun",
  "teammate",
  "general",
];

const CreatePost: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth(); // <-- ДОБАВИЛИ ХУК
  const [address, setAddress] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<PostCategory>("general");

  const [price, setPrice] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [discount, setDiscount] = useState("");
  const [budget, setBudget] = useState("");

  const [imageUrl, setImageUrl] = useState("");
  const [tags, setTags] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (title.trim().length < 3) e.title = "Заголовок минимум 3 символа";
    if (description.trim().length < 5)
      e.description = "Описание минимум 5 символов";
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
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        imageUrl: imageUrl.trim() || undefined,
        ...(category === "general" && {
          price: price ? Number(price) : undefined,
        }),
        ...(category === "job" && {
          salaryMin: salaryMin ? Number(salaryMin) : undefined,
          salaryMax: salaryMax ? Number(salaryMax) : undefined,
        }),
        ...(category === "food" || category === "fun"
          ? { address: address.trim() || undefined }
          : {}),
        ...(category === "fun"
          ? { discount: discount.trim() || undefined }
          : {}),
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
            <option value="general">Общее</option>
            <option value="teammate">Тиммейты</option>
            {["company", "admin"].includes(user?.role || "") && (
              <option value="job">Работа</option>
            )}
            {["entrepreneur", "admin"].includes(user?.role || "") && (
              <option value="food">Еда</option>
            )}
            {["event_entrepreneur", "admin"].includes(user?.role || "") && (
              <option value="fun">Развлечения</option>
            )}
          </select>
        </div>

        {category === "general" && (
          <div className={styles.field}>
            <label className={styles.label}>Цена (Br), необязательно</label>
            <input
              className={styles.input}
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0"
            />
          </div>
        )}

        {category === "job" && (
          <>
            <div className={styles.field}>
              <label className={styles.label}>Зарплата от (Br)</label>
              <input
                className={styles.input}
                type="number"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                placeholder="Необязательно"
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Зарплата до (Br)</label>
              <input
                className={styles.input}
                type="number"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                placeholder="Необязательно"
              />
            </div>
          </>
        )}

        {(category === "food" || category === "fun") && (
          <div className={styles.field}>
            <label className={styles.label}>Адрес (для карт)</label>
            <input
              className={styles.input}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Город, улица, дом"
            />
          </div>
        )}

        {category === "fun" && (
          <div className={styles.field}>
            <label className={styles.label}>Скидка</label>
            <input
              className={styles.input}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="Например: 20% или 10 Br"
            />
          </div>
        )}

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
