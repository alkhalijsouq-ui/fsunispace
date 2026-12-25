-- 0018_allow_uploader_delete_and_external_links.sql
-- 1. Allow uploaders to delete their own resources
-- 2. Allow external_url on resources (for link-only resources) and make file_path/file_size/file_hash optional

ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS external_url TEXT,
  ALTER COLUMN file_path DROP NOT NULL,
  ALTER COLUMN file_size DROP NOT NULL,
  ALTER COLUMN file_hash DROP NOT NULL;

DROP POLICY IF EXISTS "Uploaders can delete own resources" ON public.resources;
CREATE POLICY "Uploaders can delete own resources" ON public.resources
  FOR DELETE USING (auth.uid() = uploader_id OR public.is_admin());
