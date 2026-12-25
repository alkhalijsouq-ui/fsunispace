import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SaveConfigSchema = z.object({
  academicSession: z.string().min(4).max(20),
  filiereIds: z.array(z.string().uuid()).min(1),
  semesters: z.array(z.number().int().min(1).max(6)).min(1),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: activeYear } = await supabase
    .from("student_academic_years")
    .select("id, academic_session, saved_semesters")
    .eq("user_id", user.id)
    .eq("is_current", true)
    .maybeSingle();

  if (!activeYear) {
    return NextResponse.json({
      academicSession: "2026-2027",
      filieres: [],
      semesters: [],
    });
  }

  const { data: progs } = await supabase
    .from("student_selected_programmes")
    .select("filiere_id, filieres(id, code, name)")
    .eq("user_id", user.id)
    .eq("student_academic_year_id", activeYear.id);

  return NextResponse.json({
    yearId: activeYear.id,
    academicSession: activeYear.academic_session,
    semesters: activeYear.saved_semesters ?? [],
    filieres: (progs ?? []).map((p: { filieres: unknown }) => p.filieres).filter(Boolean),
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
  const parsed = SaveConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Select an academic year, at least one filière, and at least one semester." },
      { status: 400 }
    );
  }

  const { academicSession, filiereIds, semesters } = parsed.data;
  const sortedSemesters = Array.from(new Set(semesters)).sort((a, b) => a - b);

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
        saved_semesters: sortedSemesters,
        is_current: true,
      },
      { onConflict: "user_id,academic_session" }
    )
    .select("id")
    .single();

  if (yearError || !yearRow) {
    return NextResponse.json(
      { error: yearError?.message ?? "Failed to save academic configuration" },
      { status: 500 }
    );
  }

  // Replace selected programmes for this academic year (preserves historical years & module assignments)
  await supabase
    .from("student_selected_programmes")
    .delete()
    .eq("user_id", user.id)
    .eq("student_academic_year_id", yearRow.id);

  const progRows = filiereIds.map((fid) => ({
    user_id: user.id,
    student_academic_year_id: yearRow.id,
    filiere_id: fid,
  }));

  const { error: progError } = await supabase
    .from("student_selected_programmes")
    .insert(progRows);

  if (progError) {
    return NextResponse.json({ error: progError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, yearId: yearRow.id });
}
