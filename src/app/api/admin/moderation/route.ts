import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ReviewSchema = z.object({
  evaluationId: z.string().uuid(),
  decision: z.enum(["approved", "rejected", "violation_confirmed", "dismissed"]),
  severity: z.enum(["minor", "moderate", "serious", "critical"]).optional(),
  reason: z.string().max(500).optional(),
});

const SEVERITY_DEDUCTION: Record<string, number> = {
  minor: 5,
  moderate: 15,
  serious: 30,
  critical: 40,
};

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: adminProfile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (adminProfile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = ReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
    }

    const { evaluationId, decision, severity, reason } = parsed.data;
    const admin = createAdminClient();

    const { data: evaluation } = await admin
      .from("moderation_evaluations")
      .select("id, author_id, target_id")
      .eq("id", evaluationId)
      .single();

    if (!evaluation) {
      return NextResponse.json({ error: "Evaluation not found" }, { status: 404 });
    }

    await admin
      .from("moderation_evaluations")
      .update({
        reviewed_by: user.id,
        review_decision: decision,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", evaluationId);

    // Only confirmed violations affect Account Health & Strikes
    if (decision === "violation_confirmed" && severity) {
      const deduction = SEVERITY_DEDUCTION[severity] ?? 5;

      await admin.from("account_strikes").insert({
        user_id: evaluation.author_id,
        severity,
        health_deduction: deduction,
        reason: reason || "Confirmed community policy violation",
        issued_by: user.id,
      });

      const { data: health } = await admin
        .from("account_health")
        .select("health_score, strikes_count")
        .eq("user_id", evaluation.author_id)
        .single();

      const nextScore = Math.max(0, (health?.health_score ?? 100) - deduction);
      const nextStrikes = (health?.strikes_count ?? 0) + 1;
      const shouldSuspend = nextStrikes >= 3 || severity === "critical" || nextScore === 0;

      const nextStatus = shouldSuspend
        ? "suspended"
        : nextScore >= 90
          ? "healthy"
          : nextScore >= 70
            ? "warning"
            : nextScore >= 40
              ? "at_risk"
              : "critical";

      await admin
        .from("account_health")
        .update({
          health_score: nextScore,
          strikes_count: nextStrikes,
          status: nextStatus,
          last_violation_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", evaluation.author_id);

      if (shouldSuspend) {
        await admin
          .from("profiles")
          .update({ is_suspended: true })
          .eq("id", evaluation.author_id);
      }
    }

    await admin.from("audit_logs").insert({
      actor_id: user.id,
      action: `moderation_${decision}`,
      target_type: "moderation_evaluation",
      target_id: evaluationId,
      metadata: { severity, reason },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
