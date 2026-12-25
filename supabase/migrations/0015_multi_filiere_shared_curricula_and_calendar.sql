-- 0015_multi_filiere_shared_curricula_and_calendar.sql
-- Multi-filière selection, shared curriculum groups, academic semester calendar,
-- and 7-module-per-semester enforcement.

-- 1. Student Selected Programmes (multi-filière support)
CREATE TABLE public.student_selected_programmes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_academic_year_id UUID NOT NULL REFERENCES public.student_academic_years(id) ON DELETE CASCADE,
  filiere_id UUID NOT NULL REFERENCES public.filieres(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_academic_year_id, filiere_id)
);

-- 2. Shared Curriculum Groups (configurable by admins)
CREATE TABLE public.curriculum_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.curriculum_group_programmes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.curriculum_groups(id) ON DELETE CASCADE,
  filiere_id UUID NOT NULL REFERENCES public.filieres(id) ON DELETE CASCADE,
  semester_order INT NOT NULL CHECK (semester_order BETWEEN 1 AND 6),
  UNIQUE (group_id, filiere_id, semester_order)
);

-- 3. Academic Semester Calendar (admin-configured S1-S6 dates per academic year)
CREATE TABLE public.academic_semester_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_session TEXT NOT NULL, -- e.g. '2026-2027'
  semester_order INT NOT NULL CHECK (semester_order BETWEEN 1 AND 6),
  semester_name TEXT NOT NULL, -- e.g. 'Semestre 1'
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed')),
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (academic_session, semester_order),
  CHECK (end_date >= start_date)
);

-- 4. Track semester_order on student_module_assignments for 7-module-per-semester enforcement
ALTER TABLE public.student_module_assignments
  ADD COLUMN IF NOT EXISTS semester_order INT CHECK (semester_order BETWEEN 1 AND 6);

-- 5. Enable RLS
ALTER TABLE public.student_selected_programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_group_programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_semester_periods ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users manage own selected programmes" ON public.student_selected_programmes
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins view all selected programmes" ON public.student_selected_programmes
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Anyone authenticated views curriculum groups" ON public.curriculum_groups
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins manage curriculum groups" ON public.curriculum_groups
  FOR ALL USING (public.is_admin());

CREATE POLICY "Anyone authenticated views curriculum group programmes" ON public.curriculum_group_programmes
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins manage curriculum group programmes" ON public.curriculum_group_programmes
  FOR ALL USING (public.is_admin());

CREATE POLICY "Anyone authenticated views semester periods" ON public.academic_semester_periods
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins manage semester periods" ON public.academic_semester_periods
  FOR ALL USING (public.is_admin());

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.student_selected_programmes,
  public.curriculum_groups,
  public.curriculum_group_programmes,
  public.academic_semester_periods
TO authenticated;

-- Indexes
CREATE INDEX idx_student_sel_prog_year ON public.student_selected_programmes(student_academic_year_id);
CREATE INDEX idx_curr_group_prog ON public.curriculum_group_programmes(filiere_id, semester_order);
CREATE INDEX idx_acad_sem_periods_session ON public.academic_semester_periods(academic_session, semester_order);
