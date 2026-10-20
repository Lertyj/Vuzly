import mongoose, { Document, Schema, Types } from "mongoose";

export interface IUserAction extends Document {
  user?: Types.ObjectId;
  action: string;
  details?: Record<string, any>;
  ip?: string;
  createdAt: Date;
}

const UserActionSchema: Schema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User" },
  action: { type: String, required: true, index: true },
  details: { type: Schema.Types.Mixed },
  ip: { type: String },
  createdAt: { type: Date, default: Date.now, index: true },
});

export default mongoose.model<IUserAction>("UserAction", UserActionSchema);
