import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateAcademicContent } from "@/lib/moderation/academic-moderator";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { RATE_LIMITS } from "@/lib/security/config";

const CreatePostSchema = z.object({
  title: z.string().min(3).max(200),
  content: z.string().min(5).max(10000),
  categoryId: z.string().uuid().optional().nullable(),
  attachments: z
    .array(
      z.object({
        filePath: z.string().min(1),
        fileName: z.string().min(1),
        fileType: z.string().min(1),
        fileSize: z.number().int().positive(),
      })
    )
    .max(2)
    .optional(),
  poll: z
    .object({
      question: z.string().min(3).max(250),
      description: z.string().max(500).optional(),
      options: z.array(z.string().min(1).max(120)).min(2).max(6),
      allowMultiple: z.boolean().default(false),
      allowVoteChange: z.boolean().default(true),
      isAnonymous: z.boolean().default(false),
      expiresAt: z.string().datetime().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rateLimited = await enforceRateLimit(supabase, {
      key: `post:${user.id}:${getClientIp(request)}`,
      ...RATE_LIMITS.POST_CREATE,
    });
    if (rateLimited) return rateLimited;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, is_suspended")
      .eq("id", user.id)
      .single();

    if (!profile || profile.is_suspended) {
      return NextResponse.json(
        { error: "Suspended accounts cannot publish posts or polls." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = CreatePostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid post or poll data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, content, categoryId, attachments, poll } = parsed.data;

    if (attachments && attachments.length > 0) {
      const totalSize = attachments.reduce((sum, a) => sum + a.fileSize, 0);
      if (totalSize > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Total attachment size must not exceed 10 MB." },
          { status: 400 }
        );
      }
    }

    // Server-side intelligent academic moderation (cannot be bypassed)
    const evaluation = evaluateAcademicContent({
      title,
      content,
      pollQuestion: poll?.question,
      pollOptions: poll?.options,
    });

    const adminClient = createAdminClient();

    if (evaluation.decision !== "approved") {
      await adminClient.from("moderation_evaluations").insert({
        target_type: poll ? "poll" : "post",
        author_id: user.id,
        content_snapshot: `${title}\n\n${content}${
          poll ? `\n[Poll] ${poll.question}: ${poll.options.join(" | ")}` : ""
        }`,
        classification: evaluation.classification,
        confidence: evaluation.confidence,
        decision: evaluation.decision,
        explanation: evaluation.explanation,
        signals: evaluation.signals,
        language_detected: evaluation.languageDetected,
      });

      return NextResponse.json(
        {
          published: false,
          decision: evaluation.decision,
          classification: evaluation.classification,
          message: evaluation.studentMessage,
          suggestedClub: evaluation.suggestedClub,
        },
        { status: 422 }
      );
    }

    // Insert approved post
    const { data: post, error: postError } = await supabase
      .from("posts")
      .insert({
        author_id: user.id,
        title: title.trim(),
        content: content.trim(),
        category_id: categoryId || null,
        moderation_status: "published",
      })
      .select("id")
      .single();

    if (postError || !post) {
      return NextResponse.json(
        { error: postError?.message ?? "Failed to create post" },
        { status: 500 }
      );
    }

    // Insert attachments if any
    if (attachments && attachments.length > 0) {
      await adminClient.from("post_attachments").insert(
        attachments.map((a) => ({
          post_id: post.id,
          file_path: a.filePath,
          file_name: a.fileName,
          file_type: a.fileType,
          file_size: a.fileSize,
        }))
      );
    }

    // Record approved evaluation
    await adminClient.from("moderation_evaluations").insert({
      target_type: poll ? "poll" : "post",
      target_id: post.id,
      author_id: user.id,
      content_snapshot: `${title}\n\n${content}`,
      classification: evaluation.classification,
      confidence: evaluation.confidence,
      decision: evaluation.decision,
      explanation: evaluation.explanation,
      signals: evaluation.signals,
      language_detected: evaluation.languageDetected,
    });

    // Insert optional poll
    if (poll) {
      const { data: createdPoll, error: pollError } = await adminClient
        .from("polls")
        .insert({
          post_id: post.id,
          question: poll.question.trim(),
          description: poll.description?.trim() || null,
          allow_multiple: poll.allowMultiple,
          allow_vote_change: poll.allowVoteChange,
          is_anonymous: poll.isAnonymous,
          expires_at: poll.expiresAt || null,
        })
        .select("id")
        .single();

      if (pollError || !createdPoll) {
        return NextResponse.json(
          { error: pollError?.message ?? "Failed to create poll" },
          { status: 500 }
        );
      }

      const optionRows = poll.options.map((label, idx) => ({
        poll_id: createdPoll.id,
        label: label.trim(),
        position: idx,
      }));

      await adminClient.from("poll_options").insert(optionRows);
    }

    return NextResponse.json({
      published: true,
      postId: post.id,
      message: evaluation.studentMessage,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
