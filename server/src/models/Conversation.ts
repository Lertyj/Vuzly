import mongoose, { Document, Schema, Types } from "mongoose";

export interface IConversation extends Document {
  participants: Types.ObjectId[];
  lastMessage?: Types.ObjectId;
  unread: Types.ObjectId[];
  deletedFor: Types.ObjectId[]; // <-- ДОБАВИЛИ
  wallpaper: string; // <-- ДОБАВИЛИ
  updatedAt: Date;
}

const ConversationSchema: Schema = new Schema(
  {
    participants: [
      { type: Schema.Types.ObjectId, ref: "User", required: true },
    ],
    lastMessage: { type: Schema.Types.ObjectId, ref: "Message" },
    unread: [{ type: Schema.Types.ObjectId, ref: "User" }],
    deletedFor: [{ type: Schema.Types.ObjectId, ref: "User" }], // <-- ДОБАВИЛИ
    wallpaper: { type: String, default: "" }, // <-- ДОБАВИЛИ
  },
  { timestamps: true },
);

export default mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema,
);
