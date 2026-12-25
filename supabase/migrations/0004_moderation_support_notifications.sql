-- 0004_moderation_support_notifications.sql
-- Moderation subsystem (account health, 3-strike system, appeals), Support tickets, Donations, Notifications

-- 1. Account Health & Strikes
CREATE TABLE public.account_health (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  health_score INT NOT NULL DEFAULT 100 CHECK (health_score >= 0 AND health_score <= 100),
  strikes_count INT NOT NULL DEFAULT 0 CHECK (strikes_count >= 0),
  status TEXT NOT NULL DEFAULT 'healthy' CHECK (status IN ('healthy', 'warning', 'at_risk', 'critical', 'suspended')),
  last_violation_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.init_account_health()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.account_health (user_id, health_score, strikes_count, status)
  VALUES (NEW.id, 100, 0, 'healthy')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_created_health ON public.profiles;
CREATE TRIGGER on_profile_created_health
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.init_account_health();

CREATE TABLE public.account_strikes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'moderate', 'serious', 'critical')),
  health_deduction INT NOT NULL,
  reason TEXT NOT NULL,
  issued_by UUID NOT NULL REFERENCES public.profiles(id),
  case_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Moderation Reports, Cases, Actions, Appeals
CREATE TABLE public.moderation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment', 'club_post', 'resource', 'user')),
  target_id UUID NOT NULL,
  target_author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('harassment', 'hate_speech', 'threats', 'spam', 'sexual_content', 'privacy_violation', 'fraud', 'impersonation', 'other')),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'confirmed', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reporter_id, target_type, target_id) -- Prevent duplicate reports from same user
);

CREATE TABLE public.moderation_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  target_author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  risk_level TEXT NOT NULL DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  automated_reason TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'confirmed', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.moderation_appeals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  strike_id UUID REFERENCES public.account_strikes(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.profiles(id),
  admin_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Support Tickets
CREATE TABLE public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('technical', 'account', 'resource_removal', 'academic_correction', 'special_request', 'admin_access', 'general')),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_for_student', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_staff_reply BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Voluntary Donations
CREATE TABLE public.donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'MAD',
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  payment_provider TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.account_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_strikes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users view own account health" ON public.account_health
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users view own strikes" ON public.account_strikes
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can submit reports" ON public.moderation_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins manage reports" ON public.moderation_reports
  FOR ALL USING (public.is_admin());

CREATE POLICY "Admins manage moderation cases" ON public.moderation_cases
  FOR ALL USING (public.is_admin());

CREATE POLICY "Users view and create own appeals" ON public.moderation_appeals
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can submit appeals" ON public.moderation_appeals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update appeals" ON public.moderation_appeals
  FOR UPDATE USING (public.is_admin());

-- Support Tickets RLS
CREATE POLICY "Users view own tickets" ON public.support_tickets
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users create own tickets" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update tickets" ON public.support_tickets
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "Users view messages of own tickets" ON public.ticket_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id AND (t.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Users reply to own tickets" ON public.ticket_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND (
      public.is_admin() OR EXISTS (
        SELECT 1 FROM public.support_tickets t
        WHERE t.id = ticket_id AND t.user_id = auth.uid()
      )
    )
  );

-- Donations RLS
CREATE POLICY "Users view own donations or public non-anonymous" ON public.donations
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin() OR (is_anonymous = false AND status = 'completed'));

-- Notifications RLS
CREATE POLICY "Users manage own notifications" ON public.notifications
  FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_support_tickets_user ON public.support_tickets(user_id, created_at DESC);
CREATE INDEX idx_moderation_reports_status ON public.moderation_reports(status, created_at DESC);
CREATE INDEX idx_moderation_cases_status ON public.moderation_cases(status, risk_level);
