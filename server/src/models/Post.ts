import mongoose, { Document, Schema, Types } from "mongoose";

export type PostCategory = "job" | "food" | "fun" | "teammate";

export interface IPost extends Document {
  title: string;
  description: string;
  category: PostCategory;
  price?: number;
  imageUrl?: string;
  author: Types.ObjectId;
  likes: Types.ObjectId[];
  commentsCount: number;
  likesCount: number;
  tags: string[];
  originalPost?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const PostSchema: Schema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: ["job", "food", "fun", "teammate"],
      required: true,
      index: true,
    },
    price: { type: Number, default: 0 },
    imageUrl: { type: String, default: "" },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
    commentsCount: { type: Number, default: 0 },
    likesCount: { type: Number, default: 0 },

    // ВАЖНО: Здесь мы просто определяем массив строк БЕЗ index: true
    tags: [{ type: String, trim: true }],

    originalPost: { type: Schema.Types.ObjectId, ref: "Post", default: null },
  },
  { timestamps: true },
);

// Составные индексы для быстрой фильтрации и сортировки
PostSchema.index({ category: 1, createdAt: -1 });
PostSchema.index({ originalPost: 1, createdAt: -1 });
PostSchema.index({ author: 1, createdAt: -1 });

// А вот здесь мы создаем индекс для тегов ЕДИНОЖДЫ.
// Больше нигде в файле индекса для tags быть не должно.
PostSchema.index({ tags: 1 });

export default mongoose.model<IPost>("Post", PostSchema);
