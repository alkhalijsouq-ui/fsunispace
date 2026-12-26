import type { SupabaseClient } from "@supabase/supabase-js";

export async function createNotification(
  supabase: SupabaseClient,
  params: {
    userId: string;
    type: "like" | "reply" | "announcement" | "system";
    title: string;
    message: string;
    link?: string | null;
  }
) {
  try {
    await supabase.from("notifications").insert({
      user_id: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link ?? null,
    });
  } catch {
    // Non-blocking: never fail primary action if notification insert fails
  }
}
