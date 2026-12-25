import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Mail,
  MessageCircle,
  MessagesSquare,
  Phone,
  Users,
} from "lucide-react";

const SPACES = [
  { icon: MessagesSquare, title: "Community", text: "Ask and answer questions", tone: "sm:mr-16" },
  { icon: BookOpen, title: "Academic Library", text: "Courses, TDs, TPs and exams", tone: "sm:ml-10" },
  { icon: CalendarDays, title: "Timetables", text: "Your group’s schedule", tone: "sm:mr-8" },
  { icon: Users, title: "Clubs", text: "People who share your interests", tone: "sm:ml-16" },
];

const CHANNELS = [
  {
    href: "tel:+212782417054",
    icon: Phone,
    label: "Phone",
    value: "0782417054",
    hint: "Call or text directly",
    chip: "bg-[#007FA4]/10 text-[#007FA4]",
    hover: "hover:border-[#007FA4]/50 hover:bg-[#007FA4]/5",
  },
  {
    href: "https://wa.me/212782417054",
    icon: MessageCircle,
    label: "WhatsApp",
    value: "0782417054",
    hint: "Fastest way to reach us",
    chip: "bg-[#12B886]/15 text-[#12B886]",
    hover: "hover:border-[#12B886]/50 hover:bg-[#12B886]/5",
    external: true,
  },
  {
    href: "mailto:elyoussfiayoub66@gmail.com",
    icon: Mail,
    label: "Email",
    value: "elyoussfiayoub66@gmail.com",
    hint: "For formal or detailed requests",
    chip: "bg-[#FDA62B]/15 text-[#FDA62B]",
    hover: "hover:border-[#FDA62B]/50 hover:bg-[#FDA62B]/5",
  },
];

export default function ContactPage() {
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

        <div className="m-auto w-full max-w-md py-10">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl rounded-br-none bg-[#007FA4] text-white">
            <Mail className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Contact us. We&apos;re listening.</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            Reach out directly to the FS-ESPACE maintainer. Pick whichever channel suits you best.
          </p>

          <ul className="mt-8 space-y-3">
            {CHANNELS.map(({ href, icon: Icon, label, value, hint, chip, hover, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className={`flex items-center gap-4 rounded-xl rounded-bl-none border border-border bg-surface p-4 transition-colors ${hover}`}
                >
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg rounded-bl-none ${chip}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-foreground-secondary">
                      {label}
                    </span>
                    <span className="block truncate text-sm font-semibold">{value}</span>
                    <span className="block text-xs text-foreground-secondary">{hint}</span>
                  </span>
                  <ArrowLeft className="h-4 w-4 rotate-180 text-foreground-secondary" />
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-xl rounded-bl-none border border-border bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">
              Before you write
            </p>
            <p className="mt-1.5 text-sm text-foreground-secondary">
              For account or platform issues, the{" "}
              <Link href="/support" className="font-medium text-[#007FA4] hover:underline">
                Support center
              </Link>{" "}
              gets you a tracked ticket. Use the channels above for anything else.
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-foreground-secondary">
            Want to learn more first?{" "}
            <Link href="/" className="font-medium text-[#007FA4] hover:underline">
              Explore FS-ESPACE
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}