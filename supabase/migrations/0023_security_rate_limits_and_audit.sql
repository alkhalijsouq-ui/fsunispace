-- 1. Distributed Rate Limiting Table & Atomic RPC (Serverless-safe on Supabase Free)
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
-- No direct public/authenticated access to rate_limits; only via SECURITY DEFINER RPC
REVOKE ALL ON public.rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER
)
RETURNS TABLE(allowed BOOLEAN, remaining INTEGER, retry_after INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_count INTEGER;
  v_window_start TIMESTAMPTZ;
  v_elapsed INTEGER;
BEGIN
  INSERT INTO public.rate_limits (key, count, window_start)
  VALUES (p_key, 1, v_now)
  ON CONFLICT (key) DO UPDATE
  SET
    count = CASE
      WHEN EXTRACT(EPOCH FROM (v_now - public.rate_limits.window_start)) >= p_window_seconds THEN 1
      ELSE public.rate_limits.count + 1
    END,
    window_start = CASE
      WHEN EXTRACT(EPOCH FROM (v_now - public.rate_limits.window_start)) >= p_window_seconds THEN v_now
      ELSE public.rate_limits.window_start
    END
  RETURNING public.rate_limits.count, public.rate_limits.window_start
  INTO v_count, v_window_start;

  v_elapsed := GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_window_start)))::INTEGER);

  IF v_count > p_limit THEN
    RETURN QUERY SELECT false, 0, GREATEST(1, p_window_seconds - v_elapsed);
  ELSE
    RETURN QUERY SELECT true, GREATEST(0, p_limit - v_count), 0;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) TO authenticated, anon;

-- 2. Security Events & Audit Trail
CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'high', 'critical')),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ip_address TEXT,
  target_type TEXT,
  target_id TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON public.security_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_type ON public.security_events(event_type);

ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'security_events' AND policyname = 'security_events_admin_read'
  ) THEN
    CREATE POLICY security_events_admin_read ON public.security_events
      FOR SELECT TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid() AND (p.role = 'admin' OR p.is_owner = true)
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'security_events' AND policyname = 'security_events_insert_auth'
  ) THEN
    CREATE POLICY security_events_insert_auth ON public.security_events
      FOR INSERT TO authenticated
      WITH CHECK (actor_id IS NULL OR actor_id = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT ON public.security_events TO authenticated;

-- 3. Prevent non-owner/non-admin privilege escalation on profiles
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_is_owner BOOLEAN := false;
  v_actor_is_admin BOOLEAN := false;
BEGIN
  -- Allow service_role / postgres migrations
  IF current_setting('role', true) IN ('service_role', 'postgres') OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(is_owner, false), (role = 'admin')
  INTO v_actor_is_owner, v_actor_is_admin
  FROM public.profiles
  WHERE id = auth.uid();

  IF NEW.is_owner IS DISTINCT FROM OLD.is_owner THEN
    RAISE EXCEPTION 'Only database owner can modify is_owner';
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role AND NOT v_actor_is_owner THEN
    RAISE EXCEPTION 'Only platform owner can change user roles';
  END IF;

  IF NEW.is_suspended IS DISTINCT FROM OLD.is_suspended AND NOT (v_actor_is_admin OR v_actor_is_owner) THEN
    RAISE EXCEPTION 'Only administrators can change suspension status';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();
