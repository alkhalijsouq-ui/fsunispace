import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createNotification } from "@/lib/notifications/create-notification";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { RATE_LIMITS } from "@/lib/security/config";
import { createAdminClient } from "@/lib/supabase/admin";

const ReactSchema = z.object({
  targetType: z.enum(["post", "comment"]),
  targetId: z.string().uuid(),
  value: z.union([z.literal(1), z.literal(-1)]),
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
      key: `react:${user.id}:${getClientIp(request)}`,
      ...RATE_LIMITS.REACT_VOTE,
    });
    if (rateLimited) return rateLimited;

    const body = await request.json();
    const parsed = ReactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reaction payload" }, { status: 400 });
    }

    const { targetType, targetId, value } = parsed.data;
    const db = supabase;

    const { data: existing, error: existingErr } = await db
      .from("reactions")
      .select("id, value")
      .eq("user_id", user.id)
      .eq("target_type", targetType)
      .eq("target_id", targetId)
      .maybeSingle();

    if (existingErr) {
      return NextResponse.json({ error: existingErr.message }, { status: 500 });
    }

    if (existing) {
      if (existing.value === value) {
        const { error: delErr } = await db.from("reactions").delete().eq("id", existing.id);
        if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });
      } else {
        const { error: updErr } = await db.from("reactions").update({ value }).eq("id", existing.id);
        if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
      }
    } else {
      const { error: insErr } = await db.from("reactions").insert({
        user_id: user.id,
        target_type: targetType,
        target_id: targetId,
        value,
      });
      if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    if (targetType === "post") {
      const [{ count: up }, { count: down }] = await Promise.all([
        db
          .from("reactions")
          .select("*", { count: "exact", head: true })
          .eq("target_type", "post")
          .eq("target_id", targetId)
          .eq("value", 1),
        db
          .from("reactions")
          .select("*", { count: "exact", head: true })
          .eq("target_type", "post")
          .eq("target_id", targetId)
          .eq("value", -1),
      ]);

      const { error: postUpdErr } = await db
        .from("posts")
        .update({ upvotes_count: up ?? 0, downvotes_count: down ?? 0 })
        .eq("id", targetId);

      if (postUpdErr) {
        return NextResponse.json({ error: postUpdErr.message }, { status: 500 });
      }

      const addedLike = value === 1 && (!existing || existing.value !== 1);
      if (addedLike) {
        const { data: postRow } = await db
          .from("posts")
          .select("author_id, title")
          .eq("id", targetId)
          .maybeSingle();
        if (postRow && postRow.author_id !== user.id) {
          await createNotification(db, {
            userId: postRow.author_id,
            type: "like",
            title: "New like on your post",
            message: `Someone liked "${postRow.title}"`,
            link: `/community/${targetId}`,
          });
        }
      }

      return NextResponse.json({ upvotes: up ?? 0, downvotes: down ?? 0 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
