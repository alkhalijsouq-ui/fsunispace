import { redirect } from "next/navigation";
import { ShieldCheck, Users, FileText, MessageSquare, AlertTriangle, Ticket } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminDashboardPage() {
  const { user } = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/community");
  }

  const supabase = await createClient();
  const [
    { count: studentsCount },
    { count: postsCount },
    { count: resourcesCount },
    { count: clubsCount },
    { count: pendingReportsCount },
    { count: openTicketsCount },
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("posts").select("*", { count: "exact", head: true }),
    supabase.from("resources").select("*", { count: "exact", head: true }),
    supabase.from("clubs").select("*", { count: "exact", head: true }),
    supabase
      .from("moderation_reports")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("support_tickets")
      .select("*", { count: "exact", head: true })
      .eq("status", "open"),
  ]);

  const stats = [
    { label: "Registered Users", value: studentsCount ?? 0, icon: Users },
    { label: "Community Posts", value: postsCount ?? 0, icon: MessageSquare },
    { label: "Academic Resources", value: resourcesCount ?? 0, icon: FileText },
    { label: "Active Clubs", value: clubsCount ?? 0, icon: Users },
    { label: "Pending Reports", value: pendingReportsCount ?? 0, icon: AlertTriangle },
    { label: "Open Tickets", value: openTicketsCount ?? 0, icon: Ticket },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-secondary" />
          Admin Dashboard
        </h1>
        <p className="text-sm text-foreground-secondary mt-1">
          Platform overview, moderation queue, academic structure, and support
          management.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-foreground-secondary">
                  {s.label}
                </CardTitle>
                <Icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{s.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
