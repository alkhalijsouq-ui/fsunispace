import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const MAX_MODULES_PER_SEMESTER = 7;

const CreateAssignmentSchema = z.object({
  academicSession: z.string().min(4).max(20),
  filiereIds: z.array(z.string().uuid()).min(1),
  modules: z
    .array(
      z.object({
        moduleId: z.string().uuid(),
        semesterId: z.string().uuid(),
        semesterOrder: z.number().int().min(1).max(6),
        isRepeated: z.boolean().default(false),
      })
    )
    .min(1),
  confirm: z.boolean().default(true),
});

const UpdateStatusSchema = z.object({
  assignmentId: z.string().uuid(),
  status: z.enum([
    "in_progress",
    "validated",
    "not_validated",
    "awaiting_results",
    "rattrapage_required",
    "rattrapage_passed",
    "rattrapage_failed",
    "not_yet_started",
  ]),
  grade: z.number().min(0).max(20).nullable().optional(),
  validationSession: z.enum(["regular", "rattrapage"]).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const yearIdParam = searchParams.get("yearId");

  const { data: years } = await supabase
    .from("student_academic_years")
    .select("id, academic_session, is_current, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const activeYear =
    years?.find((y) => (yearIdParam ? y.id === yearIdParam : y.is_current)) ??
    years?.[0] ??
    null;

  let assignments: unknown[] = [];
  let selectedProgrammes: unknown[] = [];

  if (activeYear) {
    const [{ data: assignData }, { data: progData }] = await Promise.all([
      supabase
        .from("student_module_assignments")
        .select(
          "id, module_id, semester_id, semester_order, status, grade, validation_session, is_repeated, source, is_confirmed, notes, updated_at, modules(id, code, name), semesters(id, name, semester_order)"
        )
        .eq("user_id", user.id)
        .eq("student_academic_year_id", activeYear.id)
        .order("semester_order", { ascending: true }),
      supabase
        .from("student_selected_programmes")
        .select("filiere_id, filieres(id, code, name)")
        .eq("user_id", user.id)
        .eq("student_academic_year_id", activeYear.id),
    ]);
    assignments = assignData ?? [];
    selectedProgrammes = progData ?? [];
  }

  return NextResponse.json({
    years: years ?? [],
    activeYear,
    selectedProgrammes,
    assignments,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = CreateAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid assignment data. Select at least one filière and one module." },
      { status: 400 }
    );
  }

  const { academicSession, filiereIds, modules, confirm } = parsed.data;

  // Enforce maximum 7 modules per semester independently
  const countsBySemester = new Map<number, number>();
  for (const m of modules) {
    countsBySemester.set(
      m.semesterOrder,
      (countsBySemester.get(m.semesterOrder) ?? 0) + 1
    );
  }
  for (const [semOrder, count] of countsBySemester.entries()) {
    if (count > MAX_MODULES_PER_SEMESTER) {
      return NextResponse.json(
        {
          error: `Maximum ${MAX_MODULES_PER_SEMESTER} modules allowed per semester. You selected ${count} modules for Semestre ${semOrder}.`,
        },
        { status: 400 }
      );
    }
  }

  await supabase
    .from("student_academic_years")
    .update({ is_current: false })
    .eq("user_id", user.id);

  const { data: yearRow, error: yearError } = await supabase
    .from("student_academic_years")
    .upsert(
      {
        user_id: user.id,
        academic_session: academicSession.trim(),
        is_current: true,
      },
      { onConflict: "user_id,academic_session" }
    )
    .select("id")
    .single();

  if (yearError || !yearRow) {
    return NextResponse.json(
      { error: yearError?.message ?? "Failed to save academic year" },
      { status: 500 }
    );
  }

  // Save multi-filière selection
  const progRows = filiereIds.map((fid) => ({
    user_id: user.id,
    student_academic_year_id: yearRow.id,
    filiere_id: fid,
  }));

  await supabase
    .from("student_selected_programmes")
    .upsert(progRows, { onConflict: "student_academic_year_id,filiere_id" });

  // Save individual module assignments
  const modRows = modules.map((m) => ({
    user_id: user.id,
    student_academic_year_id: yearRow.id,
    module_id: m.moduleId,
    semester_id: m.semesterId,
    semester_order: m.semesterOrder,
    is_repeated: m.isRepeated,
    source: "student_declared" as const,
    is_confirmed: confirm,
  }));

  const { error: assignError } = await supabase
    .from("student_module_assignments")
    .upsert(modRows, { onConflict: "student_academic_year_id,module_id" });

  if (assignError) {
    return NextResponse.json({ error: assignError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, yearId: yearRow.id });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = UpdateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status update" }, { status: 400 });
  }

  const { assignmentId, status, grade, validationSession, notes } = parsed.data;

  const { error } = await supabase
    .from("student_module_assignments")
    .update({
      status,
      grade: grade ?? null,
      validation_session: validationSession ?? null,
      notes: notes ?? null,
      source: "student_declared",
      updated_at: new Date().toISOString(),
    })
    .eq("id", assignmentId)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const assignmentId = searchParams.get("id");
  if (!assignmentId) {
    return NextResponse.json({ error: "Missing assignment id" }, { status: 400 });
  }

  const { error } = await supabase
    .from("student_module_assignments")
    .delete()
    .eq("id", assignmentId)
    .eq("user_id", user.id)
    .eq("is_confirmed", false);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
