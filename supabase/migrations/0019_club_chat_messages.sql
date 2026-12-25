-- 0019_club_chat_messages.sql
-- Club Chat (text messages and audio messages only) + club-audio storage bucket

CREATE TABLE public.club_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL CHECK (message_type IN ('text', 'audio')),
  content TEXT,
  audio_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.club_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users view club messages" ON public.club_messages
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Active students send club messages" ON public.club_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_active_student());

CREATE POLICY "Senders or admins delete club messages" ON public.club_messages
  FOR DELETE USING (auth.uid() = sender_id OR public.is_admin());

GRANT SELECT, INSERT, DELETE ON public.club_messages TO authenticated;
CREATE INDEX idx_club_messages_club_created ON public.club_messages(club_id, created_at ASC);

-- Audio storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'club-audio',
  'club-audio',
  false,
  10485760, -- 10 MB
  ARRAY['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/wav']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users read club-audio" ON storage.objects;
CREATE POLICY "Authenticated users read club-audio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'club-audio' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users upload club-audio" ON storage.objects;
CREATE POLICY "Authenticated users upload club-audio"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'club-audio' AND auth.role() = 'authenticated');
