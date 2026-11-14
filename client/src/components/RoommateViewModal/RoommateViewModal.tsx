import React from "react";
import {
  X,
  GraduationCap,
  Wallet,
  Moon,
  Utensils,
  Sparkles,
  Users,
  Thermometer,
  AlertTriangle,
} from "lucide-react";
import { RoommateProfile } from "../../types/roommate";
import styles from "./RoommateViewModal.module.css";

interface Props {
  profile: any; // Используем any, так как данные приходят с populate
  onClose: () => void;
}

// Словарь для перевода технических значений в текст
const LABELS: Record<string, Record<string, string>> = {
  housingStatus: {
    searching_together: "Ищу с нуля вместе",
    has_flat: "Есть съемное жилье",
    dorm: "Общежитие",
  },
  expenseSplit: {
    "50_50": "Строго 50/50",
    separate: "Раздельные счета",
    shared_budget: "Общий бюджет",
  },
  paymentTimeliness: {
    strict: "Оплата день в день",
    may_delay: "Возможны задержки",
  },
  needsContract: { yes: "Нужен договор", no: "Без договора" },
  sleepTimeWeekdays: {
    before_22: "До 22:00",
    "22_00": "22:00 - 00:00",
    "00_02": "00:00 - 02:00",
    after_02: "После 02:00",
  },
  wakeTimeWeekdays: {
    before_07: "До 07:00",
    "07_09": "07:00 - 09:00",
    "09_11": "09:00 - 11:00",
    after_11: "После 11:00",
  },
  weekendsSleep: { same: "Как в будни", shifted: "Отсыпаюсь до обеда" },
  sleepSensitivity: { light: "Чуткий сон", deep: "Крепкий сон" },
  timeAtHome: {
    only_sleep: "Дома только ночую",
    remote: "Дома 80% времени",
    stable: "Стандартный график",
  },
  foodPolicy: {
    strict: "Жесткие границы",
    sharing: "Шеринг базовых",
    communism: "Полный коммунизм",
  },
  dishes: {
    immediately: "Моет сразу",
    end_of_day: "К концу дня",
    when_empty: "Когда закончится",
    love: "Любит мыть",
    hate: "Ненавидит мыть",
  },
  cooking: {
    often: "Готовит часто",
    rarely: "Готовит редко",
    never: "Не готовит",
  },
  cleanliness: {
    sterile: "Стерильность",
    moderate: "Умеренность",
    messy: "Пофигизм",
  },
  cleaningSchedule: {
    strict: "График дежурств",
    saturday: "Генеральная по субботам",
    as_needed: "По мере загрязнения",
  },
  guestsPolicy: {
    no_guests: "Тотальный запрет",
    limited: "Ограниченный доступ",
    free: "Свободный доступ",
  },
  partnersPolicy: {
    short_visits: "Только короткие визиты",
    ok_with_long_stays: "Спокойно к долгим",
  },
  temperature: {
    cold: "Любит холод (Пингвин)",
    comfort: "Комфортный баланс",
    hot: "Любит тепло (Мерзляк)",
  },
  noiseLevel: { silence: "Идеальная тишина", background: "Фоновый шум ок" },
  smoking: { no: "Против курения", vape: "Вейп ок", cigarettes: "Курит" },
  alcohol: { never: "Не пьет", weekends: "По выходным" },
  pets: {
    no_pets: "Против животных",
    have_pet: "Есть питомец",
    ok_with_pets: "Не против питомцев",
  },
};

