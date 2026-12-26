import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { RATE_LIMITS } from "@/lib/security/config";
import { logSecurityEvent } from "@/lib/security/audit";

const UpdateRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["student", "admin"]),
});

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: actor } = await supabase
      .from("profiles")
      .select("role, is_owner")
      .eq("id", user.id)
      .single();

    if (!actor || !actor.is_owner) {
      await logSecurityEvent(supabase, {
        eventType: "unauthorized_role_change_attempt",
        severity: "high",
        actorId: user.id,
        ipAddress: getClientIp(request),
      });
      return NextResponse.json({ error: "Forbidden: Platform owner only" }, { status: 403 });
    }

    const rateLimited = await enforceRateLimit(supabase, {
      key: `admin_users:${user.id}`,
      ...RATE_LIMITS.ADMIN_ACTION,
    });
    if (rateLimited) return rateLimited;

    const body = await request.json();
    const parsed = UpdateRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const { userId, role } = parsed.data;
    const admin = createAdminClient();

    const { error } = await admin
      .from("profiles")
      .update({ role, updated_at: new Date().toISOString() })
      .eq("id", userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin.from("audit_logs").insert({
      actor_id: user.id,
      action: "update_user_role",
      target_type: "profile",
      target_id: userId,
      metadata: { role },
    });

    await logSecurityEvent(admin, {
      eventType: "admin_user_deleted",
      severity: "high",
      actorId: user.id,
      ipAddress: getClientIp(request),
      targetType: "profile",
      targetId: userId,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: actor } = await supabase
      .from("profiles")
      .select("role, is_owner")
      .eq("id", user.id)
      .single();

    if (!actor || !actor.is_owner) {
      await logSecurityEvent(supabase, {
        eventType: "unauthorized_role_change_attempt",
        severity: "high",
        actorId: user.id,
        ipAddress: getClientIp(request),
      });
      return NextResponse.json({ error: "Forbidden: Platform owner only" }, { status: 403 });
    }

    const rateLimited = await enforceRateLimit(supabase, {
      key: `admin_users:${user.id}`,
      ...RATE_LIMITS.ADMIN_ACTION,
    });
    if (rateLimited) return rateLimited;

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    if (!userId || userId === user.id) {
      return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin.from("audit_logs").insert({
      actor_id: user.id,
      action: "delete_user",
      target_type: "profile",
      target_id: userId,
    });

    await logSecurityEvent(admin, {
      eventType: "admin_user_deleted",
      severity: "high",
      actorId: user.id,
      ipAddress: getClientIp(request),
      targetType: "profile",
      targetId: userId,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
