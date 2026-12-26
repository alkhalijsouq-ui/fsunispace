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
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { WeeklyFeedbackPrompt } from "@/components/feedback/weekly-feedback-prompt";
import { OnboardingTour, startOnboardingTour } from "@/components/onboarding/onboarding-tour";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showOnboardingBanner, setShowOnboardingBanner] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!user?.id || pathname.startsWith("/onboarding")) {
      setShowOnboardingBanner(false);
      return;
    }
    try {
      if (localStorage.getItem(`fs_espace_onboarding_done_${user.id}`) === "true") {
        setShowOnboardingBanner(false);
        return;
      }
      const firstSeenKey = `fs_espace_first_seen_${user.id}`;
      let firstSeen = Number(localStorage.getItem(firstSeenKey));
      if (!firstSeen || Number.isNaN(firstSeen)) {
        firstSeen = Date.now();
        localStorage.setItem(firstSeenKey, String(firstSeen));
      }
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      if (Date.now() - firstSeen > sevenDaysMs) {
        setShowOnboardingBanner(false);
        return;
      }
    } catch {
      // Ignore storage errors
    }

    setShowOnboardingBanner(true);
  }, [user?.id, pathname]);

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
      <header className="sticky top-0 z-30 h-14 bg-background/95 backdrop-blur-xs px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 border-b border-border/60">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 -ml-1 rounded-lg text-foreground-secondary hover:bg-surface hover:text-foreground transition-colors cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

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
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 rounded-full bg-surface border border-border text-xs font-medium hover:border-primary/40 transition-colors max-w-[160px] sm:max-w-[240px]"
              aria-label="View profile"
            >
              <span className="h-5 w-5 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[11px] font-bold shrink-0 sm:hidden">
                {user.full_name.charAt(0).toUpperCase()}
              </span>
              <User className="h-3.5 w-3.5 text-foreground-secondary shrink-0 hidden sm:block" />
              <span className="truncate hidden sm:inline">{user.email}</span>
              <span className="truncate sm:hidden font-semibold">
                {user.full_name.split(" ")[0]}
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-surface-muted text-[10px] font-semibold text-foreground-secondary capitalize shrink-0 hidden sm:inline-block">
                {user.role}
              </span>
              <ChevronDown className="h-3 w-3 text-foreground-secondary shrink-0 hidden sm:block" />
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
                    { href: "/onboarding", label: "Onboarding", icon: Sparkles },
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
        <main className="flex-1 min-w-0 p-1.5 sm:p-2 md:p-3 md:pl-0">
          <div className="min-h-full rounded-2xl border border-border bg-surface p-3 sm:p-4 md:p-6 shadow-xs">
            {showOnboardingBanner && (
              <div className="mb-4 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2.5 text-sm">
                  <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
                  <span>
                    <strong>Welcome to FS-ESPACE!</strong> Set up your academic profile and take a quick tour of the platform.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (user?.id) {
                        setShowOnboardingBanner(false);
                        startOnboardingTour(user.id, router);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Start Guided Tour →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowOnboardingBanner(false);
                      try {
                        if (user?.id) {
                          localStorage.setItem(`fs_espace_onboarding_done_${user.id}`, "true");
                        }
                      } catch {
                        // Ignore
                      }
                    }}
                    className="p-1 rounded-md text-foreground-secondary hover:text-foreground cursor-pointer"
                    aria-label="Dismiss onboarding banner"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface border-r border-border h-full flex flex-col p-4 space-y-5 overflow-y-auto shadow-xl z-10">
            <div className="flex items-center justify-between">
              <Link
                href="/community"
                className="flex items-center gap-2.5"
                onClick={() => setMobileMenuOpen(false)}
              >
                <img
                  src="/logo.png"
                  alt="FS-ESPACE Logo"
                  className="h-8 w-8 rounded-lg object-contain bg-background border border-border p-0.5"
                />
                <span className="font-bold text-sm tracking-tight">FS-ESPACE</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-foreground-secondary hover:bg-surface-muted hover:text-foreground transition-colors cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {user && (
              <Link
                href={`/profile/${user.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 p-3 rounded-xl bg-background border border-border hover:border-primary/40 transition-colors"
              >
                <div className="h-10 w-10 rounded-full bg-primary/15 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                  {user.full_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{user.full_name}</p>
                  <p className="text-xs text-foreground-secondary truncate">{user.email}</p>
                </div>
              </Link>
            )}

            <form
              onSubmit={(e) => {
                handleSearch(e);
                setMobileMenuOpen(false);
              }}
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-secondary" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-border bg-background text-sm placeholder:text-foreground-secondary focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </form>

            <div className="space-y-4 flex-1">
              <div>
                <p className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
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
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                          active
                            ? "bg-background text-foreground shadow-xs border border-border"
                            : "text-foreground-secondary hover:bg-surface-muted hover:text-foreground"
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
                  <p className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">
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
                    { href: "/onboarding", label: "Onboarding", icon: Sparkles },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                            active
                              ? "bg-background text-foreground shadow-xs border border-border"
                              : "text-foreground-secondary hover:bg-surface-muted hover:text-foreground"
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

            <div className="pt-2 space-y-3 border-t border-border">
              <Link
                href="/donations"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl border border-border bg-background p-3 hover:border-secondary/60 transition-colors space-y-1"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Heart className="h-4 w-4 text-secondary shrink-0" />
                  <span>Support FS-ESPACE</span>
                </div>
                <p className="text-[11px] text-foreground-secondary leading-relaxed">
                  Help keep the platform 100% free &amp; fast for all FSM students.
                </p>
              </Link>

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-danger bg-danger/10 hover:bg-danger/15 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <WeeklyFeedbackPrompt userId={user?.id} />
      <OnboardingTour userId={user?.id} />
      <nav className="md:hidden fixed bottom-0 inset-x-0 h-16 border-t border-border bg-surface/95 backdrop-blur-md z-30 grid grid-cols-5 items-center px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-1 py-1 rounded-lg text-[10px] font-medium transition-colors min-w-0",
                active ? "text-primary" : "text-foreground-secondary"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate w-full text-center">
                {item.label === "Academic Library" ? "Library" : item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