const RoommateViewModal: React.FC<Props> = ({ profile, onClose }) => {
  const age =
    new Date().getFullYear() -
    new Date(profile.birthDate || "2000").getFullYear();
  const genderText =
    profile.gender === "male"
      ? "Парень"
      : profile.gender === "female"
        ? "Девушка"
        : "";
  const shiftText =
    profile.studyShift === "first"
      ? "1-я смена"
      : profile.studyShift === "second"
        ? "2-я смена"
        : "";

  // Хелпер для вывода строки с иконкой
  const InfoRow = ({
    icon,
    label,
    value,
  }: {
    icon: React.ReactNode;
    label: string;
    value?: string;
  }) => {
    if (!value) return null;
    return (
      <div className={styles.row}>
        <div className={styles.rowIcon}>{icon}</div>
        <div className={styles.rowContent}>
          <span className={styles.rowLabel}>{label}</span>
          <span className={styles.rowValue}>{value}</span>
        </div>
      </div>
    );
  };

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.topInfo}>
            <img
              src={profile.photoUrl || "/default-avatar.png"}
              alt="Avatar"
              className={styles.avatar}
            />
            <h2>
              {profile.firstName}, {age} лет
            </h2>
            {genderText && <p className={styles.subtitle}>{genderText}</p>}
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Учеба</h3>
            <InfoRow
              icon={<GraduationCap size={20} />}
              label="ВУЗ"
              value={profile.university}
            />
            <InfoRow
              icon={<GraduationCap size={20} />}
              label="Курс"
              value={`${profile.course} курс`}
            />
            <InfoRow
              icon={<GraduationCap size={20} />}
              label="Смена"
              value={shiftText}
            />
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Жилье и финансы</h3>
            <InfoRow
              icon={<Wallet size={20} />}
              label="Бюджет"
              value={
                profile.maxBudget ? `до ${profile.maxBudget} BYN` : undefined
              }
            />
            <InfoRow
              icon={<Wallet size={20} />}
              label="Статус жилья"
              value={LABELS.housingStatus[profile.housingStatus]}
            />
            <InfoRow
              icon={<Wallet size={20} />}
              label="Расходы"
              value={LABELS.expenseSplit[profile.expenseSplit]}
            />
            <InfoRow
              icon={<Wallet size={20} />}
              label="Оплата"
              value={LABELS.paymentTimeliness[profile.paymentTimeliness]}
            />
            <InfoRow
              icon={<Wallet size={20} />}
              label="Договор"
              value={LABELS.needsContract[profile.needsContract]}
            />
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Биоритмы</h3>
            <InfoRow
              icon={<Moon size={20} />}
              label="Отбой"
              value={LABELS.sleepTimeWeekdays[profile.sleepTimeWeekdays]}
            />
            <InfoRow
              icon={<Moon size={20} />}
              label="Подъем"
              value={LABELS.wakeTimeWeekdays[profile.wakeTimeWeekdays]}
            />
            <InfoRow
              icon={<Moon size={20} />}
              label="Сон"
              value={LABELS.sleepSensitivity[profile.sleepSensitivity]}
            />
            <InfoRow
              icon={<Moon size={20} />}
              label="Выходные"
              value={LABELS.weekendsSleep[profile.weekendsSleep]}
            />
            <InfoRow
              icon={<Moon size={20} />}
              label="Время дома"
              value={LABELS.timeAtHome[profile.timeAtHome]}
            />
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Быт и чистота</h3>
            <InfoRow
              icon={<Sparkles size={20} />}
              label="Порядок"
              value={LABELS.cleanliness[profile.cleanliness]}
            />
            <InfoRow
              icon={<Sparkles size={20} />}
              label="Уборка"
              value={LABELS.cleaningSchedule[profile.cleaningSchedule]}
            />
            <InfoRow
              icon={<Utensils size={20} />}
              label="Продукты"
              value={LABELS.foodPolicy[profile.foodPolicy]}
            />
            <InfoRow
              icon={<Utensils size={20} />}
              label="Посуда"
              value={LABELS.dishes[profile.dishes]}
            />
            <InfoRow
              icon={<Utensils size={20} />}
              label="Готовка"
              value={LABELS.cooking[profile.cooking]}
            />
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Гости и микроклимат</h3>
            <InfoRow
              icon={<Users size={20} />}
              label="Гости"
              value={LABELS.guestsPolicy[profile.guestsPolicy]}
            />
            <InfoRow
              icon={<Users size={20} />}
              label="Партнеры"
              value={LABELS.partnersPolicy[profile.partnersPolicy]}
            />
            <InfoRow
              icon={<Thermometer size={20} />}
              label="Температура"
              value={LABELS.temperature[profile.temperature]}
            />
            <InfoRow
              icon={<Thermometer size={20} />}
              label="Шум"
              value={LABELS.noiseLevel[profile.noiseLevel]}
            />
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Красные флаги</h3>
            <InfoRow
              icon={<AlertTriangle size={20} />}
              label="Курение"
              value={LABELS.smoking[profile.smoking]}
            />
            <InfoRow
              icon={<AlertTriangle size={20} />}
              label="Алкоголь"
              value={LABELS.alcohol[profile.alcohol]}
            />
            <InfoRow
              icon={<AlertTriangle size={20} />}
              label="Животные"
              value={LABELS.pets[profile.pets]}
            />
            <InfoRow
              icon={<AlertTriangle size={20} />}
              label="Пол"
              value={
                profile.oppositeGender
                  ? "Живет с противоположным"
                  : "Только однополые"
              }
            />
          </div>

          {profile.bio && (
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>О себе</h3>
              <p className={styles.bio}>{profile.bio}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RoommateViewModal;
