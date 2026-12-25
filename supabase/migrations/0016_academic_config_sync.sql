-- 0016_academic_config_sync.sql
-- Store saved_semesters (e.g. [1, 3]) on student_academic_years so Profile
-- is the single source of truth for Academic Year + Filières + Semesters.

ALTER TABLE public.student_academic_years
  ADD COLUMN IF NOT EXISTS saved_semesters INT[] NOT NULL DEFAULT '{}';
