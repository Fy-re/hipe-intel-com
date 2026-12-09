// src/app/api/profile/edit/route.ts

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import connectToDatabase from "@/lib/mongodb";
import { Profile } from "@/models/Profile";

export async function PUT(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const data = await req.json();

    const allowedUpdates = {
      occupation: data.occupation ?? "",
      major: data.occupation === "Student" ? data.major ?? "" : "",
      school: data.occupation === "Student" ? data.school ?? "" : "",
      expertise: data.expertise ?? "",
      aspiration: data.aspiration ?? "",
      isPrivate: Boolean(data.isPrivate),
      age: data.age ?? "",
      birthday: data.birthday ?? "",
      gender: data.gender ?? "",
      ethnicity: data.ethnicity ?? "",
      race: data.race ?? "",
    };

    const updated = await Profile.findOneAndUpdate(
      { userId },
      { $set: allowedUpdates },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({ updated: true, profile: updated });
  } catch (err) {
    console.error("Error updating profile:", err);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}