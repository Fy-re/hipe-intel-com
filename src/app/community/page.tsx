// src/app/community/page.tsx
"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Calendar, MapPin, Clock, MessageSquare, Users, ExternalLink, Plus, } from "lucide-react";
import { GROUPS, POSTS, EVENTS, EVENT_CATEGORIES, isUpcomingEvent, } from "@/data/community";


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
  const [tab, setTab] = useState<"groups" | "events">(searchParams.get("tab") === "events" ? "events" : "groups" );
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [eventCategory, setEventCategory] = useState("All");

  const activeGroup = GROUPS.find((g) => g.id === activeGroupId) ?? null;

  const filteredPosts = activeGroup
    ? POSTS.filter(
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
                    <button className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-sm font-medium px-5 py-2.5 rounded-xl transition shrink-0">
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
                            <span>@{post.author}</span>
                            <span>{post.createdAt}</span>
                          </div>
                          <h3 className="text-lg font-bold mb-2">{post.title}</h3>
                          <p className="text-sm text-gray-300 mb-4">{post.content}</p>
                          <div className="flex justify-between text-xs border-t border-gray-800 pt-3">
                            <span className="text-blue-400 font-medium">
                              {post.replies} replies
                            </span>
                            <button className="text-gray-400 hover:text-white transition">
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