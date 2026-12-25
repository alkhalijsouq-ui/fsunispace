import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { AppShell } from "@/components/layout/app-shell";

async function AppShellWithUser({ children }: { children: React.ReactNode }) {
  const { user, unreadNotifications } = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      {user.is_suspended && (
        <div className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger flex items-center justify-between gap-4">
          <span>
            <strong>Account Suspended:</strong> Your account is currently in read-only
            mode. You can access academic resources, but cannot post, comment, react,
            or join clubs.
          </span>
          <a
            href="/support"
            className="shrink-0 font-medium underline hover:no-underline"
          >
            Submit Appeal
          </a>
        </div>
      )}
      <Suspense fallback={<div className="h-40 rounded-xl bg-surface-muted animate-pulse" />}>
        {children}
      </Suspense>
    </AppShell>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      }
    >
      <AppShellWithUser>{children}</AppShellWithUser>
    </Suspense>
  );
}
