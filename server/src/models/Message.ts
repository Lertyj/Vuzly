import mongoose, { Document, Schema, Types } from "mongoose";

export interface IMessage extends Document {
  conversation: Types.ObjectId;
  sender: Types.ObjectId;
  text: string;
  imageUrls: string[]; // <-- ДОБАВИЛИ
  replyTo?: Types.ObjectId;
  isEdited: boolean; // <-- ДОБАВИЛИ
  isDeleted: boolean; // <-- ДОБАВИЛИ
  createdAt: Date;
}
const MessageSchema: Schema = new Schema(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    replyTo: { type: Schema.Types.ObjectId, ref: "Message", default: null },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, trim: true, default: "" }, // Убрали required, чтобы можно было отправлять только фото
    imageUrls: [{ type: String }],
    isEdited: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model<IMessage>("Message", MessageSchema);
