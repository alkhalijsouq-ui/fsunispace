"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { MessageSquare, ArrowBigUp, ArrowBigDown, Bookmark, Flag, Search, Loader2, BarChart3, Trash2, Share2, Check, BookOpen, Layers, HelpCircle, PenLine } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PollCard, type PollData } from "@/components/community/poll-card";

interface PostItem {
  id: string;
  title: string;
  content: string;
  link_url: string | null;
  upvotes_count: number;
  downvotes_count: number;
  comments_count: number;
  created_at: string;
  post_categories?: { name: string; slug: string } | null;
  profiles?: { full_name: string } | null;
  polls?: PollData[] | PollData | null;
}

const PANEL = "rounded-2xl border border-border bg-surface";
const FIELD = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#007FA4]/40";
const ICON_BTN = "rounded-lg p-2 hover:bg-[#007FA4]/10 hover:text-[#007FA4] cursor-pointer";

const initials = (name: string) => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function Avatar({ name, size = "h-10 w-10 text-sm" }: { name: string; size?: string }) {
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-full bg-[#007FA4] font-semibold text-white ring-2 ring-[#FDA62B] ring-offset-2 ring-offset-surface`}>
      {initials(name)}
    </span>
  );
}

export default function CommunityPage() {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "popular">("recent");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("Student");
  const [copied, setCopied] = useState("");
  const [userReactions, setUserReactions] = useState<Record<string, 1 | -1>>({});
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [reportedPostIds, setReportedPostIds] = useState<string[]>([]);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [includePoll, setIncludePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("fs_espace_saved_posts") ?? "[]");
      if (Array.isArray(saved)) setSavedPostIds(saved);
    } catch {
      // Ignore storage errors
    }
    const supabase = createClient();
    supabase.from("post_categories").select("id, name").eq("is_active", true).order("name")
      .then(({ data }) => data && setCategories(data));
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
      if (data?.full_name) setUserName(data.full_name);
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const loadPosts = useCallback(async () => {
    const supabase = createClient();
    let q = supabase
      .from("posts")
      .select("id, title, content, link_url, upvotes_count, downvotes_count, comments_count, created_at, post_categories(name, slug), profiles!posts_author_id_fkey(full_name), polls(id, question, description, allow_multiple, allow_vote_change, is_anonymous, is_closed, expires_at, poll_options(id, label, position, votes_count)), post_attachments(id, file_path, file_name, file_type)")
      .eq("moderation_status", "published")
      .limit(30);
    if (selectedCategory) q = q.eq("category_id", selectedCategory);
    if (query) q = q.textSearch("search_vector", query, { type: "websearch" });
    const { data, error: fetchError } = await q.order(sortBy === "popular" ? "upvotes_count" : "created_at", { ascending: false });
    if (fetchError) setError(fetchError.message);
    else {
      setError(null);
      const rawPosts = (data as unknown as (PostItem & { post_attachments?: { file_path: string }[] })[]) ?? [];
      const withUrls = await Promise.all(
        rawPosts.map(async (p) => {
          if (!p.post_attachments?.length) return p;
          const urls = await Promise.all(
            p.post_attachments.map(async (att) => {
              const { data: signed } = await supabase.storage
                .from("post-attachments")
                .createSignedUrl(att.file_path, 3600);
              return signed?.signedUrl ?? "";
            })
          );
          return { ...p, imageUrls: urls.filter(Boolean) };
        })
      );
      setPosts(withUrls);
    }
    setLoading(false);
  }, [selectedCategory, sortBy, query]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const options = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (includePoll && (!pollQuestion.trim() || options.length < 2)) {
      setError("A poll needs a question and at least 2 options.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          categoryId: categoryId || null,
          poll: includePoll ? { question: pollQuestion.trim(), options, allowMultiple } : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? data.error ?? "Failed to publish post");
      setTitle("");
      setContent("");
      setCategoryId("");
      setIncludePoll(false);
      setPollQuestion("");
      setPollOptions(["", ""]);
      setAllowMultiple(false);
      setShowComposer(false);
      loadPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish post");
    } finally {
      setSubmitting(false);
    }
  };

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 2500);
  };

  const handleReact = async (postId: string, value: 1 | -1) => {
    const prevReaction = userReactions[postId];
    const upDelta = value === 1 ? (prevReaction === 1 ? -1 : 1) : prevReaction === 1 ? -1 : 0;
    const downDelta = value === -1 ? (prevReaction === -1 ? -1 : 1) : prevReaction === -1 ? -1 : 0;

    setUserReactions((prev) => {
      const next = { ...prev };
      if (prevReaction === value) delete next[postId];
      else next[postId] = value;
      return next;
    });

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              upvotes_count: Math.max(0, p.upvotes_count + upDelta),
              downvotes_count: Math.max(0, p.downvotes_count + downDelta),
            }
          : p
      )
    );

    try {
      const res = await fetch("/api/community/react", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: "post", targetId: postId, value }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.upvotes === "number" && typeof data.downvotes === "number") {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId
                ? { ...p, upvotes_count: data.upvotes, downvotes_count: data.downvotes }
                : p
            )
          );
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error ?? "Couldn't update reaction.");
      }
    } catch {
      showToast("Couldn't update reaction.");
    }
  };

  const toggleSave = (postId: string) => {
    setSavedPostIds((prev) => {
      const exists = prev.includes(postId);
      const next = exists ? prev.filter((id) => id !== postId) : [...prev, postId];
      try {
        localStorage.setItem("fs_espace_saved_posts", JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast(exists ? "Removed from saved posts" : "Post saved");
      return next;
    });
  };

  const handleReport = async (postId: string) => {
    if (reportedPostIds.includes(postId)) {
      showToast("You already reported this post.");
      return;
    }
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      showToast("Please sign in to report posts.");
      return;
    }
    const { error: reportError } = await supabase.from("moderation_reports").insert({
      reporter_id: user.id,
      target_type: "post",
      target_id: postId,
      category: "other",
      details: "Reported from community feed",
      status: "pending",
    });
    if (reportError) {
      if (reportError.code === "23505") {
        setReportedPostIds((prev) => [...prev, postId]);
        showToast("You already reported this post.");
        return;
      }
      showToast(reportError.message || "Could not submit report.");
      return;
    }
    setReportedPostIds((prev) => [...prev, postId]);
    showToast("Post reported to moderators.");
  };

  const share = async (id: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/community/${id}`);
      setCopied(id);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Couldn't copy the link.");
    }
  };

  const openComposer = (withPoll = false) => {
    setIncludePoll(withPoll);
    setShowComposer(true);
  };

  const unanswered = posts.filter((p) => p.comments_count === 0).slice(0, 4);
  const active = [...posts].sort((a, b) => b.comments_count - a.comments_count).filter((p) => p.comments_count > 0).slice(0, 4);
  const subjects = [{ id: "", name: "All subjects" }, ...categories];

  const sideList = (heading: string, items: PostItem[], empty: string) => (
    <section className={`${PANEL} p-5`}>
      <h2 className="mb-3 font-semibold">{heading}</h2>
      {items.length === 0 && <p className="text-sm text-foreground-secondary">{empty}</p>}
      <ul className="space-y-3">
        {items.map((p) => (
          <li key={p.id} className="border-l-2 border-[#FDA62B] pl-3">
            <Link href={`/community/${p.id}`} className="line-clamp-2 text-sm font-medium hover:text-[#007FA4]">{p.title}</Link>
            <span className="text-xs text-foreground-secondary">{p.post_categories?.name ?? "General"}, {p.comments_count} replies</span>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_280px]">
      {/* Left rail */}
      <aside className="hidden space-y-4 self-start lg:sticky lg:top-4 lg:block">
        <section className={`${PANEL} overflow-hidden`}>
          <div className="h-20 bg-[#007FA4] bg-[radial-gradient(#ffffff55_1px,transparent_1px)] bg-[size:12px_12px]" />
          <div className="-mt-7 px-5 pb-5">
            <Avatar name={userName} size="h-14 w-14 text-lg" />
            <p className="mt-3 font-semibold">{userName}</p>
            <p className="text-xs text-foreground-secondary">FS Meknès</p>
          </div>
        </section>
        <nav className={`${PANEL} max-h-[50vh] overflow-y-auto p-2`} aria-label="Subjects">
          {subjects.map((c) => (
            <button key={c.id} onClick={() => setSelectedCategory(c.id)} aria-pressed={selectedCategory === c.id}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm cursor-pointer ${selectedCategory === c.id ? "bg-[#007FA4] font-semibold text-white" : "hover:bg-[#007FA4]/10"}`}>
              {c.id ? <BookOpen className="h-4 w-4 shrink-0" /> : <Layers className="h-4 w-4 shrink-0" />}
              {c.name}
            </button>
          ))}
        </nav>
      </aside>

      {/* Feed */}
      <main className="min-w-0 space-y-4">
        <header>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Academic community</h1>
          <p className="mt-1 text-sm text-foreground-secondary">Ask questions, share notes and study together at FS Meknès.</p>
        </header>

        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-foreground-secondary" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search discussions, chapters, exercises" aria-label="Search" className={`${FIELD} !bg-surface pl-10`} />
        </div>

        <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} aria-label="Subject" className={`${FIELD} lg:hidden`}>
          {subjects.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{error}</p>}

        <section className={`${PANEL} p-4`}>
          {!showComposer ? (
            <>
              <div className="flex items-center gap-3">
                <Avatar name={userName} />
                <Link href="/community/new" className={`${FIELD} flex items-center text-left text-foreground-secondary cursor-pointer`}>What are you studying today?</Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3 text-sm font-medium">
                <Link href="/community/new" className={`${ICON_BTN} flex items-center gap-2`}><PenLine className="h-4 w-4 text-[#007FA4]" />Ask a question</Link>
                <Link href="/community/new" className={`${ICON_BTN} flex items-center gap-2`}><BarChart3 className="h-4 w-4 text-[#FDA62B]" />Start a poll</Link>
              </div>
            </>
          ) : (
            <form onSubmit={handleCreatePost} className="space-y-3">
              <input required autoFocus placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className={FIELD} />
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Post subject" className={FIELD}>
                <option value="">Subject (optional)</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <textarea required rows={4} placeholder="Share your question, exercise or study notes" value={content} onChange={(e) => setContent(e.target.value)} className={FIELD} />
              <button type="button" onClick={() => setIncludePoll(!includePoll)} className="flex items-center gap-1.5 text-sm font-medium text-[#007FA4] cursor-pointer">
                <BarChart3 className="h-4 w-4" />{includePoll ? "Remove poll" : "Add a poll"}
              </button>
              {includePoll && (
                <div className="space-y-2 rounded-xl border border-dashed border-[#007FA4]/50 p-3">
                  <input placeholder="Poll question" value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} className={FIELD} />
                  {pollOptions.map((opt, i) => (
                    <div key={i} className="flex gap-2">
                      <input placeholder={`Option ${i + 1}`} value={opt} onChange={(e) => setPollOptions(pollOptions.map((o, j) => (j === i ? e.target.value : o)))} className={FIELD} />
                      {pollOptions.length > 2 && (
                        <button type="button" aria-label="Remove option" onClick={() => setPollOptions(pollOptions.filter((_, j) => j !== i))} className={ICON_BTN}><Trash2 className="h-4 w-4" /></button>
                      )}
                    </div>
                  ))}
                  <div className="flex justify-between text-sm">
                    <button type="button" disabled={pollOptions.length >= 6} onClick={() => setPollOptions([...pollOptions, ""])} className="font-medium text-[#007FA4] disabled:opacity-40 cursor-pointer">Add option</button>
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={allowMultiple} onChange={(e) => setAllowMultiple(e.target.checked)} className="accent-[#007FA4]" />Allow multiple choices</label>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowComposer(false)} className="rounded-xl px-4 py-2 text-sm cursor-pointer">Cancel</button>
                <button disabled={submitting} className="flex items-center gap-2 rounded-xl bg-[#FDA62B] px-5 py-2 text-sm font-semibold text-slate-900 hover:brightness-95 disabled:opacity-60 cursor-pointer">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}Publish
                </button>
              </div>
            </form>
          )}
        </section>

        <div className="flex gap-6 border-b border-border">
          {(["recent", "popular"] as const).map((s) => (
            <button key={s} onClick={() => setSortBy(s)} aria-pressed={sortBy === s}
              className={`-mb-px border-b-[3px] pb-2 text-sm font-semibold capitalize cursor-pointer ${sortBy === s ? "border-[#FDA62B] text-[#007FA4]" : "border-transparent text-foreground-secondary"}`}>
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          [1, 2, 3].map((i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-surface-muted" />)
        ) : posts.length === 0 ? (
          <div className={`${PANEL} space-y-2 py-12 text-center`}>
            <MessageSquare className="mx-auto h-10 w-10 text-[#007FA4]" />
            <p className="font-semibold">No discussions here yet</p>
            <p className="text-sm text-foreground-secondary">Ask the first question or change your filters.</p>
          </div>
        ) : (
          posts.map((post) => {
            const poll = Array.isArray(post.polls) ? post.polls[0] : post.polls;
            const author = post.profiles?.full_name ?? "Student";
            return (
              <article key={post.id} className={`${PANEL} space-y-3 p-3.5 sm:p-5 transition-colors hover:border-[#007FA4]/50`}>
                <div className="flex items-center gap-3">
                  <Avatar name={author} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{author}</p>
                    <time className="text-xs text-foreground-secondary">{new Date(post.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</time>
                  </div>
                  {post.post_categories?.name && <span className="rounded-full bg-[#007FA4]/10 px-3 py-1 text-xs font-semibold text-[#007FA4]">{post.post_categories.name}</span>}
                </div>
                <Link href={`/community/${post.id}`} className="block">
                  <h2 className="text-lg font-semibold leading-snug hover:text-[#007FA4]">{post.title}</h2>
                  <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-foreground-secondary">{post.content}</p>
                </Link>
                {(post as PostItem & { imageUrls?: string[] }).imageUrls?.length ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {(post as PostItem & { imageUrls?: string[] }).imageUrls!.map((url, idx) => (
                      <img key={idx} src={url} alt={`Attachment ${idx + 1}`} className="rounded-xl border border-border max-h-64 w-full object-cover" />
                    ))}
                  </div>
                ) : null}
                {post.link_url && /^https?:\/\//.test(post.link_url) && (
                  <a href={post.link_url} target="_blank" rel="noopener noreferrer" className="block truncate rounded-xl bg-background px-3 py-2 text-sm text-[#007FA4] underline">{post.link_url}</a>
                )}
                {poll && <PollCard poll={poll} onVoted={loadPosts} />}
                <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm text-foreground-secondary">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <span className="flex items-center gap-1 rounded-full bg-background px-2 py-1 border border-border/60">
                      <button
                        type="button"
                        onClick={() => handleReact(post.id, 1)}
                        aria-label="Like post"
                        className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-colors cursor-pointer ${
                          userReactions[post.id] === 1
                            ? "text-[#007FA4] font-semibold bg-[#007FA4]/10"
                            : "hover:text-[#007FA4]"
                        }`}
                      >
                        <ArrowBigUp className="h-4 w-4" />
                        {post.upvotes_count}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReact(post.id, -1)}
                        aria-label="Dislike post"
                        className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-colors cursor-pointer ${
                          userReactions[post.id] === -1
                            ? "text-danger font-semibold bg-danger/10"
                            : "hover:text-danger"
                        }`}
                      >
                        <ArrowBigDown className="h-4 w-4" />
                        {post.downvotes_count}
                      </button>
                    </span>
                    <Link href={`/community/${post.id}`} className="flex items-center gap-1.5 hover:text-[#007FA4]">
                      <MessageSquare className="h-4 w-4" />{post.comments_count}<span className="hidden sm:inline">replies</span>
                    </Link>
                  </div>
                  <div className="flex">
                    <button type="button" onClick={() => share(post.id)} aria-label="Copy post link" className={ICON_BTN}>{copied === post.id ? <Check className="h-4 w-4 text-[#007FA4]" /> : <Share2 className="h-4 w-4" />}</button>
                    <button
                      type="button"
                      onClick={() => toggleSave(post.id)}
                      aria-label="Bookmark post"
                      className={`${ICON_BTN} ${savedPostIds.includes(post.id) ? "text-[#007FA4]" : ""}`}
                    >
                      <Bookmark className={`h-4 w-4 ${savedPostIds.includes(post.id) ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReport(post.id)}
                      aria-label="Report post"
                      className={`${ICON_BTN} ${reportedPostIds.includes(post.id) ? "text-danger" : ""}`}
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </footer>
              </article>
            );
          })
        )}
      </main>

      {/* Right rail */}
      <aside className="hidden space-y-4 self-start xl:sticky xl:top-4 xl:block">
        {sideList("Active discussions", active, "No replies yet.")}
        {sideList("Waiting for an answer", unanswered, "Every question here has a reply.")}
        <section className="rounded-2xl bg-[#FDA62B] p-5 text-slate-900">
          <h2 className="flex items-center gap-2 font-semibold"><HelpCircle className="h-4 w-4" />Get better answers</h2>
          <p className="mt-2 text-sm">Name the module and chapter, show what you tried, and say where you got stuck.</p>
        </section>
      </aside>
      {actionToast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-medium shadow-lg">
          {actionToast}
        </div>
      )}
    </div>
  );
}