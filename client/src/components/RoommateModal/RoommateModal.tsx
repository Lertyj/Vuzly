import React, { useState } from "react";
import api from "../../api/axios";
import ImageUploader from "../ImageUploader/ImageUploader";
import { X } from "lucide-react";
import { RoommateProfile } from "../../types/roommate";
import styles from "./RoommateModal.module.css";

interface Props {
  initialData: RoommateProfile | null;
  onClose: () => void;
  onSaved: (profile: RoommateProfile) => void;
}

// ВЫНЕСЛИ КОМПОНЕНТ СЮДА, ЧТОБЫ ОН НЕ ПЕРЕСОЗДАВАЛСЯ ПРИ КАЖДОМ КЛИКЕ
const ChoiceGroup = ({
  label,
  field,
  options,
  form,
  updateField,
}: {
  label: string;
  field: keyof RoommateProfile;
  options: { val: string; label: string }[];
  form: RoommateProfile;
  updateField: (field: keyof RoommateProfile, value: any) => void;
}) => (
  <div className={styles.field}>
    <label className={styles.label}>{label}</label>
    <div className={styles.optionsGrid}>
      {options.map((opt) => (
        <button
          key={opt.val}
          type="button"
          className={`${styles.optionBtn} ${form[field] === opt.val ? styles.optionBtnActive : ""}`}
          onClick={() => updateField(field, opt.val)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  </div>
);

const RoommateModal: React.FC<Props> = ({ initialData, onClose, onSaved }) => {
  const [form, setForm] = useState<RoommateProfile>(
    initialData || {
      user: "",
      firstName: "",
      lastName: "",
      isExtendedFilled: false,
      isActive: true, // <-- ВОТ ЭТА СТРОКА ЧИНИТ ОШИБКУ
      oppositeGender: false,
    },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateField = (field: keyof RoommateProfile, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setError("");
    if (!form.firstName || !form.lastName) {
      setError("Имя и фамилия обязательны");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put("/roommate/me", form);
      onSaved(data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Анкета соседа</h2>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.content}>
          {error && <div className={styles.error}>{error}</div>}

          <h3 className={styles.sectionTitle}>Блок 1: Визитка</h3>
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>Имя *</label>
              <input
                className={styles.input}
                value={form.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Фамилия *</label>
              <input
                className={styles.input}
                value={form.lastName}
                onChange={(e) => updateField("lastName", e.target.value)}
              />
            </div>
          </div>
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>Дата рождения</label>
              <input
                className={styles.input}
                type="date"
                value={form.birthDate || ""}
                onChange={(e) => updateField("birthDate", e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Пол</label>
              <select
                className={styles.input}
                value={form.gender || ""}
                onChange={(e) => updateField("gender", e.target.value)}
              >
                <option value="">Не указан</option>
                <option value="male">Парень</option>
                <option value="female">Девушка</option>
              </select>
            </div>
          </div>
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>ВУЗ</label>
              <input
                className={styles.input}
                value={form.university || ""}
                onChange={(e) => updateField("university", e.target.value)}
                placeholder="БГУИР, БГУ..."
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Курс</label>
              <select
                className={styles.input}
                value={form.course || ""}
                onChange={(e) => updateField("course", e.target.value)}
              >
                <option value="">Не указан</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="magistracy">Магистратура</option>
              </select>
            </div>
          </div>
          <div className={styles.field}>
            <label className={styles.label}>
              Фото (реальное лицо повышает шансы на 80%)
            </label>
            <ImageUploader
              value={form.photoUrl || ""}
              onChange={(url) => updateField("photoUrl", url)}
            />
          </div>

          <h3 className={styles.sectionTitle}>Блок 2: Финансы и Жилье</h3>
          <ChoiceGroup
            label="Статус жилья"
            field="housingStatus"
            form={form}
            updateField={updateField}
            options={[
              { val: "searching_together", label: "Ищу с нуля" },
              { val: "has_flat", label: "Есть квартира" },
              { val: "dorm", label: "Общежитие" },
            ]}
          />
          <div className={styles.field}>
            <label className={styles.label}>Максимальный бюджет (BYN)</label>
            <input
              className={styles.input}
              type="number"
              value={form.maxBudget || ""}
              onChange={(e) => updateField("maxBudget", Number(e.target.value))}
              placeholder="150 - 600+"
            />
          </div>
          <ChoiceGroup
            label="Деление расходов"
            field="expenseSplit"
            form={form}
            updateField={updateField}
            options={[
              { val: "50_50", label: "Строго 50/50" },
              { val: "separate", label: "Раздельные счета" },
              { val: "shared_budget", label: "Общий бюджет" }, // <-- ДОБАВИЛИ
            ]}
          />
          <ChoiceGroup
            label="Своевременность оплаты"
            field="paymentTimeliness"
            form={form}
            updateField={updateField}
            options={[
              { val: "strict", label: "Строго день в день" },
              { val: "may_delay", label: "Могут быть задержки" },
            ]}
          />
          <ChoiceGroup
            label="Официальный договор"
            field="needsContract"
            form={form}
            updateField={updateField}
            options={[
              { val: "yes", label: "Обязательно нужен" },
              { val: "no", label: "Не важно" },
            ]}
          />

          <h3 className={styles.sectionTitle}>Блок 3: Биоритмы</h3>
          <ChoiceGroup
            label="Смена учебы"
            field="studyShift"
            form={form}
            updateField={updateField}
            options={[
              { val: "first", label: "1-я смена (утро)" },
              { val: "second", label: "2-я смена (вечер)" },
            ]}
          />
          <ChoiceGroup
            label="Отбой в будни"
            field="sleepTimeWeekdays"
            form={form}
            updateField={updateField}
            options={[
              { val: "before_22", label: "До 22:00" },
              { val: "22_00", label: "22:00 - 00:00" },
              { val: "00_02", label: "00:00 - 02:00" },
              { val: "after_02", label: "После 02:00" },
            ]}
          />
          <ChoiceGroup
            label="Подъем в будни"
            field="wakeTimeWeekdays"
            form={form}
            updateField={updateField}
            options={[
              { val: "before_07", label: "До 07:00" },
              { val: "07_09", label: "07:00 - 09:00" },
              { val: "09_11", label: "09:00 - 11:00" },
              { val: "after_11", label: "После 11:00" },
            ]}
          />
          <ChoiceGroup
            label="Сон в выходные"
            field="weekendsSleep"
            form={form}
            updateField={updateField}
            options={[
              { val: "same", label: "Как в будни" },
              { val: "shifted", label: "Отсыпаюсь до обеда" },
            ]}
          />
          <ChoiceGroup
            label="Чуткость сна"
            field="sleepSensitivity"
            form={form}
            updateField={updateField}
            options={[
              { val: "light", label: "Чуткий" },
              { val: "deep", label: "Крепкий" },
            ]}
          />
          <ChoiceGroup
            label="Время дома"
            field="timeAtHome"
            form={form}
            updateField={updateField}
            options={[
              { val: "only_sleep", label: "Только ночую" },
              { val: "remote", label: "Дома 80% времени" },
              { val: "stable", label: "Стандартный график" },
            ]}
          />

          <h3 className={styles.sectionTitle}>Блок 4: Кухня</h3>
          <ChoiceGroup
            label="Продукты"
            field="foodPolicy"
            form={form}
            updateField={updateField}
            options={[
              { val: "strict", label: "Жесткие границы" },
              { val: "sharing", label: "Шеринг базовых" },
              { val: "communism", label: "Полный коммунизм" },
            ]}
          />
          <ChoiceGroup
            label="Посуда"
            field="dishes"
            form={form}
            updateField={updateField}
            options={[
              { val: "immediately", label: "Мою сразу" },
              { val: "end_of_day", label: "К концу дня" },
              { val: "when_empty", label: "Когда закончится" },
              { val: "love", label: "Люблю мыть" },
              { val: "hate", label: "Ненавижу мыть" },
            ]}
          />
          <ChoiceGroup
            label="Готовка"
            field="cooking"
            form={form}
            updateField={updateField}
            options={[
              { val: "often", label: "Готовлю часто" },
              { val: "rarely", label: "Редко и быстро" },
              { val: "never", label: "Не готовлю" },
            ]}
          />

          <h3 className={styles.sectionTitle}>Блок 5: Чистота</h3>
          <ChoiceGroup
            label="Порядок"
            field="cleanliness"
            form={form}
            updateField={updateField}
            options={[
              { val: "sterile", label: "Стерильность" },
              { val: "moderate", label: "Умеренность" },
              { val: "messy", label: "Пофигизм" },
            ]}
          />
          <ChoiceGroup
            label="Уборка"
            field="cleaningSchedule"
            form={form}
            updateField={updateField}
            options={[
              { val: "strict", label: "График дежурств" },
              { val: "saturday", label: "Генеральная по субботам" },
              { val: "as_needed", label: "По мере загрязнения" },
            ]}
          />

          <h3 className={styles.sectionTitle}>Блок 6: Гости</h3>
          <ChoiceGroup
            label="Политика гостей"
            field="guestsPolicy"
            form={form}
            updateField={updateField}
            options={[
              { val: "no_guests", label: "Тотальный запрет" },
              { val: "limited", label: "Ограниченный доступ" },
              { val: "free", label: "Свободный доступ" },
            ]}
          />
          <ChoiceGroup
            label="Партнеры сожителя"
            field="partnersPolicy"
            form={form}
            updateField={updateField}
            options={[
              { val: "short_visits", label: "Только короткие визиты" },
              { val: "ok_with_long_stays", label: "Спокойно к долгим" },
            ]}
          />

          <h3 className={styles.sectionTitle}>Блок 7: Микроклимат</h3>
          <ChoiceGroup
            label="Температура"
            field="temperature"
            form={form}
            updateField={updateField}
            options={[
              { val: "cold", label: "Пингвин (люблю холод)" },
              { val: "comfort", label: "Баланс" },
              { val: "hot", label: "Мерзляк (люблю тепло)" },
            ]}
          />
          <ChoiceGroup
            label="Шум"
            field="noiseLevel"
            form={form}
            updateField={updateField}
            options={[
              { val: "silence", label: "Идеальная тишина" },
              { val: "background", label: "Фоновый шум ок" },
            ]}
          />

          <h3 className={styles.sectionTitle}>Блок 8: Красные флаги</h3>
          <ChoiceGroup
            label="Курение"
            field="smoking"
            form={form}
            updateField={updateField}
            options={[
              { val: "no", label: "Против" },
              { val: "vape", label: "Вейп ок" },
              { val: "cigarettes", label: "Курю" },
            ]}
          />
          <ChoiceGroup
            label="Алкоголь"
            field="alcohol"
            form={form}
            updateField={updateField}
            options={[
              { val: "never", label: "Трезвенник" },
              { val: "weekends", label: "По выходным" },
            ]}
          />
          <ChoiceGroup
            label="Животные"
            field="pets"
            form={form}
            updateField={updateField}
            options={[
              { val: "no_pets", label: "Против" },
              { val: "have_pet", label: "У меня есть" },
              { val: "ok_with_pets", label: "Не против" },
            ]}
          />

          <div className={styles.field}>
            <label className={styles.label}>Кого вы ищете?</label>
            <div className={styles.optionsGrid}>
              <button
                type="button"
                className={`${styles.optionBtn} ${form.oppositeGender === false ? styles.optionBtnActive : ""}`}
                onClick={() => updateField("oppositeGender", false)}
              >
                Только своего пола
              </button>
              <button
                type="button"
                className={`${styles.optionBtn} ${form.oppositeGender === true ? styles.optionBtnActive : ""}`}
                onClick={() => updateField("oppositeGender", true)}
              >
                Любой пол
              </button>
            </div>
          </div>

          <h3 className={styles.sectionTitle}>Блок 9: О себе</h3>
          <div className={styles.field}>
            <textarea
              className={styles.textarea}
              value={form.bio || ""}
              onChange={(e) => updateField("bio", e.target.value)}
              maxLength={300}
              placeholder="Напиши пару предложений о своих увлечениях, хобби или требованиях, которые не вошли в анкету"
            />
          </div>
        </div>

        <div className={styles.footer}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={onClose}
            disabled={saving}
          >
            Отмена
          </button>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Сохраняем..." : "Сохранить"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoommateModal;
