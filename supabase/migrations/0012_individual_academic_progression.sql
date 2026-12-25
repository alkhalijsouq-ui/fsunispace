-- 0012_individual_academic_progression.sql
-- Individual Academic Progression: student_academic_years & student_module_assignments

CREATE TABLE public.student_academic_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  academic_session TEXT NOT NULL, -- e.g. '2026-2027'
  is_current BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, academic_session)
);

CREATE TABLE public.student_module_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_academic_year_id UUID NOT NULL REFERENCES public.student_academic_years(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (
    status IN (
      'in_progress',
      'validated',
      'not_validated',
      'awaiting_results',
      'rattrapage_required',
      'rattrapage_passed',
      'rattrapage_failed',
      'not_yet_started'
    )
  ),
  grade NUMERIC(5,2) CHECK (grade >= 0 AND grade <= 20),
  validation_session TEXT CHECK (validation_session IN ('regular', 'rattrapage')),
  is_repeated BOOLEAN NOT NULL DEFAULT false,
  source TEXT NOT NULL DEFAULT 'student_declared' CHECK (
    source IN ('student_declared', 'admin_verified', 'official_import')
  ),
  is_confirmed BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_academic_year_id, module_id)
);

-- Enable RLS
ALTER TABLE public.student_academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_module_assignments ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users manage own academic years" ON public.student_academic_years
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins view all academic years" ON public.student_academic_years
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Users view own module assignments" ON public.student_module_assignments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users insert own student_declared assignments" ON public.student_module_assignments
  FOR INSERT WITH CHECK (auth.uid() = user_id AND source = 'student_declared');

CREATE POLICY "Users update own student_declared assignments" ON public.student_module_assignments
  FOR UPDATE USING (auth.uid() = user_id AND source = 'student_declared')
  WITH CHECK (auth.uid() = user_id AND source = 'student_declared');

CREATE POLICY "Users delete own unconfirmed assignments" ON public.student_module_assignments
  FOR DELETE USING (auth.uid() = user_id AND is_confirmed = false);

CREATE POLICY "Admins manage all module assignments" ON public.student_module_assignments
  FOR ALL USING (public.is_admin());

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.student_academic_years,
  public.student_module_assignments
TO authenticated;

-- Indexes
CREATE INDEX idx_student_acad_years_user ON public.student_academic_years(user_id, is_current);
CREATE INDEX idx_student_mod_assign_user_year ON public.student_module_assignments(user_id, student_academic_year_id);
CREATE INDEX idx_student_mod_assign_status ON public.student_module_assignments(user_id, status);
