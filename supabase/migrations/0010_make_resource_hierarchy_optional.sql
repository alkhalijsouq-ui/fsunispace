-- 0010_make_resource_hierarchy_optional.sql
-- Allow academic_year_id, semester_id, and module_id to be nullable on resources
-- so students can upload resources by Filière + Category even if modules are not yet populated.

ALTER TABLE public.resources
  ALTER COLUMN academic_year_id DROP NOT NULL,
  ALTER COLUMN semester_id DROP NOT NULL,
  ALTER COLUMN module_id DROP NOT NULL;
