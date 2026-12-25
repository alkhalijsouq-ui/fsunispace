import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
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

    const body = await request.json();
    const parsed = ReactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reaction payload" }, { status: 400 });
    }

    const { targetType, targetId, value } = parsed.data;
    const admin = createAdminClient();

    const { data: existing } = await admin
      .from("reactions")
      .select("id, value")
      .eq("user_id", user.id)
      .eq("target_type", targetType)
      .eq("target_id", targetId)
      .maybeSingle();

    if (existing) {
      if (existing.value === value) {
        await admin.from("reactions").delete().eq("id", existing.id);
      } else {
        await admin.from("reactions").update({ value }).eq("id", existing.id);
      }
    } else {
      await admin.from("reactions").insert({
        user_id: user.id,
        target_type: targetType,
        target_id: targetId,
        value,
      });
    }

    if (targetType === "post") {
      const [{ count: up }, { count: down }] = await Promise.all([
        admin
          .from("reactions")
          .select("*", { count: "exact", head: true })
          .eq("target_type", "post")
          .eq("target_id", targetId)
          .eq("value", 1),
        admin
          .from("reactions")
          .select("*", { count: "exact", head: true })
          .eq("target_type", "post")
          .eq("target_id", targetId)
          .eq("value", -1),
      ]);

      await admin
        .from("posts")
        .update({ upvotes_count: up ?? 0, downvotes_count: down ?? 0 })
        .eq("id", targetId);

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
