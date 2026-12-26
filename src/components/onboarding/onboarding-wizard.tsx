"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  BookOpen,
  MessageSquare,
  Calendar,
  Users,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Search,
  X,
  Loader2,
  Layers,
  Award,
  FileText,
  Clock,
  Compass,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Filiere {
  id: string;
  code: string;
  name: string;
}

interface Assignment {
  id: string;
  status: string;
  modules?: { code: string; name: string } | null;
  semesters?: { name: string } | null;
}

const STEPS = [
  { id: "academic", title: "Academic Setup", icon: GraduationCap },
  { id: "modules", title: "Module Management", icon: Layers },
  { id: "community", title: "Community", icon: MessageSquare },
  { id: "library", title: "Academic Library", icon: BookOpen },
  { id: "timetables", title: "Timetables", icon: Calendar },
  { id: "clubs", title: "Clubs", icon: Users },
] as const;

const ACADEMIC_SESSIONS = ["2026-2027", "2025-2026", "2024-2025"];
const SEMESTERS = [1, 2, 3, 4, 5, 6];

export function OnboardingWizard({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);

  // Step 1: Academic Configuration state
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [filiereSearch, setFiliereSearch] = useState("");
  const [selectedFiliereIds, setSelectedFiliereIds] = useState<string[]>([]);
  const [academicSession, setAcademicSession] = useState("2026-2027");
  const [selectedSemesters, setSelectedSemesters] = useState<number[]>([1]);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [configSaved, setConfigSaved] = useState(false);

  // Step 2: Modules preview state
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);

  const loadExistingConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/profile/academic-config");
      if (res.ok) {
        const data = await res.json();
        if (data.academicSession) setAcademicSession(data.academicSession);
        if (Array.isArray(data.semesters) && data.semesters.length > 0) {
          setSelectedSemesters(data.semesters);
        }
        if (Array.isArray(data.filieres) && data.filieres.length > 0) {
          setSelectedFiliereIds(data.filieres.map((f: Filiere) => f.id));
          setConfigSaved(true);
        }
      }
    } catch {
      // Ignore network errors on initial load
    }
  }, []);

  const loadAssignments = useCallback(async () => {
    setLoadingModules(true);
    try {
      const res = await fetch("/api/library/assignments");
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments ?? []);
      }
    } finally {
      setLoadingModules(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("filieres")
      .select("id, code, name")
      .eq("is_active", true)
      .order("code")
      .then(({ data }) => {
        if (data) setFilieres(data);
      });
    loadExistingConfig();
  }, [loadExistingConfig]);

  const toggleFiliere = (id: string) => {
    setSelectedFiliereIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setConfigSaved(false);
  };

  const toggleSemester = (sem: number) => {
    setSelectedSemesters((prev) =>
      prev.includes(sem) ? prev.filter((x) => x !== sem) : [...prev, sem]
    );
    setConfigSaved(false);
  };

  const handleSaveAndContinue = async () => {
    if (selectedFiliereIds.length === 0 || selectedSemesters.length === 0) {
      setConfigError("Please select at least one filière and one semester.");
      return;
    }

    setSavingConfig(true);
    setConfigError(null);

    try {
      const res = await fetch("/api/profile/academic-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academicSession,
          filiereIds: selectedFiliereIds,
          semesters: selectedSemesters,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setConfigError(data.error ?? "Failed to save academic configuration.");
        setSavingConfig(false);
        return;
      }

      setConfigSaved(true);
      await loadAssignments();
      setStep(1);
    } catch {
      setConfigError("Network error while saving configuration.");
    } finally {
      setSavingConfig(false);
    }
  };

  const finishOnboarding = (destination: string) => {
    try {
      localStorage.setItem(`fs_espace_onboarding_done_${userId}`, "true");
    } catch {
      // Ignore storage errors
    }
    router.push(destination);
    router.refresh();
  };

  const filteredFilieres = filieres.filter(
    (f) =>
      f.code.toLowerCase().includes(filiereSearch.toLowerCase()) ||
      f.name.toLowerCase().includes(filiereSearch.toLowerCase())
  );

  const firstName = userName.split(" ")[0] || "Student";

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-2 sm:py-4">
      {/* Header & Progress */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome, {firstName}
            </span>
            <span className="text-xs text-foreground-secondary">
              Step {step + 1} of {STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => finishOnboarding("/community")}
            className="text-xs text-foreground-secondary hover:text-foreground underline cursor-pointer"
          >
            Skip tour
          </button>
        </div>

        {/* Stepper Pills */}
        <div className="grid grid-cols-6 gap-1.5">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isActive = idx === step;
            const isDone = idx < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (idx <= step || configSaved) setStep(idx);
                }}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all cursor-pointer",
                  isActive
                    ? "border-primary bg-primary/10 text-primary shadow-xs"
                    : isDone
                    ? "border-primary/30 bg-surface text-foreground"
                    : "border-border bg-surface/50 text-foreground-secondary opacity-70"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="text-[10px] font-medium truncate w-full hidden sm:block">
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <Card className="overflow-hidden">
        <CardContent className="p-5 sm:p-8 space-y-6">
          {/* STEP 1: ACADEMIC CONFIGURATION */}
          {step === 0 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <GraduationCap className="h-6 w-6 text-primary shrink-0" />
                  Set Up Your Academic Configuration
                </h1>
                <p className="text-sm text-foreground-secondary">
                  Tell us your academic year, filière(s), and current semester(s) so we can
                  personalize your library, modules, and timetable.
                </p>
              </div>

              {/* Academic Year */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
                  Academic Year
                </label>
                <div className="flex flex-wrap gap-2">
                  {ACADEMIC_SESSIONS.map((session) => (
                    <button
                      key={session}
                      type="button"
                      onClick={() => setAcademicSession(session)}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer",
                        academicSession === session
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border text-foreground hover:border-primary/40"
                      )}
                    >
                      {session}
                    </button>
                  ))}
                </div>
              </div>

              {/* Semesters */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
                  Semesters
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {SEMESTERS.map((sem) => {
                    const active = selectedSemesters.includes(sem);
                    return (
                      <button
                        key={sem}
                        type="button"
                        onClick={() => toggleSemester(sem)}
                        className={cn(
                          "py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer",
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background border-border text-foreground hover:border-primary/40"
                        )}
                      >
                        S{sem}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filières */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
                  Filière(s) / Programme(s)
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-secondary" />
                  <Input
                    value={filiereSearch}
                    onChange={(e) => setFiliereSearch(e.target.value)}
                    placeholder="Search filière by code or name (e.g. SMI, SMA, BCG)..."
                    className="pl-9"
                  />
                </div>

                {selectedFiliereIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedFiliereIds.map((id) => {
                      const f = filieres.find((x) => x.id === id);
                      if (!f) return null;
                      return (
                        <Badge
                          key={id}
                          variant="default"
                          className="gap-1 pr-1.5 cursor-pointer"
                          onClick={() => toggleFiliere(id)}
                        >
                          {f.code}
                          <X className="h-3 w-3" />
                        </Badge>
                      );
                    })}
                  </div>
                )}

                <div className="max-h-48 overflow-y-auto rounded-xl border border-border bg-background divide-y divide-border">
                  {filteredFilieres.length === 0 ? (
                    <p className="p-3 text-xs text-foreground-secondary text-center">
                      No matching filières found.
                    </p>
                  ) : (
                    filteredFilieres.map((f) => {
                      const selected = selectedFiliereIds.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleFiliere(f.id)}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2.5 text-left text-sm transition-colors cursor-pointer",
                            selected ? "bg-primary/10 text-primary font-medium" : "hover:bg-surface-muted"
                          )}
                        >
                          <span className="truncate pr-2">
                            <span className="font-semibold">{f.code}</span> — {f.name}
                          </span>
                          {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {configError && (
                <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">
                  {configError}
                </p>
              )}

              <div className="flex justify-end pt-2">
                <Button
                  onClick={handleSaveAndContinue}
                  disabled={savingConfig}
                  className="gap-2 w-full sm:w-auto"
                >
                  {savingConfig ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      Save &amp; Continue
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: MODULE MANAGEMENT & SELECTION */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <Layers className="h-6 w-6 text-primary shrink-0" />
                  Module Management &amp; Selection
                </h2>
                <p className="text-sm text-foreground-secondary">
                  Your academic configuration is saved! Here&apos;s how you can manage your
                  modules, track your status (Enrolled, Passed, Retake), and record grades.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border border-border bg-background space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    Personalized Module List
                  </div>
                  <p className="text-xs text-foreground-secondary leading-relaxed">
                    Add or remove modules across semesters—even if you have a mix of S1/S3 or
                    retake modules.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-border bg-background space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Award className="h-4 w-4 text-secondary" />
                    Grades &amp; Official Results
                  </div>
                  <p className="text-xs text-foreground-secondary leading-relaxed">
                    Track your own estimated grades alongside official admin-published results.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
                    Your Current Modules ({assignments.length})
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => finishOnboarding("/library/modules")}
                    className="text-xs h-7"
                  >
                    Open Module Manager
                  </Button>
                </div>
                {loadingModules ? (
                  <div className="flex items-center gap-2 text-xs text-foreground-secondary py-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading your modules...
                  </div>
                ) : assignments.length === 0 ? (
                  <p className="text-xs text-foreground-secondary">
                    No modules assigned yet. You can select your modules anytime from{" "}
                    <span className="font-semibold text-foreground">Academic Library → My Modules</span>.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {assignments.slice(0, 8).map((a) => (
                      <Badge key={a.id} variant="default" className="text-xs">
                        {a.modules?.code ?? "Module"}
                      </Badge>
                    ))}
                    {assignments.length > 8 && (
                      <Badge variant="secondary" className="text-xs">
                        +{assignments.length - 8} more
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: COMMUNITY PRESENTATION */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <MessageSquare className="h-6 w-6 text-primary shrink-0" />
                  FSM Student Community
                </h2>
                <p className="text-sm text-foreground-secondary">
                  Connect with fellow Faculté des Sciences Meknès students in a moderated,
                  academic-first space.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl border border-border bg-background space-y-1.5">
                  <p className="text-sm font-semibold">Ask &amp; Answer</p>
                  <p className="text-xs text-foreground-secondary">
                    Post questions about courses, exams, or campus life and get peer help.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-border bg-background space-y-1.5">
                  <p className="text-sm font-semibold">Polls &amp; Reactions</p>
                  <p className="text-xs text-foreground-secondary">
                    Vote on student polls and react to helpful posts and study tips.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-border bg-background space-y-1.5">
                  <p className="text-sm font-semibold">Smart Filtering</p>
                  <p className="text-xs text-foreground-secondary">
                    Filter discussions by your filière, semester, or search with <kbd className="px-1 py-0.5 rounded bg-surface-muted border border-border text-[10px]">/</kbd>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: LIBRARY PRESENTATION */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <BookOpen className="h-6 w-6 text-primary shrink-0" />
                  Academic Library
                </h2>
                <p className="text-sm text-foreground-secondary">
                  Everything you need to succeed—organized by filière, semester, and module.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border border-border bg-background space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <FileText className="h-4 w-4 text-primary" />
                    Courses, TDs &amp; Exams
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    Download lecture notes, TD/TP sheets, and past exams shared by students and
                    moderators.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-border bg-background space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Compass className="h-4 w-4 text-secondary" />
                    External Resources
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    Access curated YouTube playlists, Google Drive folders, and reference links.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: TIMETABLE PRESENTATION */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <Calendar className="h-6 w-6 text-primary shrink-0" />
                  Timetables &amp; Academic Calendar
                </h2>
                <p className="text-sm text-foreground-secondary">
                  Stay on top of your weekly schedule, rooms, and important university dates.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-background flex items-start gap-3">
                <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Always Up to Date</p>
                  <p className="text-xs text-foreground-secondary leading-relaxed">
                    View your filière&apos;s weekly timetable, amphitheater/room locations, and
                    official exam or holiday announcements in one place.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: CLUBS PRESENTATION */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                  <Users className="h-6 w-6 text-primary shrink-0" />
                  Campus Clubs &amp; Activities
                </h2>
                <p className="text-sm text-foreground-secondary">
                  Discover student clubs at FS Meknès, join communities that match your
                  interests, and chat with members.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-border bg-background space-y-2">
                <p className="text-sm font-semibold">You&apos;re all set!</p>
                <p className="text-xs text-foreground-secondary leading-relaxed">
                  Your academic profile is ready. Jump into the community, customize your
                  modules, or explore campus clubs.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    onClick={() => finishOnboarding("/library/modules")}
                    variant="outline"
                    size="sm"
                  >
                    Manage My Modules
                  </Button>
                  <Button
                    onClick={() => finishOnboarding("/clubs")}
                    variant="outline"
                    size="sm"
                  >
                    Explore Clubs
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Footer (Steps 2–6) */}
          {step > 0 && (
            <div className="flex items-center justify-between pt-4 border-t border-border gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>

              {step < STEPS.length - 1 ? (
                <Button
                  type="button"
                  onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                  className="gap-1.5"
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => finishOnboarding("/community")}
                  className="gap-1.5"
                >
                  Finish &amp; Go to Community
                  <CheckCircle2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
