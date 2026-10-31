// Словарь для перевода технических значений в русский текст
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
    before_22: "Отбой до 22:00",
    "22_00": "Отбой 22:00-00:00",
    "00_02": "Отбой 00:00-02:00",
    after_02: "Отбой после 02:00",
  },
  wakeTimeWeekdays: {
    before_07: "Подъем до 07:00",
    "07_09": "Подъем 07:00-09:00",
    "09_11": "Подъем 09:00-11:00",
    after_11: "Подъем после 11:00",
  },
  weekendsSleep: {
    same: "Спит как в будни",
    shifted: "Отсыпается на выходных",
  },
  sleepSensitivity: { light: "Чуткий сон", deep: "Крепкий сон" },
  timeAtHome: {
    only_sleep: "Дома только ночует",
    remote: "Дома 80% времени",
    stable: "Стандартный график",
  },
  foodPolicy: {
    strict: "Жесткие границы продуктов",
    sharing: "Шеринг базовых продуктов",
    communism: "Полный коммунизм",
  },
  dishes: {
    immediately: "Моет посуду сразу",
    end_of_day: "Посуда к концу дня",
    when_empty: "Посуда, когда закончится",
    love: "Любит мыть посуду",
    hate: "Ненавидит мыть посуду",
  },
  cooking: {
    often: "Готовит часто",
    rarely: "Готовит редко",
    never: "Не готовит",
  },
  cleanliness: {
    sterile: "Стерильная чистота",
    moderate: "Умеренный порядок",
    messy: "Пофигизм к порядку",
  },
  cleaningSchedule: {
    strict: "График дежурств",
    saturday: "Уборка по субботам",
    as_needed: "Уборка по мере загрязнения",
  },
  guestsPolicy: {
    no_guests: "Без гостей",
    limited: "Ограниченные гости",
    free: "Свободные гости",
  },
  partnersPolicy: {
    short_visits: "Партнеры только с визитами",
    ok_with_long_stays: "Партнеры могут жить",
  },
  temperature: {
    cold: "Любит холод",
    comfort: "Комфортная температура",
    hot: "Любит тепло",
  },
  noiseLevel: { silence: "Идеальная тишина", background: "Фоновый шум ок" },
  smoking: { no: "Против курения", vape: "Вейп ок", cigarettes: "Курит" },
  alcohol: { never: "Не пьет", weekends: "Пьет по выходным" },
  pets: {
    no_pets: "Против животных",
    have_pet: "Есть питомец",
    ok_with_pets: "Не против питомцев",
  },
};

const KEYS_TO_COMPARE = [
  "housingStatus",
  "expenseSplit",
  "paymentTimeliness",
  "needsContract",
  "sleepTimeWeekdays",
  "wakeTimeWeekdays",
  "weekendsSleep",
  "sleepSensitivity",
  "timeAtHome",
  "foodPolicy",
  "dishes",
  "cooking",
  "cleanliness",
  "cleaningSchedule",
  "guestsPolicy",
  "partnersPolicy",
  "temperature",
  "noiseLevel",
  "smoking",
  "alcohol",
  "pets",
];

export const calculateCompatibility = (
  myProfile: any,
  targetProfile: any,
): number => {
  if (
    !myProfile ||
    !myProfile.isExtendedFilled ||
    !targetProfile ||
    !targetProfile.isExtendedFilled
  ) {
    return 100;
  }

  let matches = 0;
  let total = 0;

  KEYS_TO_COMPARE.forEach((key) => {
    if (myProfile[key] && targetProfile[key]) {
      total++;
      if (myProfile[key] === targetProfile[key]) matches++;
    }
  });

  if (myProfile.maxBudget && targetProfile.maxBudget) {
    total++;
    if (Math.abs(myProfile.maxBudget - targetProfile.maxBudget) <= 100)
      matches++;
  }

  if (
    myProfile.oppositeGender !== undefined &&
    targetProfile.oppositeGender !== undefined
  ) {
    total++;
    if (myProfile.oppositeGender === targetProfile.oppositeGender) matches++;
  }

  if (total === 0) return 100;
  return Math.round((matches / total) * 100);
};

// НОВАЯ ФУНКЦИЯ ДЛЯ ПОЛУЧЕНИЯ ДЕТАЛЕЙ
export const getCompatibilityDetails = (myProfile: any, targetProfile: any) => {
  const details: { label: string; value: string }[] = [];

  if (
    !myProfile ||
    !myProfile.isExtendedFilled ||
    !targetProfile ||
    !targetProfile.isExtendedFilled
  ) {
    return details; // Если не заполнено, деталей нет
  }

  KEYS_TO_COMPARE.forEach((key) => {
    if (
      myProfile[key] &&
      targetProfile[key] &&
      myProfile[key] === targetProfile[key]
    ) {
      const humanLabel = LABELS[key]?.[myProfile[key]] || myProfile[key];
      details.push({ label: key, value: humanLabel });
    }
  });

  // Бюджет
  if (
    myProfile.maxBudget &&
    targetProfile.maxBudget &&
    Math.abs(myProfile.maxBudget - targetProfile.maxBudget) <= 100
  ) {
    details.push({ label: "Бюджет", value: `Совпадает (±100 BYN)` });
  }

  // Пол
  if (myProfile.oppositeGender === targetProfile.oppositeGender) {
    details.push({
      label: "Пол",
      value: myProfile.oppositeGender
        ? "Оба за проживание с противоположным полом"
        : "Оба против проживания с противоположным полом",
    });
  }

  return details;
};
