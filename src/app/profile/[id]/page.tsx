// src/app/profile/[id]/page.tsx
export const dynamic = "force-dynamic";

import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, Briefcase, Globe, GraduationCap, Lock, MessageSquare, Pencil, ShieldCheck, Sparkles, Target, } from "lucide-react";
import connectToDatabase from "@/lib/mongodb";
import { Profile } from "@/models/Profile";
import { Post } from "@/models/Post";
import { GROUPS } from "@/data/community";

interface ProfileDoc {
  userId: string;
  username?: string;
  occupation?: string;
  major?: string;
  school?: string;
  expertise?: string;
  aspiration?: string;
  isPrivate?: boolean;
  verifiedBadge?: string;
}

interface PostDoc {
  _id: { toString(): string };
  groupId: string;
  title: string;
  content: string;
  createdAt: Date;
  replies?: unknown[];
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const fromDashboard = from === "dashboard";

  const { userId: currentUserId } = await auth();
  const isOwner = currentUserId === id;

  await connectToDatabase();

  const profile = (await Profile.findOne({
    userId: id,
  }).lean()) as ProfileDoc | null;

  // 1. Profile does not exist
  if (!profile) {
    return (
      <main className="min-h-screen bg-gray-950 text-white pt-28 pb-20 px-4">
        <div className="max-w-2xl mx-auto bg-gray-900 border border-gray-800 rounded-2xl p-10 text-center">
          <h1 className="text-2xl font-bold mb-2">Profile Not Found</h1>
          <p className="text-sm text-gray-400 mb-6">
            This member hasn&apos;t set up their profile yet.
          </p>
          <div className="flex items-center justify-center gap-3">
            {isOwner && (
              <Link
                href="/profile/setup"
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition"
              >
                Set Up Your Profile
              </Link>
            )}
            <Link
              href="/community"
              className="bg-gray-800 hover:bg-gray-700 text-gray-200 text-sm font-medium px-5 py-2.5 rounded-xl transition"
            >
              Back to Community
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const displayName = profile.username || "member";

  // 2. Private profile viewed by someone else
  if (profile.isPrivate && !isOwner) {
    return (
      <main className="min-h-screen bg-gray-950 text-white pt-28 pb-20 px-4">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/community"
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white mb-6 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Community
          </Link>

          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-5 h-5 text-blue-400" />
            </div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <h1 className="text-2xl font-bold">@{displayName}</h1>
              {profile.verifiedBadge && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {profile.verifiedBadge}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-400 max-w-md mx-auto">
              This member has enabled privacy mode. Their profile details and
              activity are hidden from public view.
            </p>
          </div>
        </div>
      </main>
    );
  }

  // 3. Public profile (or owner viewing their own profile)
  const userPosts = (await Post.find({ authorId: id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean()) as unknown as PostDoc[];

  const groupNameMap = new Map(GROUPS.map((g) => [g.id, g.name]));

  return (
    <main className="min-h-screen bg-gray-950 text-white pt-28 pb-20 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {!fromDashboard && (
          <Link
            href="/community"
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Community
          </Link>
        )}

        {/* Identity Header Card */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-xl font-bold text-blue-400 shrink-0">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    @{displayName}
                  </h1>
                  {profile.verifiedBadge && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {profile.verifiedBadge}
                    </span>
                  )}
                  {isOwner && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${profile.isPrivate
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          : "bg-gray-800 text-gray-300 border-gray-700"
                        }`}
                    >
                      {profile.isPrivate ? (
                        <>
                          <Lock className="w-3 h-3" /> Private
                        </>
                      ) : (
                        <>
                          <Globe className="w-3 h-3" /> Public
                        </>
                      )}
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-400 mt-1">
                  {profile.major && profile.school
                    ? `${profile.major} @ ${profile.school}`
                    : profile.occupation || "HIPE INTEL COM Member"}
                </p>
              </div>
            </div>

            {isOwner && (
              <Link
                href="/profile/edit"
                className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition shrink-0"
              >
                <Pencil className="w-4 h-4" />
                Edit Profile
              </Link>
            )}
          </div>

          {/* Professional / IC Details Grid (No PII) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 pt-6 border-t border-gray-800">
            <div className="bg-gray-950/60 border border-gray-800/80 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-400 mb-1">
                <Target className="w-3.5 h-3.5 text-blue-400" />
                Target Agency
              </div>
              <p className="text-sm font-semibold text-white">
                {profile.aspiration || "Not specified"}
              </p>
            </div>

            <div className="bg-gray-950/60 border border-gray-800/80 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-400 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Area of Expertise
              </div>
              <p className="text-sm font-semibold text-white">
                {profile.expertise || "Not specified"}
              </p>
            </div>

            <div className="bg-gray-950/60 border border-gray-800/80 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-400 mb-1">
                <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
                School &amp; Major
              </div>
              <p className="text-sm font-semibold text-white">
                {profile.school
                  ? `${profile.school}${profile.major ? ` — ${profile.major}` : ""}`
                  : "Not specified"}
              </p>
            </div>

            <div className="bg-gray-950/60 border border-gray-800/80 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-400 mb-1">
                <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                Role / Status
              </div>
              <p className="text-sm font-semibold text-white">
                {profile.occupation || "Not specified"}
              </p>
            </div>
          </div>
        </section>

        {/* Recent Community Threads */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-white">
              Recent Discussions ({userPosts.length})
            </h2>
            <Link
              href="/community"
              className="text-xs font-medium text-blue-400 hover:text-blue-300 transition"
            >
              Visit Community →
            </Link>
          </div>

          {userPosts.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center bg-gray-950/50 border border-gray-800/80 rounded-xl">
              {isOwner
                ? "You haven't started any discussions yet."
                : "No public discussions yet."}
            </p>
          ) : (
            <div className="space-y-3">
              {userPosts.map((post) => (
                <Link
                  key={post._id.toString()}
                  href="/community"
                  className="block bg-gray-950/60 border border-gray-800 hover:border-blue-500 rounded-xl p-4 transition"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-gray-400 mb-1.5">
                    <span className="text-blue-400 font-medium">
                      {groupNameMap.get(post.groupId) || post.groupId}
                    </span>
                    <span>
                      {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white mb-1">
                    {post.title}
                  </h3>
                  <p className="text-sm text-gray-400 line-clamp-2 mb-2.5">
                    {post.content}
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                    <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                    <span>
                      {Array.isArray(post.replies) ? post.replies.length : 0}{" "}
                      replies
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}