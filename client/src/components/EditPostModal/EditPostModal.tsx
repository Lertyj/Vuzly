import React, { useState } from "react";
import {
  updatePost,
  Post,
  PostCategory,
  CATEGORY_LABELS,
} from "../../api/posts";
import ImageUploader from "../ImageUploader/ImageUploader";
import { useAuth } from "../../context/AuthContext";
import styles from "./EditPostModal.module.css";
import MultiImageUploader from "../MultiImageUploader/MultiImageUploader";

interface Props {
  post: Post;
  onClose: () => void;
  onSaved: (updated: Post) => void;
}

const EditPostModal: React.FC<Props> = ({ post, onClose, onSaved }) => {
  const { user } = useAuth();
  const [nearby, setNearby] = useState(post.nearby ?? "");
  const [title, setTitle] = useState(post.title);
  const [description, setDescription] = useState(post.description);
  const [category, setCategory] = useState<PostCategory>(post.category);
  const [price, setPrice] = useState(post.price ? String(post.price) : "");

  const [salaryMin, setSalaryMin] = useState(
    post.salaryMin ? String(post.salaryMin) : "",
  );
  const [salaryMax, setSalaryMax] = useState(
    post.salaryMax ? String(post.salaryMax) : "",
  );
  const [discount, setDiscount] = useState(post.discount ?? "");
  const [budget, setBudget] = useState(post.budget ? String(post.budget) : "");
  const [address, setAddress] = useState(post.address ?? ""); // <-- ДОБАВИЛИ СТЕЙТ
  const [serviceType, setServiceType] = useState<"provide" | "need">(
    post.serviceType || "provide",
  );

  const [imageUrls, setImageUrls] = useState<string[]>(post.imageUrls || []);

  const [tags, setTags] = useState(post.tags?.join(", ") || "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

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
        imageUrl: imageUrls[0] || "",
        imageUrls: imageUrls,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        // Отправляем поля ВСЕГДА (даже если пустые), чтобы можно было их очистить при смене категории
        price: price ? Number(price) : 0,
        salaryMin: salaryMin ? Number(salaryMin) : undefined,
        salaryMax: salaryMax ? Number(salaryMax) : undefined,
        discount: discount.trim(),
        budget: budget ? Number(budget) : undefined,
        address: address.trim(), // <-- ВОТ ГЛАВНЫЙ ФИКС! Передаем адрес
        nearby: nearby.trim(),
        serviceType: category === "services" ? serviceType : undefined,
      });
      onSaved(updated);
    } catch (err: any) {
      setServerError(err.response?.data?.message || "Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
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
          {/* ДИНАМИЧЕСКИЕ ПОЛЯ */}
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

          {category === "food" && (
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
            </>
          )}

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

          {/* АДРЕС (для еды и развлечений) */}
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
