export interface RoommateProfile {
  _id?: string;
  user: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  gender?: "male" | "female";
  university?: string;
  course?: string;
  photoUrl?: string;
  bio?: string;
  isExtendedFilled: boolean;
  isActive: boolean;
  studyShift?: "first" | "second"; // <-- ДОБАВИЛИ
  // Блок 2: Финансы
  housingStatus?: "searching_together" | "has_flat" | "dorm";
  maxBudget?: number;
  expenseSplit?: "50_50" | "separate" | "shared_budget";
  paymentTimeliness?: "strict" | "may_delay";
  needsContract?: "yes" | "no";

  // Блок 3: Биоритмы
  sleepTimeWeekdays?: "before_22" | "22_00" | "00_02" | "after_02";
  wakeTimeWeekdays?: "before_07" | "07_09" | "09_11" | "after_11";
  weekendsSleep?: "same" | "shifted";
  sleepSensitivity?: "light" | "deep";
  timeAtHome?: "only_sleep" | "remote" | "stable";

  // Блок 4: Кухня
  foodPolicy?: "strict" | "sharing" | "communism";
  dishes?: "immediately" | "end_of_day" | "when_empty" | "love" | "hate";
  cooking?: "often" | "rarely" | "never";

  // Блок 5: Чистота
  cleanliness?: "sterile" | "moderate" | "messy";
  cleaningSchedule?: "strict" | "saturday" | "as_needed";

  // Блок 6: Гости
  guestsPolicy?: "no_guests" | "limited" | "free";
  partnersPolicy?: "short_visits" | "ok_with_long_stays";

  // Блок 7: Микроклимат
  temperature?: "cold" | "comfort" | "hot";
  noiseLevel?: "silence" | "background";

  // Блок 8: Красные флаги
  smoking?: "no" | "vape" | "cigarettes";
  alcohol?: "never" | "weekends";
  pets?: "no_pets" | "have_pet" | "ok_with_pets";
  oppositeGender?: boolean;
}
