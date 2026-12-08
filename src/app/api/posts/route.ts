//src/app/api/posts/route.ts
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import connectToDatabase from "@/lib/mongodb";
import { Post } from "@/models/Post";
import { Profile } from "@/models/Profile";

// GET /api/posts — Fetch all saved threads (newest first)
export async function GET() {
  try {
    await connectToDatabase();
    const posts = await Post.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(posts, { status: 200 });
  } catch (err) {
    console.error("Failed to fetch posts:", err);
    return NextResponse.json({ error: "Failed to load posts" }, { status: 500 });
  }
}

// POST /api/posts — Create a new thread
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const { groupId, title, content } = await req.json();

    if (!groupId || !title?.trim() || !content?.trim()) {
      return NextResponse.json(
        { error: "groupId, title, and content are required" },
        { status: 400 }
      );
    }

    // Pull the user's saved username from their MongoDB Profile
    const profile = await Profile.findOne({ userId }).lean();
    const author = (profile as { username?: string } | null)?.username || "member";
    const verifiedBadge =
      (profile as { verifiedBadge?: string } | null)?.verifiedBadge || "";

    const newPost = await Post.create({
      groupId,
      title: title.trim(),
      content: content.trim(),
      authorId: userId,
      author,
      verifiedBadge,
    });

    return NextResponse.json(newPost, { status: 201 });
  } catch (err) {
    console.error("Failed to create post:", err);
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}