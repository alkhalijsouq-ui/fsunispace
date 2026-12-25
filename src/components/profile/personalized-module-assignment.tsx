"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { GraduationCap, CheckCircle2, Loader2, X, Search, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Filiere {
  id: string;
  code: string;
  name: string;
}

export function PersonalizedModuleAssignment({ isOwnProfile }: { isOwnProfile: boolean }) {
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [filiereSearch, setFiliereSearch] = useState("");
  const [selectedFiliereIds, setSelectedFiliereIds] = useState<string[]>([]);
  const [academicSession, setAcademicSession] = useState("2026-2027");
  const [selectedSemesters, setSelectedSemesters] = useState<number[]>([]);
  const [tab, setTab] = useState<"config" | "results">("config");
  const [assignments, setAssignments] = useState<
    {
      id: string;
      status: string;
      grade: number | null;
      source: string;
      modules?: { code: string; name: string } | null;
      semesters?: { name: string } | null;
    }[]
  >([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    const [cfgRes, assignRes] = await Promise.all([
      fetch("/api/profile/academic-config"),
      fetch("/api/library/assignments"),
    ]);
    if (cfgRes.ok) {
      const data = await cfgRes.json();
      if (data.academicSession) setAcademicSession(data.academicSession);
      if (Array.isArray(data.semesters)) setSelectedSemesters(data.semesters);
      if (Array.isArray(data.filieres)) {
        setSelectedFiliereIds(data.filieres.map((f: Filiere) => f.id));
      }
    }
    if (assignRes.ok) {
      const aData = await assignRes.json();
      setAssignments(aData.assignments ?? []);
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
    loadConfig();
  }, [loadConfig]);

  const toggleFiliere = (id: string) => {
    setSelectedFiliereIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSemester = (order: number) => {
    setSelectedSemesters((prev) =>
      prev.includes(order) ? prev.filter((x) => x !== order) : [...prev, order]
    );
  };

  const handleSave = async () => {
    if (selectedFiliereIds.length === 0 || selectedSemesters.length === 0) {
      setError("Please select at least one filière and one semester.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);

    const res = await fetch("/api/profile/academic-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        academicSession,
        filiereIds: selectedFiliereIds,
        semesters: selectedSemesters,
      }),
    });

    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to save configuration");
      return;
    }

    setMessage("Academic configuration saved. Manage Modules is now synchronized.");
  };

  const filteredFilieres = filieres.filter(
    (f) =>
      f.code.toLowerCase().includes(filiereSearch.toLowerCase()) ||
      f.name.toLowerCase().includes(filiereSearch.toLowerCase())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-primary" />
          My Academic Configuration
        </CardTitle>
        <CardDescription>
          Your saved academic year, filières, and semesters are the single source of
          truth for Manage Modules and your Academic Library.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex gap-2 border-b border-border pb-2">
          <Button
            type="button"
            size="sm"
            variant={tab === "config" ? "default" : "ghost"}
            onClick={() => setTab("config")}
          >
            Academic Configuration
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "results" ? "default" : "ghost"}
            onClick={() => setTab("results")}
          >
            Active Semester Results &amp; Journey ({assignments.length})
          </Button>
        </div>

        {tab === "results" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: "Assigned", value: assignments.length },
                {
                  label: "Validated",
                  value: assignments.filter(
                    (m) => m.status === "validated" || m.status === "rattrapage_passed"
                  ).length,
                },
                {
                  label: "Not Validated",
                  value: assignments.filter(
                    (m) => m.status === "not_validated" || m.status === "rattrapage_failed"
                  ).length,
                },
                {
                  label: "Awaiting Results",
                  value: assignments.filter((m) => m.status === "awaiting_results").length,
                },
                {
                  label: "Rattrapage",
                  value: assignments.filter((m) => m.status === "rattrapage_required").length,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border bg-background/60 p-3"
                >
                  <p className="text-[11px] text-foreground-secondary">{stat.label}</p>
                  <p className="text-lg font-bold mt-0.5">{stat.value}</p>
                </div>
              ))}
            </div>

            {assignments.length === 0 ? (
              <p className="text-sm text-foreground-secondary">
                No active modules assigned yet. Configure your modules in Manage Modules
                to record your semester results.
              </p>
            ) : (
              assignments.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-background/60 text-sm"
                >
                  <div>
                    <span className="font-semibold">
                      {a.modules?.code} — {a.modules?.name}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      {a.semesters?.name && (
                        <Badge variant="default">{a.semesters.name}</Badge>
                      )}
                      <Badge variant="outline" className="capitalize">
                        {a.source.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  {isOwnProfile && (
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={20}
                        step={0.25}
                        value={a.grade ?? ""}
                        placeholder="Grade /20"
                        className="w-24 h-8 text-xs"
                        onChange={(e) => {
                          const val = e.target.value ? Number(e.target.value) : null;
                          setAssignments((prev) =>
                            prev.map((item) =>
                              item.id === a.id ? { ...item, grade: val } : item
                            )
                          );
                        }}
                      />
                      <select
                        value={a.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value;
                          setAssignments((prev) =>
                            prev.map((item) =>
                              item.id === a.id ? { ...item, status: nextStatus } : item
                            )
                          );
                        }}
                        className="h-8 rounded-lg border border-border bg-surface px-2 text-xs"
                      >
                        <option value="in_progress">In Progress</option>
                        <option value="validated">Validated</option>
                        <option value="not_validated">Not Validated</option>
                        <option value="awaiting_results">Awaiting Results</option>
                        <option value="rattrapage_required">Rattrapage Required</option>
                        <option value="rattrapage_passed">Rattrapage Passed</option>
                        <option value="rattrapage_failed">Rattrapage Failed</option>
                      </select>
                    </div>
                  )}
                </div>
              ))
            )}
            {isOwnProfile && assignments.length > 0 && (
              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    setError(null);
                    setMessage(null);
                    await Promise.all(
                      assignments.map((a) =>
                        fetch("/api/library/assignments", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            assignmentId: a.id,
                            status: a.status,
                            grade: a.grade,
                          }),
                        })
                      )
                    );
                    setSaving(false);
                    setMessage("Semester results & progression saved.");
                    loadConfig();
                  }}
                  className="gap-1.5"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Save Results
                </Button>
              </div>
            )}
          </div>
        ) : (
          <>
        {error && (
          <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-success text-sm flex items-center justify-between gap-3">
            <span>{message}</span>
            <Link href="/library/modules">
              <Button size="sm" variant="outline" className="gap-1 shrink-0">
                Manage Modules <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground-secondary">
              Academic Year
            </label>
            <Input
              disabled={!isOwnProfile}
              value={academicSession}
              onChange={(e) => setAcademicSession(e.target.value)}
              placeholder="2026-2027"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground-secondary">
              Assigned Semesters (S1–S6)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((order) => {
                const active = selectedSemesters.includes(order);
                return (
                  <button
                    key={order}
                    type="button"
                    disabled={!isOwnProfile}
                    onClick={() => toggleSemester(order)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer disabled:opacity-60 ${
                      active
                        ? "bg-primary text-white border-primary"
                        : "bg-surface text-foreground border-border"
                    }`}
                  >
                    S{order}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-foreground-secondary">
            Selected Filières
          </label>
          {selectedFiliereIds.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedFiliereIds.map((id) => {
                const f = filieres.find((x) => x.id === id);
                if (!f) return null;
                return (
                  <Badge key={id} variant="default" className="gap-1 pr-1.5">
                    {f.code}
                    {isOwnProfile && (
                      <button
                        type="button"
                        onClick={() => toggleFiliere(id)}
                        className="hover:text-danger cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </Badge>
                );
              })}
            </div>
          )}

          {isOwnProfile && (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-secondary" />
                <Input
                  value={filiereSearch}
                  onChange={(e) => setFiliereSearch(e.target.value)}
                  placeholder="Search filières (e.g. SMPC, ES, GINF)..."
                  className="pl-8 h-9 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto">
                {filteredFilieres.map((f) => {
                  const checked = selectedFiliereIds.includes(f.id);
                  return (
                    <label
                      key={f.id}
                      className={`p-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                        checked ? "border-primary bg-primary/5" : "border-border bg-surface"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFiliere(f.id)}
                      />
                      <span className="truncate font-medium">
                        {f.code} — {f.name}
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="gap-1.5"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Save Academic Configuration
                </Button>
              </div>
            </>
          )}
        </div>
        </>
        )}
      </CardContent>
    </Card>
  );
}
