"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, BookOpen, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ModuleOption {
  id: string;
  code: string;
  name: string;
  semester_id: string;
  semester_order: number;
  filiere_codes: string[];
  teaching_hours: number | null;
  ects: number | null;
}

const MAX_PER_SEMESTER = 7;

export default function ManageModulesPage() {
  const [academicSession, setAcademicSession] = useState("2026-2027");
  const [savedFilieres, setSavedFilieres] = useState<{ id: string; code: string; name: string }[]>([]);
  const [savedSemesters, setSavedSemesters] = useState<number[]>([]);
  const [availableModules, setAvailableModules] = useState<ModuleOption[]>([]);
  const [selectedModuleIds, setSelectedModuleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadSynchronizedData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [configRes, assignRes] = await Promise.all([
      fetch("/api/profile/academic-config").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/library/assignments").then((r) => (r.ok ? r.json() : null)),
    ]);

    const filieresList: { id: string; code: string; name: string }[] = configRes?.filieres ?? [];
    const semestersList: number[] = configRes?.semesters ?? [];
    if (configRes?.academicSession) setAcademicSession(configRes.academicSession);
    setSavedFilieres(filieresList);
    setSavedSemesters(semestersList);

    if (assignRes?.assignments) {
      setSelectedModuleIds(
        new Set(assignRes.assignments.map((a: { module_id: string }) => a.module_id))
      );
    }

    if (filieresList.length > 0 && semestersList.length > 0) {
      const supabase = createClient();
      const { data } = await supabase
        .from("academic_years")
        .select(
          "filiere_id, filieres(code), semesters(id, semester_order, modules(id, code, name, semester_id, teaching_hours, ects))"
        )
        .in(
          "filiere_id",
          filieresList.map((f) => f.id)
        );

      const map = new Map<string, ModuleOption>();
      for (const yr of data ?? []) {
        const fCode = (yr as unknown as { filieres?: { code: string } }).filieres?.code ?? "";
        const sems =
          (
            yr as unknown as {
              semesters?: {
                id: string;
                semester_order: number;
                modules: {
                  id: string;
                  code: string;
                  name: string;
                  semester_id: string;
                  teaching_hours: number | null;
                  ects: number | null;
                }[];
              }[];
            }
          ).semesters ?? [];

        for (const sem of sems) {
          if (!semestersList.includes(sem.semester_order)) continue;
          for (const mod of sem.modules ?? []) {
            const existing = map.get(mod.id);
            if (existing) {
              if (!existing.filiere_codes.includes(fCode)) {
                existing.filiere_codes.push(fCode);
              }
            } else {
              map.set(mod.id, {
                ...mod,
                semester_order: sem.semester_order,
                filiere_codes: [fCode],
              });
            }
          }
        }
      }

      const sorted = Array.from(map.values()).sort(
        (a, b) => a.semester_order - b.semester_order || a.code.localeCompare(b.code)
      );
      setAvailableModules(sorted);
    } else {
      setAvailableModules([]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadSynchronizedData();
  }, [loadSynchronizedData]);

  const toggleModule = (mod: ModuleOption) => {
    setError(null);
    const next = new Set(selectedModuleIds);
    if (next.has(mod.id)) {
      next.delete(mod.id);
      setSelectedModuleIds(next);
      return;
    }

    const currentInSem = Array.from(next).filter((id) => {
      const m = availableModules.find((x) => x.id === id);
      return m?.semester_order === mod.semester_order;
    }).length;

    if (currentInSem >= MAX_PER_SEMESTER) {
      setError(
        `Maximum ${MAX_PER_SEMESTER} modules allowed for Semestre ${mod.semester_order}.`
      );
      return;
    }

    next.add(mod.id);
    setSelectedModuleIds(next);
  };

  const handleSave = async () => {
    if (selectedModuleIds.size === 0 || savedFilieres.length === 0) return;
    setSaving(true);
    setError(null);
    setMessage(null);

    const modulesPayload = Array.from(selectedModuleIds)
      .map((id) => {
        const mod = availableModules.find((m) => m.id === id);
        if (!mod) return null;
        return {
          moduleId: mod.id,
          semesterId: mod.semester_id,
          semesterOrder: mod.semester_order,
          isRepeated: false,
        };
      })
      .filter(Boolean);

    const res = await fetch("/api/library/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        academicSession,
        filiereIds: savedFilieres.map((f) => f.id),
        modules: modulesPayload,
        confirm: true,
      }),
    });

    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to save modules");
      return;
    }

    setMessage("My Modules saved and synchronized with your Academic Library.");
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Link
        href="/library"
        className="inline-flex items-center gap-1.5 text-sm text-foreground-secondary hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Academic Library
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" />
          Manage My Modules
        </h1>
        <p className="text-sm text-foreground-secondary mt-1">
          Automatically synchronized with your saved Profile academic configuration.
        </p>
      </div>

      {/* Saved Profile Configuration Summary */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{academicSession}</span>
            <span className="text-foreground-secondary">•</span>
            {savedFilieres.length === 0 ? (
              <span className="text-foreground-secondary">No filières configured</span>
            ) : (
              savedFilieres.map((f) => (
                <Badge key={f.id} variant="default">
                  {f.code}
                </Badge>
              ))
            )}
            <span className="text-foreground-secondary">•</span>
            {savedSemesters.map((s) => (
              <Badge key={s} variant="outline">
                S{s}
              </Badge>
            ))}
          </div>
          <Link href="/library" className="text-xs text-primary hover:underline">
            Edit in Profile
          </Link>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-success text-sm">
          {message}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-xl bg-surface-muted animate-pulse" />
      ) : savedFilieres.length === 0 || savedSemesters.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <AlertCircle className="h-10 w-10 text-warning mx-auto" />
            <p className="font-medium">No Academic Configuration Found</p>
            <p className="text-sm text-foreground-secondary">
              Please configure your Academic Year, Filières, and Semesters in your
              Profile first.
            </p>
          </CardContent>
        </Card>
      ) : availableModules.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <AlertCircle className="h-10 w-10 text-foreground-secondary mx-auto" />
            <p className="font-medium">No Modules Published Yet</p>
            <p className="text-sm text-foreground-secondary">
              The selected programmes do not have verified modules in the catalogue yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {savedSemesters.map((semOrder) => {
            const semModules = availableModules.filter(
              (m) => m.semester_order === semOrder
            );
            const selectedInSem = semModules.filter((m) =>
              selectedModuleIds.has(m.id)
            ).length;

            return (
              <Card key={semOrder}>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-base">Semestre {semOrder}</CardTitle>
                  <Badge variant={selectedInSem >= MAX_PER_SEMESTER ? "warning" : "default"}>
                    S{semOrder} — {selectedInSem} / {MAX_PER_SEMESTER}
                  </Badge>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {semModules.length === 0 ? (
                    <p className="text-xs text-foreground-secondary col-span-2">
                      No modules available for Semestre {semOrder} in the selected
                      filières.
                    </p>
                  ) : (
                    semModules.map((mod) => {
                      const checked = selectedModuleIds.has(mod.id);
                      return (
                        <label
                          key={mod.id}
                          className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                            checked
                              ? "border-primary bg-primary/5"
                              : "border-border bg-surface"
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleModule(mod)}
                            />
                            <span className="truncate font-medium">
                              {mod.code} — {mod.name}
                            </span>
                          </span>
                          <Badge variant="outline" className="shrink-0 text-[10px]">
                            {mod.filiere_codes.join(" + ")}
                          </Badge>
                        </label>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            );
          })}

          <div className="flex justify-end">
            <Button
              disabled={saving || selectedModuleIds.size === 0}
              onClick={handleSave}
              className="gap-1.5"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Save My Modules
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
