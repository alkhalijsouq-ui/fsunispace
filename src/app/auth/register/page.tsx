"use client";

import { useState, useEffect } from "react";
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

interface Filiere {
  id: string;
  code: string;
  name: string;
}

interface AcademicYear {
  id: string;
  filiere_id: string;
  name: string;
}

interface Semester {
  id: string;
  academic_year_id: string;
  name: string;
}

const SPACES = [
  { icon: MessagesSquare, title: "Community", text: "Ask and answer questions", tone: "sm:mr-16" },
  { icon: BookOpen, title: "Academic Library", text: "Courses, TDs, TPs and exams", tone: "sm:ml-10" },
  { icon: CalendarDays, title: "Timetables", text: "Your group’s schedule", tone: "sm:mr-8" },
  { icon: Users, title: "Clubs", text: "People who share your interests", tone: "sm:ml-16" },
];

const MESSAGES: Record<string, string> = {
  "User already registered": "That email is already registered. Try signing in instead.",
  "Password should be at least 6 characters": "Use a password with at least 8 characters.",
  "Unable to validate email address: invalid format": "Enter a valid academic email address.",
};

const FIELD = "h-12 rounded-lg focus-visible:ring-2 focus-visible:ring-[#007FA4]";
const SELECT =
  "flex h-12 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007FA4] disabled:opacity-50";

const S1_S2_CODES = new Set([
  "STU",
  "SMC",
  "SMA",
  "SV",
  "SMP",
  "SMI",
  "SMIA",
  "SMPC",
  "SVTU",
]);

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [selectedSemesterNum, setSelectedSemesterNum] = useState<number>(1);
  const [filiereId, setFiliereId] = useState("");
  const [yearId, setYearId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [groupSection, setGroupSection] = useState("");

  const [allFilieres, setAllFilieres] = useState<Filiere[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);

  const filieres = allFilieres.filter((f) =>
    selectedSemesterNum <= 2 ? S1_S2_CODES.has(f.code) : !S1_S2_CODES.has(f.code)
  );

  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("filieres")
      .select("id, code, name")
      .eq("is_active", true)
      .order("code")
      .then(({ data, error: fetchError }) => {
        if (fetchError) {
          setError(`Failed to load filières: ${fetchError.message}`);
          return;
        }
        if (data) setAllFilieres(data);
      });
  }, []);

  useEffect(() => {
    if (!filiereId) {
      setYears([]);
      setYearId("");
      return;
    }
    const supabase = createClient();
    supabase
      .from("academic_years")
      .select("id, filiere_id, name")
      .eq("filiere_id", filiereId)
      .order("year_order")
      .then(({ data }) => {
        if (data) setYears(data);
      });
  }, [filiereId]);

  useEffect(() => {
    if (!yearId) {
      setSemesters([]);
      setSemesterId("");
      return;
    }
    const supabase = createClient();
    supabase
      .from("semesters")
      .select("id, academic_year_id, name")
      .eq("academic_year_id", yearId)
      .order("semester_order")
      .then(({ data }) => {
        if (data) setSemesters(data);
      });
  }, [yearId]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim().toLowerCase().endsWith("@edu.umi.ac.ma")) {
      setError("Only @edu.umi.ac.ma academic emails are allowed.");
      return;
    }

    if (!acceptedPrivacy) {
      setError("You must accept the Privacy Policy to create an account.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/auth/login?verified=true`,
        data: {
          full_name: fullName,
        },
      },
    });

    if (signUpError) {
      setError(MESSAGES[signUpError.message] ?? signUpError.message);
      setLoading(false);
      return;
    }

    if (data.user && (filiereId || yearId || semesterId || groupSection)) {
      await supabase
        .from("academic_profiles")
        .update({
          filiere_id: filiereId || null,
          academic_year_id: yearId || null,
          semester_id: semesterId || null,
          group_section: groupSection || null,
        })
        .eq("user_id", data.user.id);
    }

    router.push("/auth/verify-email");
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

        <div className="m-auto w-full max-w-2xl py-10">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl rounded-br-none bg-[#007FA4] text-white">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Create your FS-ESPACE account</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            Join the Faculté des Sciences de Meknès community. It takes under a minute.
          </p>

          <form onSubmit={handleRegister} className="mt-8 space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger"
              >
                {error}
              </div>
            )}

            {/* Account details */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">
                Account
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="fullName">
                    Full Name
                  </label>
                  <Input
                    id="fullName"
                    required
                    autoComplete="name"
                    className={FIELD}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ayoub El Amrani"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="email">
                    Academic Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    className={FIELD}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@edu.umi.ac.ma"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-medium" htmlFor="password">
                    Password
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
                      className="absolute inset-y-0 right-0 grid w-12 place-items-center text-foreground-secondary hover:text-[#007FA4] cursor-pointer"
                    >
                      {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Academic profile */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-foreground-secondary">
                Academic profile
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="semesterLevel">
                    Semester Level
                  </label>
                  <select
                    id="semesterLevel"
                    value={selectedSemesterNum}
                    onChange={(e) => {
                      setSelectedSemesterNum(Number(e.target.value));
                      setFiliereId("");
                      setYearId("");
                      setSemesterId("");
                    }}
                    className={SELECT}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        Semestre {n} {n <= 2 ? "(Tronc Commun)" : "(Licence Spécialisée)"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="filiere">
                    Filière
                  </label>
                  <select
                    id="filiere"
                    value={filiereId}
                    onChange={(e) => setFiliereId(e.target.value)}
                    className={SELECT}
                  >
                    <option value="">Select Filière (optional)</option>
                    {filieres.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.code} — {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="year">
                    Academic Year
                  </label>
                  <select
                    id="year"
                    value={yearId}
                    onChange={(e) => setYearId(e.target.value)}
                    disabled={!filiereId}
                    className={SELECT}
                  >
                    <option value="">Select Year</option>
                    {years.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="semester">
                    Current Semester
                  </label>
                  <select
                    id="semester"
                    value={semesterId}
                    onChange={(e) => setSemesterId(e.target.value)}
                    disabled={!yearId}
                    className={SELECT}
                  >
                    <option value="">Select Semester</option>
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-medium" htmlFor="group">
                    Group / Section
                  </label>
                  <Input
                    id="group"
                    className={FIELD}
                    value={groupSection}
                    onChange={(e) => setGroupSection(e.target.value)}
                    placeholder="e.g. G1, Section A"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-foreground-secondary cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-0.5 accent-[#007FA4]"
              />
              <span>
                I accept the{" "}
                <Link href="/privacy" target="_blank" className="text-[#007FA4] underline">
                  Privacy Policy
                </Link>{" "}
                of FS Student Space.
              </span>
            </label>

            <Button
              type="submit"
              disabled={loading || !acceptedPrivacy}
              className="h-12 w-full gap-2 rounded-lg bg-[#007FA4] font-semibold text-white hover:bg-[#006887]"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Creating account…" : "Create Student Account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-foreground-secondary">
            Already have an account?{" "}
            <Link href="/auth/login" className="font-medium text-[#007FA4] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}