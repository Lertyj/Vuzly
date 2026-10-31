import mongoose, { Document, Schema, Types } from "mongoose";

export interface IRoommateLike extends Document {
  sender: Types.ObjectId;
  receiver: Types.ObjectId;
  status: "pending" | "matched" | "rejected";
  comment?: string; // <-- ДОБАВИЛИ
  createdAt: Date;
}

const RoommateLikeSchema: Schema = new Schema({
  sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
  receiver: { type: Schema.Types.ObjectId, ref: "User", required: true },
  status: {
    type: String,
    enum: ["pending", "matched", "rejected"],
    default: "pending",
  },
  comment: { type: String, maxlength: 500 }, // <-- ДОБАВИЛИ
  createdAt: { type: Date, default: Date.now },
});

// Защита от дублирования лайков
RoommateLikeSchema.index({ sender: 1, receiver: 1 }, { unique: true });

export default mongoose.model<IRoommateLike>(
  "RoommateLike",
  RoommateLikeSchema,
);
