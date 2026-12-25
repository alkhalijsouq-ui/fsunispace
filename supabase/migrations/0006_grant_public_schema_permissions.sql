-- 0006_grant_public_schema_permissions.sql
-- Grant schema and table permissions to anon and authenticated roles.
-- Row Level Security (RLS) policies on each table still enforce all access rules.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Publicly readable academic structure & categories (needed on /auth/register before login)
GRANT SELECT ON
  public.faculties,
  public.filieres,
  public.academic_years,
  public.semesters,
  public.modules,
  public.resource_categories,
  public.post_categories
TO anon, authenticated;

-- Authenticated users can interact with tables (subject to RLS policies)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
