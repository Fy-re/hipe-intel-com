import mongoose from "mongoose";

const ReplySchema = new mongoose.Schema(
  {
    authorId: { type: String, required: true },
    author: { type: String, required: true },
    verifiedBadge: { type: String, default: "" },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

const PostSchema = new mongoose.Schema(
  {
    groupId: { type: String, required: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    authorId: { type: String, required: true },
    author: { type: String, required: true },
    verifiedBadge: { type: String, default: "" },
    replies: { type: [ReplySchema], default: [] },
  },
  { timestamps: true }
);

export const Post =
  mongoose.models.Post || mongoose.model("Post", PostSchema);