import type { SupabaseClient } from "@supabase/supabase-js";

export type SecuritySeverity = "info" | "warning" | "high" | "critical";

export async function logSecurityEvent(
  supabase: SupabaseClient,
  params: {
    eventType: string;
    severity?: SecuritySeverity;
    actorId?: string | null;
    ipAddress?: string | null;
    targetType?: string | null;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
  }
) {
  try {
    await supabase.from("security_events").insert({
      event_type: params.eventType,
      severity: params.severity ?? "info",
      actor_id: params.actorId ?? null,
      ip_address: params.ipAddress ?? null,
      target_type: params.targetType ?? null,
      target_id: params.targetId ?? null,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Non-blocking audit logging
  }
}
