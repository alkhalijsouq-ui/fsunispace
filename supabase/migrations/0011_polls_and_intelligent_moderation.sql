-- 0011_polls_and_intelligent_moderation.sql
-- Academic Polls and Intelligent Content Moderation Evaluations

-- 1. Academic Polls
CREATE TABLE public.polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL UNIQUE REFERENCES public.posts(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  description TEXT,
  allow_multiple BOOLEAN NOT NULL DEFAULT false,
  allow_vote_change BOOLEAN NOT NULL DEFAULT true,
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  is_closed BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.poll_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0,
  votes_count INT NOT NULL DEFAULT 0
);

CREATE TABLE public.poll_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (poll_id, option_id, user_id)
);

-- 2. Intelligent Moderation Evaluations
CREATE TABLE public.moderation_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment', 'poll')),
  target_id UUID,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content_snapshot TEXT NOT NULL,
  classification TEXT NOT NULL CHECK (classification IN ('academic', 'needs_context', 'off_topic', 'promotional', 'harmful')),
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.850,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'clarification_needed', 'blocked', 'quarantined')),
  explanation TEXT NOT NULL,
  signals JSONB NOT NULL DEFAULT '{}'::jsonb,
  language_detected TEXT DEFAULT 'mixed',
  reviewed_by UUID REFERENCES public.profiles(id),
  review_decision TEXT CHECK (review_decision IN ('approved', 'rejected', 'violation_confirmed', 'dismissed')),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_evaluations ENABLE ROW LEVEL SECURITY;

-- Polls RLS
CREATE POLICY "Authenticated users view polls" ON public.polls
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authors can close own polls" ON public.polls
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id AND p.author_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users view poll options" ON public.poll_options
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users view own poll votes or non-anonymous" ON public.poll_votes
  FOR SELECT USING (
    auth.uid() = user_id OR EXISTS (
      SELECT 1 FROM public.polls pl WHERE pl.id = poll_id AND pl.is_anonymous = false
    )
  );

CREATE POLICY "Active students can vote" ON public.poll_votes
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_active_student());

CREATE POLICY "Active students can change own vote" ON public.poll_votes
  FOR DELETE USING (auth.uid() = user_id AND public.is_active_student());

-- Moderation Evaluations RLS (Admin only for full queue; authors never see internal detection rules)
CREATE POLICY "Admins manage moderation evaluations" ON public.moderation_evaluations
  FOR ALL USING (public.is_admin());

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.polls,
  public.poll_options,
  public.poll_votes,
  public.moderation_evaluations
TO authenticated;

-- Indexes
CREATE INDEX idx_polls_post ON public.polls(post_id);
CREATE INDEX idx_poll_options_poll ON public.poll_options(poll_id, position);
CREATE INDEX idx_poll_votes_poll_user ON public.poll_votes(poll_id, user_id);
CREATE INDEX idx_mod_eval_classification ON public.moderation_evaluations(classification, decision, created_at DESC);
CREATE INDEX idx_mod_eval_author ON public.moderation_evaluations(author_id, created_at DESC);
