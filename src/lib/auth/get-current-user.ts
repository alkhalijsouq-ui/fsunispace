import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role: "student" | "admin";
  is_owner: boolean;
  is_suspended: boolean;
}

export async function getCurrentUser(): Promise<{
  user: CurrentUser | null;
  unreadNotifications: number;
}> {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    return { user: null, unreadNotifications: 0 };
  }

  const [{ data: profile }, { count: unreadCount }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url, role, is_owner, is_suspended")
      .eq("id", authUser.id)
      .single(),
    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", authUser.id)
      .eq("is_read", false),
  ]);

  if (!profile) {
    return {
      user: {
        id: authUser.id,
        full_name: authUser.user_metadata?.full_name ?? authUser.email ?? "Student",
        email: authUser.email ?? "",
        avatar_url: null,
        role: "student",
        is_owner: false,
        is_suspended: false,
      },
      unreadNotifications: unreadCount ?? 0,
    };
  }

  return {
    user: profile as CurrentUser,
    unreadNotifications: unreadCount ?? 0,
  };
}
