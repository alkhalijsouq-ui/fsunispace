"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowBigUp,
  ArrowBigDown,
  MessageSquare,
  Send,
  Loader2,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PollCard, type PollData } from "@/components/community/poll-card";

interface CommentItem {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
  profiles?: { full_name: string } | null;
}

interface PostAttachment {
  id: string;
  file_path: string;
  file_name: string;
  file_type: string;
}

interface PostDetail {
  id: string;
  author_id: string;
  title: string;
  content: string;
  upvotes_count: number;
  downvotes_count: number;
  comments_count: number;
  created_at: string;
  post_categories?: { name: string } | null;
  profiles?: { full_name: string } | null;
  polls?: PollData[] | PollData | null;
  post_attachments?: PostAttachment[];
}

export default function PostDetailPage() {
  const params = useParams<{ postId: string }>();
  const router = useRouter();
  const postId = params.postId;

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [post, setPost] = useState<PostDetail | null>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setCurrentUserId(user?.id ?? null);

    const [{ data: postData }, { data: commentsData }] = await Promise.all([
      supabase
        .from("posts")
        .select(
          "id, author_id, title, content, upvotes_count, downvotes_count, comments_count, created_at, post_categories(name), profiles!posts_author_id_fkey(full_name), polls(id, question, description, allow_multiple, allow_vote_change, is_anonymous, is_closed, expires_at, poll_options(id, label, position, votes_count)), post_attachments(id, file_path, file_name, file_type)"
        )
        .eq("id", postId)
        .single(),
      supabase
        .from("comments")
        .select("id, author_id, content, created_at, profiles!comments_author_id_fkey(full_name)")
        .eq("post_id", postId)
        .eq("moderation_status", "published")
        .order("created_at", { ascending: true }),
    ]);

    const detail = (postData as unknown as PostDetail) ?? null;
    setPost(detail);
    setComments((commentsData as unknown as CommentItem[]) ?? []);

    if (detail?.post_attachments && detail.post_attachments.length > 0) {
      const urls = await Promise.all(
        detail.post_attachments.map(async (att) => {
          const { data } = await supabase.storage
            .from("post-attachments")
            .createSignedUrl(att.file_path, 3600);
          return data?.signedUrl ?? "";
        })
      );
      setImageUrls(urls.filter(Boolean));
    } else {
      setImageUrls([]);
    }
    setLoading(false);
  }, [postId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("You must be signed in to comment.");
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase.from("comments").insert({
      post_id: postId,
      author_id: user.id,
      content: commentText.trim(),
      moderation_status: "published",
    });

    setSubmitting(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    setCommentText("");
    loadData();
  };

  const handleReact = async (value: 1 | -1) => {
    const res = await fetch("/api/community/react", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "post", targetId: postId, value }),
    });
    if (res.ok) {
      const data = await res.json();
      setPost((prev) =>
        prev
          ? { ...prev, upvotes_count: data.upvotes, downvotes_count: data.downvotes }
          : prev
      );
    }
  };

  const handleDeletePost = async () => {
    const supabase = createClient();
    const { error: delError } = await supabase.from("posts").delete().eq("id", postId);
    if (!delError) {
      router.push("/community");
      router.refresh();
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const supabase = createClient();
    const { error: delError } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);
    if (!delError) {
      loadData();
    }
  };

  if (loading) {
    return <div className="h-48 rounded-xl bg-surface-muted animate-pulse" />;
  }

  if (!post) {
    return (
      <div className="space-y-4">
        <Link
          href="/community"
          className="inline-flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Community
        </Link>
        <Card>
          <CardContent className="py-12 text-center text-sm text-foreground-secondary">
            Post not found.
          </CardContent>
        </Card>
      </div>
    );
  }

  const poll = Array.isArray(post.polls) ? post.polls[0] : post.polls;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href="/community"
        className="inline-flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Community
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2 text-xs text-foreground-secondary mb-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">
                {post.profiles?.full_name ?? "Student"}
              </span>
              <span>•</span>
              <span>{new Date(post.created_at).toLocaleString()}</span>
            </div>
            {post.post_categories?.name && (
              <Badge variant="default">{post.post_categories.name}</Badge>
            )}
          </div>
          <CardTitle className="text-xl">{post.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-foreground whitespace-pre-wrap">{post.content}</p>
          {imageUrls.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {imageUrls.map((url, idx) => (
                <img
                  key={idx}
                  src={url}
                  alt={`Attachment ${idx + 1}`}
                  className="rounded-xl border border-border max-h-80 w-full object-cover"
                />
              ))}
            </div>
          )}
          {poll && <PollCard poll={poll} onVoted={loadData} />}
          <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-foreground-secondary">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleReact(1)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-surface-muted hover:text-primary cursor-pointer"
              >
                <ArrowBigUp className="h-4 w-4" />
                {post.upvotes_count}
              </button>
              <button
                type="button"
                onClick={() => handleReact(-1)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-surface-muted hover:text-danger cursor-pointer"
              >
                <ArrowBigDown className="h-4 w-4" />
                {post.downvotes_count}
              </button>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5" />
                {comments.length} comment(s)
              </span>
            </div>
            {currentUserId === post.author_id && (
              <button
                type="button"
                onClick={handleDeletePost}
                className="inline-flex items-center gap-1 text-danger hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Post
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Comment */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleAddComment} className="space-y-3">
            {error && (
              <div className="p-2.5 rounded-lg bg-danger/10 text-danger text-xs">
                {error}
              </div>
            )}
            <textarea
              required
              rows={3}
              placeholder="Write an academic reply or answer..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={submitting} className="gap-1.5">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Post Comment
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Comments List */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground-secondary uppercase tracking-wider">
          Comments ({comments.length})
        </h2>
        {comments.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-foreground-secondary">
              No comments yet. Be the first to reply!
            </CardContent>
          </Card>
        ) : (
          comments.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-foreground-secondary">
                  <span className="font-semibold text-foreground">
                    {c.profiles?.full_name ?? "Student"}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{new Date(c.created_at).toLocaleString()}</span>
                    {currentUserId === c.author_id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        className="text-danger hover:underline cursor-pointer"
                        title="Delete comment"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm whitespace-pre-wrap">{c.content}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
