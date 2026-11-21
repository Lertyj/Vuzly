import mongoose, { Document, Schema, Types } from "mongoose";

export type UserRole =
  | "user"
  | "admin"
  | "entrepreneur"
  | "company"
  | "event_entrepreneur"
  | "manager";
export interface IUser extends Document {
  name: string;
  username?: string;
  email: string;
  password?: string;
  avatarUrl?: string;
  isVerified: boolean;
  isVerifiedBadge: boolean;
  verificationCode?: string;
  followers: Types.ObjectId[];
  following: Types.ObjectId[];
  savedPosts: Types.ObjectId[];
  role: UserRole;
  bio?: string;
  subscriptionTier: "none" | "plus";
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
    subscriptionTier: {
      type: String,
      enum: ["none", "plus"],
      default: "none",
    }, // <-- ДОБАВИЛИ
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
    isVerifiedBadge: { type: Boolean, default: false },
    verificationCode: { type: String, select: false },
    followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: Schema.Types.ObjectId, ref: "User" }],
    savedPosts: [{ type: Schema.Types.ObjectId, ref: "Post" }],
    bio: { type: String, default: "", maxlength: 160 }, // <-- ДОБАВИЛИ
    role: {
      type: String,
      enum: [
        "user",
        "admin",
        "entrepreneur",
        "company",
        "event_entrepreneur",
        "manager",
      ],
      default: "user",
    },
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
