-- 0013_fsm_academic_catalogue_schema.sql
-- Extend filieres and modules with department, programme_type, source_url,
-- verification_status, completeness_status, teaching_hours, and ects.

ALTER TABLE public.filieres
  ADD COLUMN IF NOT EXISTS programme_type TEXT NOT NULL DEFAULT 'licence' CHECK (programme_type IN ('licence', 'excellence')),
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS completeness_status TEXT NOT NULL DEFAULT 'incomplete' CHECK (completeness_status IN ('complete', 'incomplete')),
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified')),
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS original_name TEXT,
  ADD COLUMN IF NOT EXISTS teaching_hours INT,
  ADD COLUMN IF NOT EXISTS ects INT,
  ADD COLUMN IF NOT EXISTS source_url TEXT,
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified')),
  ADD COLUMN IF NOT EXISTS notes TEXT;
