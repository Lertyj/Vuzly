import mongoose, { Document, Schema, Types } from "mongoose";

export interface IComment extends Document {
  post: Types.ObjectId;
  author: Types.ObjectId;
  text: string;
  likes: Types.ObjectId[]; // <-- Обязательно
  parentId?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema: Schema = new Schema(
  {
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    likes: [{ type: Schema.Types.ObjectId, ref: "User" }], // <-- Обязательно
    parentId: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
  },
  { timestamps: true },
);

// Для быстрой выборки «комментарии конкретного поста, новые сверху»
CommentSchema.index({ post: 1, createdAt: -1 });

export default mongoose.model<IComment>("Comment", CommentSchema);
