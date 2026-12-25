"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MessageSquare,
  BookOpen,
  Calendar,
  Users,
  LifeBuoy,
  Bell,
  Search,
  ShieldCheck,
  User,
  LogOut,
  Moon,
  Sun,
  ChevronDown,
  GraduationCap,
  ShieldAlert,
  CalendarCog,
  Heart,
  Ticket,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { WeeklyFeedbackPrompt } from "@/components/feedback/weekly-feedback-prompt";

const NAV_ITEMS = [
  { href: "/community", label: "Community", icon: MessageSquare },
  { href: "/library", label: "Academic Library", icon: BookOpen },
  { href: "/timetables", label: "Timetables", icon: Calendar },
  { href: "/clubs", label: "Clubs", icon: Users },
  { href: "/support", label: "Support", icon: LifeBuoy },
] as const;

interface AppShellProps {
  children: React.ReactNode;
  user?: {
    id: string;
    full_name: string;
    email: string;
    role: "student" | "admin";
    avatar_url?: string | null;
  } | null;
  unreadNotifications?: number;
}

export function AppShell({ children, user, unreadNotifications = 0 }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/community?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Breadcrumb-Style Header */}
      <header className="sticky top-0 z-30 h-14 bg-background/95 backdrop-blur-xs px-4 flex items-center justify-between gap-4 border-b border-border/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link href="/community" className="shrink-0 flex items-center">
            <img
              src="/logo.png"
              alt="FS-ESPACE Logo"
              className="h-8 w-8 rounded-lg object-contain bg-surface border border-border p-0.5"
            />
          </Link>

          <span className="text-foreground-secondary/40 text-lg font-light select-none hidden sm:inline">
            /
          </span>

          {user && (
            <Link
              href={`/profile/${user.id}`}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs font-medium hover:border-primary/40 transition-colors max-w-[240px]"
            >
              <User className="h-3.5 w-3.5 text-foreground-secondary shrink-0" />
              <span className="truncate">{user.email}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-surface-muted text-[10px] font-semibold text-foreground-secondary capitalize shrink-0">
                {user.role}
              </span>
              <ChevronDown className="h-3 w-3 text-foreground-secondary shrink-0" />
            </Link>
          )}

          <span className="text-foreground-secondary/40 text-lg font-light select-none hidden md:inline">
            /
          </span>

          <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-border text-xs font-medium text-foreground">
            <GraduationCap className="h-3.5 w-3.5 text-primary" />
            <span>FS Meknès</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href="/notifications"
            className="relative p-2 rounded-lg text-foreground-secondary hover:bg-surface hover:text-foreground transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-secondary text-[10px] font-bold text-secondary-foreground flex items-center justify-center">
                {unreadNotifications > 9 ? "9+" : unreadNotifications}
              </span>
            )}
          </Link>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-foreground-secondary hover:bg-surface hover:text-foreground transition-colors cursor-pointer"
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={handleLogout}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-foreground-secondary hover:bg-danger/10 hover:text-danger transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </header>

      {/* Body: Sidebar + Framed Main Content */}
      <div className="flex-1 flex min-w-0 pb-16 md:pb-0">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-64 md:flex-col shrink-0 px-3 py-4 space-y-5 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
          {/* Search Input with '/' shortcut */}
          <form onSubmit={handleSearch}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-secondary" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full h-9 pl-8 pr-8 rounded-xl border border-border bg-surface text-sm placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-foreground-secondary bg-surface-muted rounded border border-border">
                /
              </kbd>
            </div>
          </form>

          {/* Navigation */}
          <div className="space-y-4 flex-1">
            <div>
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
                Campus
              </p>
              <nav className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                        active
                          ? "bg-surface text-foreground shadow-xs border border-border"
                          : "text-foreground-secondary hover:bg-surface/60 hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-primary" : "text-foreground-secondary"
                        )}
                      />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {user?.role === "admin" && (
              <div>
                <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
                  Administration
                </p>
                <nav className="space-y-0.5">
                  {[
                    { href: "/admin", label: "Overview", icon: ShieldCheck },
                    { href: "/admin/users", label: "Users", icon: Users },
                    { href: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
                    { href: "/admin/academic-structure", label: "Academic Structure", icon: GraduationCap },
                    { href: "/admin/calendar", label: "Academic Calendar", icon: CalendarCog },
                    { href: "/admin/tickets", label: "Support Tickets", icon: Ticket },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                          active
                            ? "bg-surface text-foreground shadow-xs border border-border"
                            : "text-foreground-secondary hover:bg-surface/60 hover:text-foreground"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-secondary" : "text-foreground-secondary"
                          )}
                        />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            )}
          </div>

          {/* Bottom Sidebar Donation Card */}
          <div className="pt-2">
            <Link
              href="/donations"
              className="block rounded-xl border border-border bg-surface p-3.5 hover:border-secondary/60 transition-colors space-y-1.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Heart className="h-4 w-4 text-secondary shrink-0" />
                <span>Support FS-ESPACE</span>
              </div>
              <p className="text-[11px] text-foreground-secondary leading-relaxed">
                Help keep the platform 100% free &amp; fast for all FSM students.
              </p>
              <span className="inline-block text-[11px] font-semibold text-primary">
                Donate voluntarily →
              </span>
            </Link>
          </div>
        </aside>

        {/* Framed Main Content Card */}
        <main className="flex-1 min-w-0 p-2 md:p-3 md:pl-0">
          <div className="min-h-full rounded-2xl border border-border bg-surface p-4 md:p-6 shadow-xs">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <WeeklyFeedbackPrompt userId={user?.id} />
      <nav className="md:hidden fixed bottom-0 inset-x-0 h-16 border-t border-border bg-surface z-30 flex items-center justify-around px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors",
                active ? "text-primary" : "text-foreground-secondary"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-[64px]">
                {item.label === "Academic Library" ? "Library" : item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
