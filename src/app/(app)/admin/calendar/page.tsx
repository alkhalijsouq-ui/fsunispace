"use client";

import { useState, useEffect, useCallback } from "react";
import { Calendar, Layers, Plus, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SemesterPeriod {
  id: string;
  academic_session: string;
  semester_order: number;
  semester_name: string;
  start_date: string;
  end_date: string;
  status: "upcoming" | "active" | "completed";
}

export default function AdminCalendarPage() {
  const [academicSession, setAcademicSession] = useState("2026-2027");
  const [semesterOrder, setSemesterOrder] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<"upcoming" | "active" | "completed">("upcoming");
  const [periods, setPeriods] = useState<SemesterPeriod[]>([]);
  const [saving, setSaving] = useState(false);

  // Shared curriculum group
  const [groupName, setGroupName] = useState("");
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const [{ data: periodData }, { data: groupData }] = await Promise.all([
      supabase
        .from("academic_semester_periods")
        .select("*")
        .order("academic_session", { ascending: false })
        .order("semester_order", { ascending: true }),
      supabase.from("curriculum_groups").select("id, name").order("name"),
    ]);
    setPeriods((periodData as SemesterPeriod[]) ?? []);
    setGroups(groupData ?? []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) return;
    setSaving(true);
    const supabase = createClient();
    await supabase.from("academic_semester_periods").upsert(
      {
        academic_session: academicSession.trim(),
        semester_order: semesterOrder,
        semester_name: `Semestre ${semesterOrder}`,
        start_date: startDate,
        end_date: endDate,
        status,
      },
      { onConflict: "academic_session,semester_order" }
    );
    setSaving(false);
    loadData();
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const supabase = createClient();
    await supabase.from("curriculum_groups").insert({ name: groupName.trim() });
    setGroupName("");
    loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Calendar className="h-6 w-6 text-primary" />
          Academic Calendar &amp; Shared Curricula
        </h1>
        <p className="text-sm text-foreground-secondary mt-1">
          Configure S1–S6 start/end dates per academic year and manage shared
          curriculum groups.
        </p>
      </div>

      {/* Semester Calendar Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configure Semester Period</CardTitle>
          <CardDescription>
            Calendar periods control institutional semester timelines without altering
            student module assignments.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSavePeriod} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <Input
              required
              value={academicSession}
              onChange={(e) => setAcademicSession(e.target.value)}
              placeholder="2026-2027"
            />
            <select
              value={semesterOrder}
              onChange={(e) => setSemesterOrder(Number(e.target.value))}
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  Semestre {n}
                </option>
              ))}
            </select>
            <Input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <div className="flex gap-2">
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "upcoming" | "active" | "completed")
                }
                className="h-10 rounded-lg border border-border bg-surface px-2 text-xs flex-1"
              >
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </form>

          {periods.length > 0 && (
            <div className="space-y-2 pt-2">
              {periods.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border text-sm"
                >
                  <div>
                    <span className="font-semibold">
                      {p.academic_session} — {p.semester_name}
                    </span>
                    <span className="text-xs text-foreground-secondary ml-3">
                      {p.start_date} → {p.end_date}
                    </span>
                  </div>
                  <Badge
                    variant={
                      p.status === "active"
                        ? "success"
                        : p.status === "completed"
                          ? "outline"
                          : "default"
                    }
                    className="capitalize"
                  >
                    {p.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shared Curriculum Groups */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            Shared Curriculum Groups
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleCreateGroup} className="flex gap-2 max-w-md">
            <Input
              placeholder="Group name (e.g. Physique-Chimie Foundation)"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
            <Button type="submit" className="gap-1 shrink-0">
              <Plus className="h-4 w-4" />
              Create
            </Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <Badge key={g.id} variant="outline">
                {g.name}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
