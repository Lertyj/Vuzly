import mongoose, { Document, Schema, Types } from "mongoose";

export type NotificationType = "like" | "follow" | "comment" | "roommate_like";

export interface INotification extends Document {
  recipient: Types.ObjectId; // кому пришло
  sender: Types.ObjectId; // кто сделал действие
  type: NotificationType;
  post?: Types.ObjectId; // если про пост
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["like", "follow", "comment", "roommate_like"],
      required: true,
    },
    post: { type: Schema.Types.ObjectId, ref: "Post", default: null },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

// Составной индекс для выборки «мои непрочитанные, новые сверху»
NotificationSchema.index({ recipient: 1, createdAt: -1 });

export default mongoose.model<INotification>(
  "Notification",
  NotificationSchema,
);
