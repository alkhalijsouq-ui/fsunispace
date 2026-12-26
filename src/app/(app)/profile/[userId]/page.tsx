import Link from "next/link";
import { notFound } from "next/navigation";
import { Shield, GraduationCap, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PersonalizedModuleAssignment } from "@/components/profile/personalized-module-assignment";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const supabase = await createClient();

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  const isOwnProfile = authUser?.id === userId;

  const [{ data: profile }, { data: health }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, role, is_suspended, created_at")
      .eq("id", userId)
      .single(),
    supabase
      .from("account_health")
      .select("health_score, strikes_count, status")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (!profile) {
    notFound();
  }

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
      <Card>
        <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xl sm:text-2xl font-bold shrink-0">
            {profile.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0 w-full">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold truncate">{profile.full_name}</h1>
              <Badge variant={profile.role === "admin" ? "secondary" : "default"} className="capitalize">
                {profile.role}
              </Badge>
              {profile.is_suspended && <Badge variant="danger">Suspended</Badge>}
            </div>
            <p className="text-sm text-foreground-secondary mt-1 break-all">{profile.email}</p>
            <p className="text-xs text-foreground-secondary mt-1">
              Member since {new Date(profile.created_at).toLocaleDateString()}
            </p>
          </div>
          {isOwnProfile && profile.role === "admin" && (
            <Link href="/admin" className="w-full sm:w-auto">
              <Button variant="secondary" size="sm" className="gap-1.5 w-full sm:w-auto justify-center shrink-0">
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Account Health
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-foreground-secondary">Health Score</span>
              <span className="font-semibold">{health?.health_score ?? 100} / 100</span>
            </div>
            <div className="flex justify-between">
              <span className="text-foreground-secondary">Confirmed Strikes</span>
              <span className="font-semibold">{health?.strikes_count ?? 0} / 3</span>
            </div>
            <div className="flex justify-between">
              <span className="text-foreground-secondary">Status</span>
              <Badge variant="success" className="capitalize">
                {health?.status ?? "healthy"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-primary" />
              Academic Journey
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground-secondary">
            <p>
              Academic years, semesters, modules, and grades (clearly distinguishing
              official admin results from student-entered grades) appear here.
            </p>
          </CardContent>
        </Card>
      </div>
      <PersonalizedModuleAssignment isOwnProfile={isOwnProfile} />
    </div>
  );
}
