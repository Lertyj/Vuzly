import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPost, PostCategory, CATEGORY_LABELS } from "../../api/posts";
import { useAuth } from "../../context/AuthContext";
import styles from "./CreatePost.module.css";
import MultiImageUploader from "../../components/MultiImageUploader/MultiImageUploader";

const CreatePost: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [nearby, setNearby] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<PostCategory>("general");
  const [serviceType, setServiceType] = useState<"provide" | "need">("provide");
  const [price, setPrice] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [discount, setDiscount] = useState(""); // <-- Стейт для скидки
  const [budget, setBudget] = useState("");
  const [address, setAddress] = useState(""); // <-- Стейт для адреса

  const [imageUrls, setImageUrls] = useState<string[]>([]);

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
        description: description,
        category,
        serviceType: category === "services" ? serviceType : undefined,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        imageUrls: imageUrls,
        // Отправляем поля в зависимости от категории
        ...(category === "general" && {
          price: price ? Number(price) : undefined,
        }),
        ...(category === "job" && {
          salaryMin: salaryMin ? Number(salaryMin) : undefined,
          salaryMax: salaryMax ? Number(salaryMax) : undefined,
        }),
        ...(category === "food" && {
          discount: discount.trim() || undefined,
          address: address.trim() || undefined,
        }),
        ...(category === "fun" && {
          budget: budget ? Number(budget) : undefined,
          discount: discount.trim() || undefined,
          address: address.trim() || undefined,
        }),
        nearby: nearby.trim() || undefined,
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
            <option value="general">{CATEGORY_LABELS.general}</option>
            <option value="teammate">{CATEGORY_LABELS.teammate}</option>
            <option value="services">{CATEGORY_LABELS.services}</option>

            {/* ДОБАВИЛИ manager ВО ВСЕ ПРОВЕРКИ */}
            {["company", "admin", "manager"].includes(user?.role || "") && (
              <option value="job">{CATEGORY_LABELS.job}</option>
            )}
            {["entrepreneur", "admin", "manager"].includes(
              user?.role || "",
            ) && <option value="food">{CATEGORY_LABELS.food}</option>}
            {["event_entrepreneur", "admin", "manager"].includes(
              user?.role || "",
            ) && <option value="fun">{CATEGORY_LABELS.fun}</option>}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.label}>
            Рядом с чем находится? (желательно)
          </label>
          <input
            className={styles.input}
            value={nearby}
            onChange={(e) => setNearby(e.target.value)}
            placeholder="Например: БГТУ, 4 корпус"
          />
        </div>
        {/* ДИНАМИЧЕСКИЕ ПОЛЯ ДЛЯ РАБОТЫ */}
        {category === "job" && (
          <>
            <div className={styles.field}>
              <label className={styles.label}>Зарплата от (Br)</label>
              <input
                className={styles.input}
                type="number"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                onWheel={(e) => e.currentTarget.blur()}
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
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="Необязательно"
              />
            </div>
          </>
        )}

        {/* ДИНАМИЧЕСКИЕ ПОЛЯ ДЛЯ ЕДЫ (СКИДКА + АДРЕС) */}
        {category === "food" && (
          <>
            <div className={styles.field}>
              <label className={styles.label}>Скидка</label>
              <input
                className={styles.input}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="Например: 20% или 10 Br"
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Адрес (для карт)</label>
              <input
                className={styles.input}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Город, улица, дом"
              />
            </div>
          </>
        )}

        {/* ДИНАМИЧЕСКИЕ ПОЛЯ ДЛЯ РАЗВЛЕЧЕНИЙ (БЮДЖЕТ + СКИДКА + АДРЕС) */}
        {category === "fun" && (
          <>
            <div className={styles.field}>
              <label className={styles.label}>Скидка</label>
              <input
                className={styles.input}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="Например: 20% или 10 Br"
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Адрес (для карт)</label>
              <input
                className={styles.input}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Город, улица, дом"
              />
            </div>
          </>
        )}

        {/* ДИНАМИЧЕСКИЕ ПОЛЯ ДЛЯ ОБЩЕГО (ЦЕНА) */}
        {category === "general" && (
          <div className={styles.field}>
            <label className={styles.label}>Цена (Br), необязательно</label>
            <input
              className={styles.input}
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              onWheel={(e) => e.currentTarget.blur()}
              placeholder="0"
            />
          </div>
        )}
        {category === "services" && (
          <>
            <div className={styles.field}>
              <label className={styles.label}>Тип услуги</label>
              <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                <button
                  type="button"
                  className={`${styles.input} ${serviceType === "provide" ? styles.activeBtn : ""}`}
                  onClick={() => setServiceType("provide")}
                  style={{
                    flex: 1,
                    cursor: "pointer",
                    background:
                      serviceType === "provide"
                        ? "var(--accent)"
                        : "var(--bg-body)",
                    color:
                      serviceType === "provide"
                        ? "var(--accent-text)"
                        : "var(--text-primary)",
                  }}
                >
                  Предоставляю
                </button>
                <button
                  type="button"
                  className={`${styles.input} ${serviceType === "need" ? styles.activeBtn : ""}`}
                  onClick={() => setServiceType("need")}
                  style={{
                    flex: 1,
                    cursor: "pointer",
                    background:
                      serviceType === "need"
                        ? "var(--accent)"
                        : "var(--bg-body)",
                    color:
                      serviceType === "need"
                        ? "var(--accent-text)"
                        : "var(--text-primary)",
                  }}
                >
                  Нуждаюсь
                </button>
              </div>
            </div>

            {serviceType === "provide" ? (
              <div className={styles.field}>
                <label className={styles.label}>Цена (Br)</label>
                <input
                  className={styles.input}
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                />
              </div>
            ) : (
              <div className={styles.field}>
                <label className={styles.label}>Бюджет (Br)</label>
                <input
                  className={styles.input}
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="Сколько готовы заплатить"
                />
              </div>
            )}
          </>
        )}
        <div className={styles.field}>
          <label className={styles.label}>Фотографии (до 6 шт.)</label>
          <MultiImageUploader values={imageUrls} onChange={setImageUrls} />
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
