"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarDays, Eye, EyeOff, GraduationCap, Loader2, MessagesSquare, Users } from "lucide-react";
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
  "Invalid login credentials": "That email or password is incorrect. Try again or reset your password.",
  "Email not confirmed": "Confirm your email first. Check your inbox for the link.",
};

const FIELD = "h-12 rounded-lg focus-visible:ring-2 focus-visible:ring-[#007FA4]";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim().toLowerCase().endsWith("@edu.umi.ac.ma")) {
      setError("Only @edu.umi.ac.ma academic emails are allowed.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(MESSAGES[signInError.message] ?? signInError.message);
      setLoading(false);
      return;
    }

    router.push("/community");
    router.refresh();
  };

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#102B38] p-12 text-white lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:24px_24px]" aria-hidden="true" />
        <p className="relative text-sm text-white/70">Faculté des Sciences de Meknès</p>
        <div className="relative max-w-lg">
          <h2 className="text-5xl font-extrabold leading-[1.08] tracking-tight">
            One campus. One community.{" "}
            <span className="text-[#FDA62B]">Everything in one place.</span>
          </h2>
          <ul className="mt-10 space-y-3">
            {SPACES.map(({ icon: Icon, title, text, tone }) => (
              <li key={title} className={`${tone} flex items-center gap-4 rounded-xl rounded-bl-none border border-white/10 bg-white/[.07] p-4 transition hover:border-[#FDA62B]/60`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#007FA4]"><Icon className="h-5 w-5" /></span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-sm text-white/65">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/55">An independent student initiative, not an official university service.</p>
      </aside>

      <section className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="flex w-fit items-center gap-2 text-sm text-foreground-secondary hover:text-[#007FA4]">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="m-auto w-full max-w-sm py-10">
          <img
            src="/logo.png"
            alt="FS-ESPACE Logo"
            className="mb-6 h-[180px] w-[180px] rounded-xl object-contain"
          />
          <h1 className="text-3xl font-bold tracking-tight">Sign in to FS-ESPACE</h1>
          <p className="mt-2 text-sm text-foreground-secondary">Welcome back. Pick up where you left off.</p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            {error && (
              <div role="alert" className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="email">Academic Email</label>
              <Input id="email" type="email" required autoComplete="email" className={FIELD} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@edu.umi.ac.ma" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" htmlFor="password">Password</label>
                <Link href="/auth/forgot-password" className="text-xs text-[#007FA4] hover:underline">Forgot password?</Link>
              </div>
              <div className="relative">
                <Input id="password" type={visible ? "text" : "password"} required autoComplete="current-password" className={`${FIELD} pr-12`} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-foreground-secondary hover:text-[#007FA4]">
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={loading} className="h-12 w-full gap-2 rounded-lg bg-[#007FA4] font-semibold text-white hover:bg-[#006887]">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-foreground-secondary">
            Don&apos;t have an account?{" "}
            <Link href="/auth/register" className="font-medium text-[#007FA4] hover:underline">Register</Link>
          </p>
        </div>
      </section>
    </main>
  );
}