-- 0009_create_storage_buckets.sql
-- Create all required Supabase Storage buckets and RLS policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'academic-resources',
    'academic-resources',
    false,
    73400320, -- 70 MB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg',
      'image/webp'
    ]
  ),
  (
    'timetables',
    'timetables',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'post-attachments',
    'post-attachments',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'avatars',
    'avatars',
    true,
    5242880, -- 5 MB
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE
  SET file_size_limit = EXCLUDED.file_size_limit;

-- Storage RLS Policies
-- 1. Authenticated users can read academic-resources, timetables, and post-attachments
DROP POLICY IF EXISTS "Authenticated users read academic-resources" ON storage.objects;
CREATE POLICY "Authenticated users read academic-resources"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'academic-resources' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users read timetables" ON storage.objects;
CREATE POLICY "Authenticated users read timetables"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'timetables' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users read post-attachments" ON storage.objects;
CREATE POLICY "Authenticated users read post-attachments"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'post-attachments' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
CREATE POLICY "Anyone can view avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

-- 2. Authenticated users can upload to their own folder (bucket/user_id/...)
DROP POLICY IF EXISTS "Authenticated users upload academic-resources" ON storage.objects;
CREATE POLICY "Authenticated users upload academic-resources"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'academic-resources' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users upload timetables" ON storage.objects;
CREATE POLICY "Authenticated users upload timetables"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'timetables' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users upload post-attachments" ON storage.objects;
CREATE POLICY "Authenticated users upload post-attachments"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'post-attachments' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');
