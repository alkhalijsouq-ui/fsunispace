"use client";

import { useState, useEffect, useCallback } from "react";
import {
  GraduationCap,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Loader2,
  BookOpen,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ModuleItem {
  id: string;
  code: string;
  name: string;
  teaching_hours: number | null;
  ects: number | null;
}

interface SemesterItem {
  id: string;
  name: string;
  semester_order: number;
  modules: ModuleItem[];
}

interface ProgrammeItem {
  id: string;
  code: string;
  name: string;
  department: string | null;
  is_active: boolean;
}

export default function AdminAcademicStructurePage() {
  const [programmes, setProgrammes] = useState<ProgrammeItem[]>([]);
  const [selectedFiliere, setSelectedFiliere] = useState<ProgrammeItem | null>(null);
  const [semesters, setSemesters] = useState<SemesterItem[]>([]);
  const [selectedSemester, setSelectedSemester] = useState<SemesterItem | null>(null);
  const [loading, setLoading] = useState(true);

  // Add/Edit Filière
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newDept, setNewDept] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  // Define Semesters count (1-6)
  const [semesterCount, setSemesterCount] = useState(2);

  // Add Module
  const [modCode, setModCode] = useState("");
  const [modName, setModName] = useState("");
  const [modHours, setModHours] = useState("");
  const [modEcts, setModEcts] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const showToast = (type: "error" | "success", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadProgrammes = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("filieres")
      .select("id, code, name, department, is_active")
      .eq("is_archived", false)
      .order("code");
    if (error) showToast("error", error.message);
    setProgrammes((data as ProgrammeItem[]) ?? []);
    setLoading(false);
  }, []);

  const loadSemesters = useCallback(async (filiereId: string) => {
    const supabase = createClient();
    const { data } = await supabase
      .from("academic_years")
      .select("id, year_order, semesters(id, name, semester_order, modules(id, code, name, teaching_hours, ects))")
      .eq("filiere_id", filiereId)
      .order("year_order");

    const allSem = (data ?? []).flatMap(
      (y: { semesters: SemesterItem[] }) => y.semesters ?? []
    );
    allSem.sort((a, b) => a.semester_order - b.semester_order);
    setSemesters(allSem);
    setSemesterCount(allSem.length || 2);
    if (allSem.length > 0) {
      setSelectedSemester((prev) =>
        prev ? allSem.find((s) => s.id === prev.id) ?? allSem[0] : allSem[0]
      );
    } else {
      setSelectedSemester(null);
    }
  }, []);

  useEffect(() => {
    loadProgrammes();
  }, [loadProgrammes]);

  useEffect(() => {
    if (selectedFiliere) {
      loadSemesters(selectedFiliere.id);
    } else {
      setSemesters([]);
      setSelectedSemester(null);
    }
  }, [selectedFiliere, loadSemesters]);

  const handleAddFiliere = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    setSaving(true);
    const supabase = createClient();
    const { data: fac, error: facErr } = await supabase
      .from("faculties")
      .select("id")
      .eq("code", "FSM")
      .single();

    if (facErr || !fac) {
      setSaving(false);
      showToast("error", facErr?.message ?? "FSM faculty not found");
      return;
    }

    const { error: insErr } = await supabase.from("filieres").upsert(
      {
        faculty_id: fac.id,
        code: newCode.trim().toUpperCase(),
        name: newName.trim(),
        department: newDept.trim() || null,
        is_active: true,
        is_archived: false,
      },
      { onConflict: "faculty_id,code" }
    );

    setSaving(false);
    if (insErr) {
      showToast("error", insErr.message);
      return;
    }
    showToast("success", "Filière added.");
    setNewCode("");
    setNewName("");
    setNewDept("");
    loadProgrammes();
  };

  const handleSaveEditFiliere = async (id: string) => {
    if (!editName.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from("filieres").update({ name: editName.trim() }).eq("id", id);
    if (error) {
      showToast("error", error.message);
      return;
    }
    showToast("success", "Filière updated.");
    setEditingId(null);
    loadProgrammes();
  };

  const handleDeleteFiliere = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("filieres").delete().eq("id", id);
    if (error) {
      showToast("error", error.message);
      return;
    }
    showToast("success", "Filière removed.");
    if (selectedFiliere?.id === id) setSelectedFiliere(null);
    loadProgrammes();
  };

  const handleDefineSemesters = async () => {
    if (!selectedFiliere) return;
    setSaving(true);
    const supabase = createClient();

    for (let order = 1; order <= semesterCount; order++) {
      const yearOrder = Math.ceil(order / 2);
      const { data: yr } = await supabase
        .from("academic_years")
        .upsert(
          {
            filiere_id: selectedFiliere.id,
            name: `${yearOrder}${yearOrder === 1 ? "ère" : "ème"} Année`,
            year_order: yearOrder,
          },
          { onConflict: "filiere_id,year_order" }
        )
        .select("id")
        .single();

      if (yr) {
        await supabase.from("semesters").upsert(
          {
            academic_year_id: yr.id,
            name: `Semestre ${order}`,
            semester_order: order,
          },
          { onConflict: "academic_year_id,semester_order" }
        );
      }
    }

    setSaving(false);
    loadSemesters(selectedFiliere.id);
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSemester || !modCode.trim() || !modName.trim()) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("modules").insert({
      semester_id: selectedSemester.id,
      code: modCode.trim().toUpperCase(),
      name: modName.trim(),
      original_name: modName.trim(),
      teaching_hours: modHours ? Number(modHours) : null,
      ects: modEcts ? Number(modEcts) : null,
      verification_status: "verified",
    });
    setSaving(false);
    if (error) {
      showToast("error", error.message);
      return;
    }
    showToast("success", "Module added.");
    setModCode("");
    setModName("");
    setModHours("");
    setModEcts("");
    if (selectedFiliere) loadSemesters(selectedFiliere.id);
  };

  const handleDeleteModule = async (moduleId: string) => {
    const supabase = createClient();
    await supabase.from("modules").delete().eq("id", moduleId);
    if (selectedFiliere) loadSemesters(selectedFiliere.id);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${
            toast.type === "error"
              ? "bg-danger text-white border-danger"
              : "bg-success text-white border-success"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-primary" />
          Academic Structure Manager
        </h1>
        <p className="text-sm text-foreground-secondary mt-1">
          Add, edit, or remove filières, define how many semesters each has, and manage
          modules per semester.
        </p>
      </div>

      {/* 1. Add Filière */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-1.5">
            <Plus className="h-4 w-4 text-primary" />
            Add Filière
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddFiliere} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Input
              required
              placeholder="Code (e.g. GINF)"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
            />
            <Input
              required
              placeholder="Filière Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="sm:col-span-2"
            />
            <div className="flex gap-2">
              <Input
                placeholder="Department"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
              />
              <Button type="submit" disabled={saving}>
                Add
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Filières List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Filières ({programmes.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[520px] overflow-y-auto">
            {loading ? (
              <div className="h-32 rounded-xl bg-surface-muted animate-pulse" />
            ) : (
              programmes.map((prog) => {
                const isSelected = selectedFiliere?.id === prog.id;
                return (
                  <div
                    key={prog.id}
                    className={`p-3 rounded-xl border text-sm space-y-2 ${
                      isSelected ? "border-primary bg-primary/5" : "border-border bg-surface"
                    }`}
                  >
                    {editingId === prog.id ? (
                      <div className="flex gap-1.5">
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="h-8 text-xs"
                        />
                        <Button
                          size="sm"
                          onClick={() => handleSaveEditFiliere(prog.id)}
                          className="h-8 px-2"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedFiliere(prog)}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <span className="font-semibold block truncate">
                            {prog.code} — {prog.name}
                          </span>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(prog.id);
                              setEditName(prog.name);
                            }}
                            className="p-1 text-foreground-secondary hover:text-primary cursor-pointer"
                            title="Edit name"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFiliere(prog.id)}
                            className="p-1 text-foreground-secondary hover:text-danger cursor-pointer"
                            title="Remove filière"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* 3. Semesters & Modules for Selected Filière */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              {selectedFiliere
                ? `${selectedFiliere.code} — Semesters & Modules`
                : "Select a Filière"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {!selectedFiliere ? (
              <p className="text-sm text-foreground-secondary">
                Click any filière on the left to configure its semesters and modules.
              </p>
            ) : (
              <>
                {/* Define Number of Semesters */}
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-background border border-border">
                  <label className="text-xs font-medium text-foreground-secondary">
                    Number of Semesters:
                  </label>
                  <select
                    value={semesterCount}
                    onChange={(e) => setSemesterCount(Number(e.target.value))}
                    className="h-9 rounded-lg border border-border bg-surface px-3 text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} Semester{n > 1 ? "s" : ""} (S1–S{n})
                      </option>
                    ))}
                  </select>
                  <Button size="sm" onClick={handleDefineSemesters} disabled={saving}>
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Apply Semesters
                  </Button>
                </div>

                {/* Semester Tabs */}
                {semesters.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {semesters.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSemester(s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          selectedSemester?.id === s.id
                            ? "bg-primary text-white border-primary"
                            : "bg-surface text-foreground border-border"
                        }`}
                      >
                        {s.name} ({s.modules?.length ?? 0})
                      </button>
                    ))}
                  </div>
                )}

                {/* Add Module to Selected Semester */}
                {selectedSemester && (
                  <div className="space-y-4">
                    <form
                      onSubmit={handleAddModule}
                      className="grid grid-cols-1 sm:grid-cols-5 gap-2"
                    >
                      <Input
                        required
                        placeholder="Code (M111)"
                        value={modCode}
                        onChange={(e) => setModCode(e.target.value)}
                      />
                      <Input
                        required
                        placeholder="Module Name"
                        value={modName}
                        onChange={(e) => setModName(e.target.value)}
                        className="sm:col-span-2"
                      />
                      <Input
                        type="number"
                        placeholder="Hours"
                        value={modHours}
                        onChange={(e) => setModHours(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="ECTS"
                          value={modEcts}
                          onChange={(e) => setModEcts(e.target.value)}
                        />
                        <Button type="submit" size="sm" disabled={saving}>
                          Add
                        </Button>
                      </div>
                    </form>

                    <div className="space-y-2">
                      {(selectedSemester.modules ?? []).length === 0 ? (
                        <p className="text-xs text-foreground-secondary">
                          No modules in {selectedSemester.name} yet.
                        </p>
                      ) : (
                        selectedSemester.modules.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between p-2.5 rounded-lg border border-border text-sm"
                          >
                            <div className="flex items-center gap-2">
                              <Badge variant="outline">{m.code}</Badge>
                              <span className="font-medium">{m.name}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteModule(m.id)}
                              className="p-1 text-foreground-secondary hover:text-danger cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
