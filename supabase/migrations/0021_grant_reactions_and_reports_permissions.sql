-- Grant permissions on reactions and moderation_reports for authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reactions TO authenticated;
GRANT SELECT, INSERT ON public.moderation_reports TO authenticated;
GRANT UPDATE (upvotes_count, downvotes_count) ON public.posts TO authenticated;

-- Ensure RLS is enabled and policies exist for reactions
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reactions' AND policyname = 'reactions_select_all'
  ) THEN
    CREATE POLICY reactions_select_all ON public.reactions
      FOR SELECT TO authenticated USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reactions' AND policyname = 'reactions_insert_own'
  ) THEN
    CREATE POLICY reactions_insert_own ON public.reactions
      FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reactions' AND policyname = 'reactions_update_own'
  ) THEN
    CREATE POLICY reactions_update_own ON public.reactions
      FOR UPDATE TO authenticated USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reactions' AND policyname = 'reactions_delete_own'
  ) THEN
    CREATE POLICY reactions_delete_own ON public.reactions
      FOR DELETE TO authenticated USING (auth.uid() = user_id);
  END IF;
END $$;
