import mongoose, { Document, Schema, Types } from "mongoose";

export type PostCategory =
  | "job"
  | "food"
  | "fun"
  | "teammate"
  | "general"
  | "services";

export interface IPost extends Document {
  title: string;
  description: string;
  category: PostCategory;
  price?: number;
  salaryMin?: number;
  salaryMax?: number;
  discount?: string;
  budget?: number;
  imageUrl?: string;
  author: Types.ObjectId;
  likes: Types.ObjectId[];
  commentsCount: number;
  likesCount: number;
  tags: string[];
  imageUrls: string[];
  location?: {
    lat: number;
    lng: number;
  };
  address?: string; // <-- ДОБАВИЛИ
  nearby?: string; // <-- ДОБАВИЛИ
  serviceType?: "provide" | "need";
  originalPost?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}
const PostSchema: Schema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, set: (val: string) => val },
    category: {
      type: String,
      enum: ["job", "food", "fun", "teammate", "general", "services"],
      required: true,
      index: true,
    },
    price: { type: Number, default: 0 },
    salaryMin: { type: Number, default: null },
    salaryMax: { type: Number, default: null },
    discount: { type: String, default: "" },
    budget: { type: Number, default: null },
    imageUrl: { type: String, default: "" },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    commentsCount: { type: Number, default: 0 },
    likesCount: { type: Number, default: 0 },
    serviceType: { type: String, enum: ["provide", "need"] },
    tags: [{ type: String, trim: true }],
    originalPost: { type: Schema.Types.ObjectId, ref: "Post", default: null },
    address: { type: String, default: "" },
    nearby: { type: String, default: "", trim: true }, // <-- ДОБАВИЛИ
    imageUrls: [{ type: String }],
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { timestamps: true },
);
// Составные индексы для быстрой фильтрации и сортировки
PostSchema.index({ category: 1, createdAt: -1 });
PostSchema.index({ originalPost: 1, createdAt: -1 });
PostSchema.index({ author: 1, createdAt: -1 });
PostSchema.index({ tags: 1 });

export default mongoose.model<IPost>("Post", PostSchema);
