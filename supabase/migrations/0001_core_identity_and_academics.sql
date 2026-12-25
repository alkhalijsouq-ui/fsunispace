-- 0001_core_identity_and_academics.sql
-- Core identity, academic hierarchy, roles, and RLS for FS-ESPACE (Faculté des Sciences de Meknès)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Faculties (extensible for future faculties, initially FSM)
CREATE TABLE public.faculties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL DEFAULT 'Meknès',
  country TEXT NOT NULL DEFAULT 'Morocco',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.faculties (name, code, city, country)
VALUES ('Faculté des Sciences de Meknès', 'FSM', 'Meknès', 'Morocco')
ON CONFLICT (code) DO NOTHING;

-- 2. Academic Hierarchy
CREATE TABLE public.filieres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id UUID NOT NULL REFERENCES public.faculties(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (faculty_id, code)
);

CREATE TABLE public.academic_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filiere_id UUID NOT NULL REFERENCES public.filieres(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g. '1ère Année', '2ème Année', '3ème Année'
  year_order INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (filiere_id, year_order)
);

CREATE TABLE public.semesters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g. 'S1', 'S2'
  semester_order INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (academic_year_id, semester_order)
);

CREATE TABLE public.modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (semester_id, code)
);

-- 3. Profiles & Roles (strictly 'student' or 'admin'; owner is a protected flag)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  is_owner BOOLEAN NOT NULL DEFAULT false,
  is_suspended BOOLEAN NOT NULL DEFAULT false,
  suspended_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.academic_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  faculty_id UUID REFERENCES public.faculties(id),
  filiere_id UUID REFERENCES public.filieres(id),
  academic_year_id UUID REFERENCES public.academic_years(id),
  semester_id UUID REFERENCES public.semesters(id),
  group_section TEXT,
  show_academic_context BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  email_notifications BOOLEAN NOT NULL DEFAULT true,
  in_app_notifications BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.student_module_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  grade NUMERIC(5,2) CHECK (grade >= 0 AND grade <= 20),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('validated', 'not_validated', 'in_progress')),
  source TEXT NOT NULL DEFAULT 'student_entered' CHECK (source IN ('official_admin', 'student_entered', 'admin_import')),
  academic_session TEXT, -- e.g. '2025-2026'
  verified_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, module_id, academic_session)
);

-- 4. Admin Access Requests & Audit Logs
CREATE TABLE public.admin_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Helper Functions for RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_owner = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_student()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_suspended = false
  );
$$;

-- 6. Auto-create profile on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role, is_owner)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'student',
    false
  );

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id);

  INSERT INTO public.academic_profiles (user_id, faculty_id)
  VALUES (
    NEW.id,
    (SELECT id FROM public.faculties WHERE code = 'FSM' LIMIT 1)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Enable RLS
ALTER TABLE public.faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.filieres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_module_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read for academic structure
CREATE POLICY "Anyone can view faculties" ON public.faculties FOR SELECT USING (true);
CREATE POLICY "Anyone can view filieres" ON public.filieres FOR SELECT USING (true);
CREATE POLICY "Anyone can view academic_years" ON public.academic_years FOR SELECT USING (true);
CREATE POLICY "Anyone can view semesters" ON public.semesters FOR SELECT USING (true);
CREATE POLICY "Anyone can view modules" ON public.modules FOR SELECT USING (true);

-- Only admins can manage academic structure
CREATE POLICY "Admins manage filieres" ON public.filieres FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage academic_years" ON public.academic_years FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage semesters" ON public.semesters FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage modules" ON public.modules FOR ALL USING (public.is_admin());

-- Profiles RLS
CREATE POLICY "Authenticated users can view profiles" ON public.profiles
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can update own profile (not role or owner)" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
    AND is_owner = (SELECT is_owner FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Owner can update any profile role" ON public.profiles
  FOR UPDATE USING (public.is_owner());

-- Academic profiles RLS
CREATE POLICY "Users can view public academic profiles or own" ON public.academic_profiles
  FOR SELECT USING (show_academic_context = true OR auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can update own academic profile" ON public.academic_profiles
  FOR ALL USING (auth.uid() = user_id);

-- User preferences RLS
CREATE POLICY "Users manage own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Student module results RLS
CREATE POLICY "Users view own results" ON public.student_module_results
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Students manage own student_entered results" ON public.student_module_results
  FOR ALL USING (auth.uid() = user_id AND source = 'student_entered')
  WITH CHECK (auth.uid() = user_id AND source = 'student_entered');

CREATE POLICY "Admins manage official results" ON public.student_module_results
  FOR ALL USING (public.is_admin());

-- Admin access requests RLS
CREATE POLICY "Users view own admin requests" ON public.admin_access_requests
  FOR SELECT USING (auth.uid() = user_id OR public.is_owner());

CREATE POLICY "Students can create admin access request" ON public.admin_access_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Owner can update admin access requests" ON public.admin_access_requests
  FOR UPDATE USING (public.is_owner());

-- Audit logs RLS
CREATE POLICY "Admins can view audit logs" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Server/Admins can insert audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() = actor_id OR public.is_admin());

-- Indexes
CREATE INDEX idx_filieres_faculty ON public.filieres(faculty_id);
CREATE INDEX idx_academic_years_filiere ON public.academic_years(filiere_id);
CREATE INDEX idx_semesters_year ON public.semesters(academic_year_id);
CREATE INDEX idx_modules_semester ON public.modules(semester_id);
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);
