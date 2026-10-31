import mongoose, { Document, Schema, Types } from "mongoose";

export interface IConversation extends Document {
  participants: Types.ObjectId[];
  lastMessage?: Types.ObjectId;
  unread: Types.ObjectId[]; // <-- ДОБАВИЛИ
  updatedAt: Date;
}

const ConversationSchema: Schema = new Schema(
  {
    participants: [
      { type: Schema.Types.ObjectId, ref: "User", required: true },
    ],
    lastMessage: { type: Schema.Types.ObjectId, ref: "Message" },
    unread: [{ type: Schema.Types.ObjectId, ref: "User" }], // <-- ДОБАВИЛИ
  },
  { timestamps: true },
);

export default mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema,
);
