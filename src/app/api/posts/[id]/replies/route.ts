//src/app/api/posts/[id]/replies/route.ts

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import { Post } from "@/models/Post";
import { Profile } from "@/models/Profile";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid post ID" }, { status: 400 });
    }

    const { content } = await req.json();
    if (!content?.trim()) {
      return NextResponse.json(
        { error: "Reply content is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Pull the replier's username & badge from MongoDB Profile
    const profile = await Profile.findOne({ userId }).lean();
    const author =
      (profile as { username?: string } | null)?.username || "member";
    const verifiedBadge =
      (profile as { verifiedBadge?: string } | null)?.verifiedBadge || "";

    const updatedPost = await Post.findByIdAndUpdate(
      id,
      {
        $push: {
          replies: {
            authorId: userId,
            author,
            verifiedBadge,
            content: content.trim(),
          },
        },
      },
      { new: true }
    ).lean();

    if (!updatedPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Grab the newly saved reply (the last item in the array)
    const savedReplies = (updatedPost as { replies?: any[] }).replies ?? [];
    const createdReply = savedReplies[savedReplies.length - 1];

    return NextResponse.json(createdReply, { status: 201 });
  } catch (err) {
    console.error("Failed to add reply:", err);
    return NextResponse.json(
      { error: "Failed to save reply" },
      { status: 500 }
    );
  }
}