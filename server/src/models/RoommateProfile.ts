import mongoose, { Document, Schema, Types } from "mongoose";

export interface IRoommateProfile extends Document {
  user: Types.ObjectId;

  // Блок 1: Базовая инфа
  firstName: string;
  lastName: string;
  birthDate?: string;
  gender?: "male" | "female";
  university?: string;
  course?: string;
  photoUrl?: string;
  bio?: string; // Блок 9
  isExtendedFilled: boolean; // Флаг, заполнена ли анкета полностью
  studyShift?: "first" | "second"; // <-- ДОБАВИЛИ

  // Блок 2: Финансы и жилье
  housingStatus?: "searching_together" | "has_flat" | "dorm";
  maxBudget?: number;
  expenseSplit?: "50_50" | "separate";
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

  // Блок 6: Гости и Отношения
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
  isActive: boolean;
}

const RoommateProfileSchema: Schema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    birthDate: { type: String },
    gender: { type: String, enum: ["male", "female"] },
    university: { type: String },
    course: { type: String },
    photoUrl: { type: String },
    bio: { type: String, maxlength: 300 },
    isExtendedFilled: { type: Boolean, default: false },

    housingStatus: {
      type: String,
      enum: ["searching_together", "has_flat", "dorm"],
    },
    maxBudget: { type: Number },
    expenseSplit: { type: String, enum: ["50_50", "separate"] },
    paymentTimeliness: { type: String, enum: ["strict", "may_delay"] },
    needsContract: { type: String, enum: ["yes", "no"] },

    sleepTimeWeekdays: {
      type: String,
      enum: ["before_22", "22_00", "00_02", "after_02"],
    },
    wakeTimeWeekdays: {
      type: String,
      enum: ["before_07", "07_09", "09_11", "after_11"],
    },
    weekendsSleep: { type: String, enum: ["same", "shifted"] },
    sleepSensitivity: { type: String, enum: ["light", "deep"] },
    timeAtHome: { type: String, enum: ["only_sleep", "remote", "stable"] },

    foodPolicy: { type: String, enum: ["strict", "sharing", "communism"] },
    dishes: {
      type: String,
      enum: ["immediately", "end_of_day", "when_empty", "love", "hate"],
    },
    cooking: { type: String, enum: ["often", "rarely", "never"] },

    cleanliness: { type: String, enum: ["sterile", "moderate", "messy"] },
    cleaningSchedule: {
      type: String,
      enum: ["strict", "saturday", "as_needed"],
    },

    guestsPolicy: { type: String, enum: ["no_guests", "limited", "free"] },
    partnersPolicy: {
      type: String,
      enum: ["short_visits", "ok_with_long_stays"],
    },

    temperature: { type: String, enum: ["cold", "comfort", "hot"] },
    noiseLevel: { type: String, enum: ["silence", "background"] },

    smoking: { type: String, enum: ["no", "vape", "cigarettes"] },
    alcohol: { type: String, enum: ["never", "weekends"] },
    pets: { type: String, enum: ["no_pets", "have_pet", "ok_with_pets"] },
    oppositeGender: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    studyShift: { type: String, enum: ["first", "second"] }, // <-- ДОБАВИЛИ
  },
  { timestamps: true },
);

export default mongoose.model<IRoommateProfile>(
  "RoommateProfile",
  RoommateProfileSchema,
);
