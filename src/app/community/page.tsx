// src/app/community/page.tsx
"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Calendar, MapPin, Clock, MessageSquare, Users, ExternalLink, Plus, Send, ShieldCheck, } from "lucide-react";
import { GROUPS, POSTS, EVENTS, EVENT_CATEGORIES, isUpcomingEvent, INITIAL_REPLIES, type Post, type Reply, } from "@/data/community";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, } from "@/components/ui/sheet";
import Link from "next/link";


const matches = (query: string, ...fields: string[]) =>
  fields.some((f) => f.toLowerCase().includes(query.toLowerCase()));

const pillStyle = (active: boolean) =>
  active
    ? "bg-blue-600 text-white"
    : "bg-gray-900 text-gray-300 border border-gray-800 hover:border-blue-500";

function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative flex-1 max-w-md">
      <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-gray-900 border border-gray-800 focus:border-blue-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition"
      />
    </div>
  );
}

function CommunityContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"groups" | "events">(searchParams.get("tab") === "events" ? "events" : "groups");
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [eventCategory, setEventCategory] = useState("All");

  const [activePost, setActivePost] = useState<Post | null>(null);
  const [repliesByPost, setRepliesByPost] =
    useState<Record<string, Reply[]>>(INITIAL_REPLIES);
  const [replyText, setReplyText] = useState("");

  const activeReplies = activePost ? repliesByPost[activePost.id] ?? [] : [];

  const handleAddReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !replyText.trim()) return;

    try {
      const res = await fetch(`/api/posts/${activePost.id}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyText.trim() }),
      });

      if (!res.ok) return;
      const saved = await res.json();

      const newReply: Reply = {
        id: saved._id,
        author: saved.author,
        authorId: saved.authorId,
        verifiedBadge: saved.verifiedBadge,
        createdAt: "Just now",
        content: saved.content,
      };

      // Add reply to the open thread drawer
      setRepliesByPost((prev) => ({
        ...prev,
        [activePost.id]: [...(prev[activePost.id] ?? []), newReply],
      }));

      // Bump the reply count on the post card in the feed
      setPosts((prev) =>
        prev.map((p) =>
          p.id === activePost.id ? { ...p, replies: p.replies + 1 } : p
        )
      );

      setReplyText("");
    } catch (err) {
      console.error("Error saving reply:", err);
    }
  };

  const [posts, setPosts] = useState<Post[]>(POSTS);
  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load saved posts from MongoDB on mount
  useEffect(() => {
    async function loadPosts() {
      try {
        const res = await fetch("/api/posts");
        if (!res.ok) return;
        const data = await res.json();

        const dbReplies: Record<string, Reply[]> = {};

        const dbPosts: Post[] = data.map((p: any) => {
          dbReplies[p._id] = Array.isArray(p.replies)
            ? p.replies.map((r: any) => ({
              id: r._id,
              author: r.author,
              authorId: r.authorId,
              verifiedBadge: r.verifiedBadge,
              createdAt: new Date(r.createdAt).toLocaleDateString(),
              content: r.content,
            }))
            : [];

          return {
            id: p._id,
            groupId: p.groupId,
            title: p.title,
            author: p.author,
            authorId: p.authorId,
            verifiedBadge: p.verifiedBadge,
            createdAt: new Date(p.createdAt).toLocaleDateString(),
            content: p.content,
            replies: dbReplies[p._id].length,
          };
        });

        if (dbPosts.length > 0) {
          setPosts(dbPosts);
          setRepliesByPost(dbReplies);
        } else {
          setPosts(POSTS);
          setRepliesByPost(INITIAL_REPLIES);
        }
      } catch (err) {
        console.error("Error loading posts:", err);
      }
    }
    loadPosts();
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroupId || !newTitle.trim() || !newContent.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: activeGroupId,
          title: newTitle.trim(),
          content: newContent.trim(),
        }),
      });

      if (!res.ok) return;
      const saved = await res.json();

      const createdPost: Post = {
        id: saved._id,
        groupId: saved.groupId,
        title: saved.title,
        author: saved.author,
        authorId: saved.authorId,
        verifiedBadge: saved.verifiedBadge,
        createdAt: "Just now",
        content: saved.content,
        replies: 0,
      };

      setPosts((prev) => [createdPost, ...prev]);
      setNewTitle("");
      setNewContent("");
      setIsNewPostOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeGroup = GROUPS.find((g) => g.id === activeGroupId) ?? null;

  const filteredPosts = activeGroup
    ? posts.filter(
      (p) =>
        p.groupId === activeGroup.id &&
        matches(query, p.title, p.content, p.author)
    )
    : [];

  const filteredEvents = EVENTS.filter(
    (e) =>
      isUpcomingEvent(e) &&
      (eventCategory === "All" || e.category === eventCategory) &&
      matches(query, e.title, e.host, e.location, e.description)
  );

  const switchTab = (next: "groups" | "events") => {
    setTab(next);
    setQuery("");
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white pt-28 pb-20 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-3">
            <span className="text-blue-500">Community</span> Hub
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl">
            Join discussion groups and upcoming IC workshops for CUNY students.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-3 border-b border-gray-800 pb-6 mb-8">
          <button
            onClick={() => switchTab("groups")}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition ${pillStyle(tab === "groups")}`}
          >
            <MessageSquare className="w-4 h-4" />
            Groups
          </button>
          <button
            onClick={() => switchTab("events")}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition ${pillStyle(tab === "events")}`}
          >
            <Calendar className="w-4 h-4" />
            Upcoming Events
          </button>
        </div>

        {/* GROUPS SPLIT-PANE */}
        {tab === "groups" && (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Left Sidebar: Group List */}
            <aside className="w-full lg:w-80 shrink-0 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 px-1">
                Discussion Groups
              </p>
              {GROUPS.map((group) => {
                const isActive = group.id === activeGroup?.id;
                const threadCount = POSTS.filter((p) => p.groupId === group.id).length;

                return (
                  <button
                    key={group.id}
                    onClick={() => {
                      setActiveGroupId(group.id);
                      setQuery("");
                    }}
                    className={`w-full text-left rounded-xl p-4 border transition ${isActive
                      ? "bg-blue-600/10 border-blue-500 text-white"
                      : "bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-700"
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm">{group.name}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-gray-400 shrink-0">
                        <Users className="w-3.5 h-3.5 text-blue-400" />
                        {group.members}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 line-clamp-2 mb-2">
                      {group.description}
                    </p>
                    <span className="text-xs text-blue-400 font-medium">
                      {threadCount} threads
                    </span>
                  </button>
                );
              })}
            </aside>

            {/* Right Pane: Prompt OR Active Group Feed */}
            <section className="flex-1 w-full space-y-6">
              {!activeGroup ? (
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[320px]">
                  <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4">
                    <MessageSquare className="w-6 h-6 text-blue-400" />
                  </div>
                  <h2 className="text-xl font-bold mb-2">
                    Select a group to get started
                  </h2>
                  <p className="text-sm text-gray-400 max-w-sm">
                    Choose a discussion group on the left to browse threads, ask
                    questions, and start posting.
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold">{activeGroup.name}</h2>
                      <p className="text-sm text-gray-400 mt-1">
                        {activeGroup.description}
                      </p>
                    </div>
                    <button
                      onClick={() => setIsNewPostOpen(true)}
                      className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-sm font-medium px-5 py-2.5 rounded-xl transition shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      New Post
                    </button>
                  </div>

                  <SearchBar
                    value={query}
                    onChange={setQuery}
                    placeholder={`Search in ${activeGroup.name}...`}
                  />

                  {filteredPosts.length === 0 ? (
                    <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center text-gray-400">
                      No threads found.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredPosts.map((post) => (
                        <div
                          key={post.id}
                          className="bg-gray-900 border border-gray-800 hover:border-blue-500 rounded-xl p-6 transition"
                        >
                          <div className="flex justify-between text-xs text-gray-400 mb-2">
                            <div className="flex items-center gap-2 text-xs text-gray-400">
                              {post.authorId ? (
                                <Link
                                  href={`/profile/${post.authorId}`}
                                  className="text-blue-400 hover:underline font-medium"
                                >
                                  @{post.author}
                                </Link>
                              ) : (
                                <span>@{post.author}</span>
                              )}
                              {post.verifiedBadge && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  <ShieldCheck className="w-3 h-3" />
                                  {post.verifiedBadge}
                                </span>
                              )}
                              <span>•</span>
                              <span>{post.createdAt}</span>
                            </div>
                            <span>{post.createdAt}</span>
                          </div>
                          <h3 className="text-lg font-bold mb-2">{post.title}</h3>
                          <p className="text-sm text-gray-300 mb-4">{post.content}</p>
                          <div className="flex justify-between text-xs border-t border-gray-800 pt-3">
                            <span className="text-blue-400 font-medium">
                              {post.replies} replies
                            </span>
                            <button
                              onClick={() => setActivePost(post)}
                              className="text-gray-400 hover:text-white transition"
                            >
                              Open thread →
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {/* UPCOMING EVENTS */}
        {tab === "events" && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Search events..."
              />
              <div className="flex gap-2 flex-wrap">
                {EVENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setEventCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs font-medium transition ${pillStyle(eventCategory === cat)}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredEvents.length === 0 ? (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center text-gray-400">
                No upcoming events found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEvents.map((event) => (
                  <div
                    key={event.id}
                    className="bg-gray-900 border border-gray-800 hover:border-blue-500 rounded-xl p-6 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          {event.host}
                        </span>
                        <span className="text-xs text-gray-400 bg-gray-950 px-3 py-1 rounded-full border border-gray-800">
                          {event.category}
                        </span>
                      </div>
                      <h2 className="text-xl font-bold mb-2">{event.title}</h2>
                      <p className="text-sm text-gray-300 mb-5 line-clamp-3">
                        {event.description}
                      </p>
                    </div>

                    <div>
                      <div className="space-y-2 text-xs text-gray-400 border-t border-gray-800 pt-4 mb-5">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          {event.date}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          {event.time}
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          {event.location}
                        </div>
                      </div>
                      <a
                        href={event.rsvpUrl}
                        className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-sm font-medium py-2.5 px-4 rounded-lg transition"
                      >
                        RSVP / Details
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* THREAD SLIDE-OVER DRAWER */}
        <Sheet
          open={!!activePost}
          onOpenChange={(open) => !open && setActivePost(null)}
        >
          <SheetContent
            side="right"
            className="w-full sm:max-w-lg bg-gray-950 border-l border-gray-800 text-white flex flex-col p-0"
          >
            {activePost && (
              <>
                <SheetHeader className="p-6 border-b border-gray-800 text-left">
                  <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                    <span>@{activePost.author}</span>
                    <span>•</span>
                    <span>{activePost.createdAt}</span>
                  </div>
                  <SheetTitle className="text-xl font-bold text-white">
                    {activePost.title}
                  </SheetTitle>
                  <SheetDescription className="text-sm text-gray-300 pt-2">
                    {activePost.content}
                  </SheetDescription>
                </SheetHeader>

                {/* Replies List */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Replies ({activeReplies.length})
                  </p>

                  {activeReplies.length === 0 ? (
                    <p className="text-sm text-gray-500 py-6 text-center">
                      No replies yet. Start the discussion below.
                    </p>
                  ) : (
                    activeReplies.map((reply) => (
                      <div
                        key={reply.id}
                        className="bg-gray-900 border border-gray-800 rounded-xl p-4"
                      >
                        <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                          <span className="text-blue-400 font-medium">
                            @{reply.author}
                          </span>
                          <span>{reply.createdAt}</span>
                        </div>
                        <p className="text-sm text-gray-200">{reply.content}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Reply Input */}
                <form
                  onSubmit={handleAddReply}
                  className="p-4 border-t border-gray-800 bg-gray-900/50 flex gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                    className="flex-1 bg-gray-900 border border-gray-800 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl transition shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* NEW POST SLIDE-OVER DRAWER */}
        <Sheet open={isNewPostOpen} onOpenChange={setIsNewPostOpen}>
          <SheetContent
            side="right"
            className="w-full sm:max-w-lg bg-gray-950 border-l border-gray-800 text-white flex flex-col p-6"
          >
            <SheetHeader className="text-left mb-6">
              <SheetTitle className="text-xl font-bold text-white">
                Create a New Thread
              </SheetTitle>
              <SheetDescription className="text-sm text-gray-400">
                Posting in{" "}
                <span className="text-blue-400 font-medium">
                  {GROUPS.find((g) => g.id === activeGroupId)?.name}
                </span>
              </SheetDescription>
            </SheetHeader>

            <form onSubmit={handleCreatePost} className="flex flex-col flex-1 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Tips for FBI Honors Internship interview?"
                  className="w-full bg-gray-900 border border-gray-800 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition"
                />
              </div>

              <div className="flex-1 flex flex-col">
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Details
                </label>
                <textarea
                  required
                  rows={6}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Share your question, resource, or discussion topic..."
                  className="w-full flex-1 bg-gray-900 border border-gray-800 focus:border-blue-500 rounded-xl p-4 text-sm text-white placeholder-gray-500 outline-none transition resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-xl transition"
              >
                {isSubmitting ? "Posting..." : "Publish Thread"}
              </button>
            </form>
          </SheetContent>
        </Sheet>


      </div>
    </main>
  );
}

export default function CommunityPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-950" />}>
      <CommunityContent />
    </Suspense>
  );
}