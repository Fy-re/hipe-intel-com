// src/app/dashboard/page.tsx
export const dynamic = "force-dynamic";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import connectToDatabase from "@/lib/mongodb";
import { Profile } from "@/models/Profile";

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  await connectToDatabase();
  const profile = await Profile.findOne({ userId }).select("_id").lean();

  if (!profile) {
    redirect("/profile/setup");
  }

  redirect(`/profile/${userId}?from=dashboard`);
}