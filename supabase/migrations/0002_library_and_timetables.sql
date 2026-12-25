-- 0002_library_and_timetables.sql
-- Academic Library (with SHA-256 duplicate detection & FTS) and Timetables (with versioning)

CREATE TABLE public.resource_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.resource_categories (name, slug, is_default) VALUES
  ('Cours', 'cours', true),
  ('TD', 'td', true),
  ('TP', 'tp', true),
  ('Past Exams', 'past-exams', true)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE public.resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  file_hash TEXT NOT NULL, -- SHA-256 hex digest for duplicate detection
  filiere_id UUID NOT NULL REFERENCES public.filieres(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.resource_categories(id),
  professor_name TEXT,
  document_academic_year TEXT, -- e.g. '2024-2025'
  uploader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  verification_status TEXT NOT NULL DEFAULT 'community' CHECK (verification_status IN ('community', 'verified', 'under_review', 'removed')),
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ,
  download_count INT NOT NULL DEFAULT 0,
  search_vector TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('french', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(professor_name, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.resource_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  file_path TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  file_hash TEXT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (resource_id, version_number)
);

CREATE TABLE public.resource_bookmarks (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, resource_id)
);

CREATE TABLE public.resource_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Timetables
CREATE TABLE public.timetables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filiere_id UUID NOT NULL REFERENCES public.filieres(id) ON DELETE CASCADE,
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  group_section TEXT NOT NULL DEFAULT 'All',
  academic_session TEXT NOT NULL, -- e.g. '2025-2026'
  is_official BOOLEAN NOT NULL DEFAULT false,
  current_version_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (filiere_id, academic_year_id, semester_id, group_section, academic_session)
);

CREATE TABLE public.timetable_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timetable_id UUID NOT NULL REFERENCES public.timetables(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
  is_official BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (timetable_id, version_number)
);

ALTER TABLE public.timetables
  ADD CONSTRAINT fk_timetables_current_version
  FOREIGN KEY (current_version_id) REFERENCES public.timetable_versions(id) ON DELETE SET NULL;

CREATE TABLE public.timetable_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timetable_id UUID NOT NULL REFERENCES public.timetables(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_reports ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view resource categories" ON public.resource_categories FOR SELECT USING (true);
CREATE POLICY "Admins manage resource categories" ON public.resource_categories FOR ALL USING (public.is_admin());

CREATE POLICY "Authenticated users view non-removed resources" ON public.resources
  FOR SELECT USING (auth.role() = 'authenticated' AND verification_status != 'removed');

CREATE POLICY "Active students can upload resources" ON public.resources
  FOR INSERT WITH CHECK (auth.uid() = uploader_id AND public.is_active_student() AND verification_status = 'community');

CREATE POLICY "Uploaders can update own unverified resources" ON public.resources
  FOR UPDATE USING (auth.uid() = uploader_id AND verification_status = 'community')
  WITH CHECK (verification_status = 'community');

CREATE POLICY "Admins manage all resources" ON public.resources
  FOR ALL USING (public.is_admin());

CREATE POLICY "Authenticated users view resource versions" ON public.resource_versions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users manage own bookmarks" ON public.resource_bookmarks
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can report resources" ON public.resource_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins manage resource reports" ON public.resource_reports
  FOR ALL USING (public.is_admin());

-- Timetables RLS
CREATE POLICY "Authenticated users view timetables" ON public.timetables
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins manage timetables" ON public.timetables
  FOR ALL USING (public.is_admin());

CREATE POLICY "Authenticated users view timetable versions" ON public.timetable_versions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Active students can submit unverified timetable versions" ON public.timetable_versions
  FOR INSERT WITH CHECK (
    auth.uid() = uploaded_by
    AND public.is_active_student()
    AND is_official = false
    AND status = 'pending'
  );

CREATE POLICY "Admins manage timetable versions" ON public.timetable_versions
  FOR ALL USING (public.is_admin());

CREATE POLICY "Users can report timetables" ON public.timetable_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

-- Indexes
CREATE INDEX idx_resources_module ON public.resources(module_id);
CREATE INDEX idx_resources_hash ON public.resources(file_hash);
CREATE INDEX idx_resources_search ON public.resources USING GIN(search_vector);
CREATE INDEX idx_resources_created ON public.resources(created_at DESC);
CREATE INDEX idx_timetables_lookup ON public.timetables(filiere_id, academic_year_id, semester_id);
