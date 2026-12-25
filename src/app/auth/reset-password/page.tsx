"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  MessagesSquare,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SPACES = [
  { icon: MessagesSquare, title: "Community", text: "Ask and answer questions", tone: "sm:mr-16" },
  { icon: BookOpen, title: "Academic Library", text: "Courses, TDs, TPs and exams", tone: "sm:ml-10" },
  { icon: CalendarDays, title: "Timetables", text: "Your group’s schedule", tone: "sm:mr-8" },
  { icon: Users, title: "Clubs", text: "People who share your interests", tone: "sm:ml-16" },
];

const MESSAGES: Record<string, string> = {
  "Password should be at least 6 characters": "Use a password with at least 8 characters.",
  "New password should be different from the old password":
    "Choose a password you haven’t used before.",
  "Auth session missing!": "Your reset link has expired. Request a new one.",
};

const FIELD = "h-12 rounded-lg focus-visible:ring-2 focus-visible:ring-[#007FA4]";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError(MESSAGES[updateError.message] ?? updateError.message);
      setLoading(false);
      return;
    }

    router.push("/community");
    router.refresh();
  };

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#102B38] p-12 text-white lg:flex">
        <div
          className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:24px_24px]"
          aria-hidden="true"
        />
        <p className="relative text-sm text-white/70">Faculté des Sciences de Meknès</p>
        <div className="relative max-w-lg">
          <h2 className="text-5xl font-extrabold leading-[1.08] tracking-tight">
            One campus. One community.{" "}
            <span className="text-[#FDA62B]">Everything in one place.</span>
          </h2>
          <ul className="mt-10 space-y-3">
            {SPACES.map(({ icon: Icon, title, text, tone }) => (
              <li
                key={title}
                className={`${tone} flex items-center gap-4 rounded-xl rounded-bl-none border border-white/10 bg-white/[.07] p-4 transition hover:border-[#FDA62B]/60`}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#007FA4]">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-sm text-white/65">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/55">
          An independent student initiative, not an official university service.
        </p>
      </aside>

      <section className="flex flex-col px-5 py-8 sm:px-10">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 text-sm text-foreground-secondary hover:text-[#007FA4]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="m-auto w-full max-w-sm py-10">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl rounded-br-none bg-[#007FA4] text-white">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Set a new password</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            Choose a strong password you haven’t used before. You’ll be signed in right after.
          </p>

          <form onSubmit={handleUpdate} className="mt-8 space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
              >
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="password">
                New Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={visible ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={`${FIELD} pr-12`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  aria-label={visible ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center text-foreground-secondary hover:text-[#007FA4]"
                >
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full gap-2 rounded-lg bg-[#007FA4] font-semibold text-white hover:bg-[#006887]"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Updating password…" : "Update Password"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-foreground-secondary">
            Remembered it?{" "}
            <Link href="/auth/login" className="font-medium text-[#007FA4] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}