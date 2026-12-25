import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  MailCheck,
  MessagesSquare,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const SPACES = [
  { icon: MessagesSquare, title: "Community", text: "Ask and answer questions", tone: "sm:mr-16" },
  { icon: BookOpen, title: "Academic Library", text: "Courses, TDs, TPs and exams", tone: "sm:ml-10" },
  { icon: CalendarDays, title: "Timetables", text: "Your group’s schedule", tone: "sm:mr-8" },
  { icon: Users, title: "Clubs", text: "People who share your interests", tone: "sm:ml-16" },
];

export default function VerifyEmailPage() {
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
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Verify your email</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            We&apos;ve sent a verification link to your academic email address.
          </p>

          <div className="mt-8 rounded-xl rounded-bl-none border border-border bg-surface p-5">
            <p className="text-sm text-foreground-secondary">
              Please click the link in your inbox to activate your FS-ESPACE student
              account. Once verified, you can sign in.
            </p>
            <p className="mt-3 text-xs text-foreground-secondary">
              Can&apos;t find it? Check your spam folder, or make sure you used your
              academic email.
            </p>
          </div>

          <Link href="/auth/login" className="mt-6 block">
            <Button
              variant="outline"
              className="h-12 w-full gap-2 rounded-lg border-[#007FA4]/30 font-semibold text-[#007FA4] hover:bg-[#007FA4]/5 hover:text-[#007FA4]"
            >
              Go to Sign in
            </Button>
          </Link>

          <p className="mt-6 text-center text-sm text-foreground-secondary">
            Wrong email?{" "}
            <Link href="/auth/register" className="font-medium text-[#007FA4] hover:underline">
              Register again
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}