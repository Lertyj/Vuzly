import mongoose, { Document, Schema, Types } from "mongoose";

export interface IUser extends Document {
  name: string;
  username?: string; // Делаем необязательным для старых юзеров
  email: string;
  password?: string;
  avatarUrl?: string;
  isVerified: boolean;
  verificationCode?: string;
  followers: Types.ObjectId[];
  following: Types.ObjectId[];
  savedPosts: Types.ObjectId[];
  role: "user" | "admin";
}

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, select: false },
    avatarUrl: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    verificationCode: { type: String, select: false },
    followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: Schema.Types.ObjectId, ref: "User" }],
    savedPosts: [{ type: Schema.Types.ObjectId, ref: "Post" }],
    role: { type: String, enum: ["user", "admin"], default: "user" },
  },
  { timestamps: true },
);

UserSchema.pre("save", async function (this: IUser) {
  if (!this.username) {
    const base = this.email.split("@")[0].replace(/[^a-z0-9]/g, "") || "user";
    this.username = `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
  }
});

export default mongoose.model<IUser>("User", UserSchema);
