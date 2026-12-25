-- 0003_community_and_clubs.sql
-- Community feed, nested comments, reactions, bookmarks, and Clubs

CREATE TABLE public.post_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.post_categories (name, slug) VALUES
  ('General Discussion', 'general'),
  ('Mathematics', 'mathematics'),
  ('Physics', 'physics'),
  ('Chemistry', 'chemistry'),
  ('Biology', 'biology'),
  ('Computer Science', 'computer-science'),
  ('Study Advice', 'study-advice'),
  ('Exams', 'exams'),
  ('University Life', 'university-life'),
  ('Announcements', 'announcements'),
  ('Questions', 'questions')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.post_categories(id) ON DELETE SET NULL,
  module_id UUID REFERENCES public.modules(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  link_url TEXT,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  moderation_status TEXT NOT NULL DEFAULT 'published' CHECK (moderation_status IN ('published', 'pending_review', 'blocked', 'removed')),
  upvotes_count INT NOT NULL DEFAULT 0,
  downvotes_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  search_vector TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('french', coalesce(title, '') || ' ' || coalesce(content, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.post_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  moderation_status TEXT NOT NULL DEFAULT 'published' CHECK (moderation_status IN ('published', 'pending_review', 'blocked', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment')),
  target_id UUID NOT NULL,
  value SMALLINT NOT NULL CHECK (value IN (1, -1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_type, target_id)
);

CREATE TABLE public.post_bookmarks (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);

-- Clubs
CREATE TABLE public.clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  logo_url TEXT,
  cover_url TEXT,
  membership_type TEXT NOT NULL DEFAULT 'open' CHECK (membership_type IN ('open', 'approval')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'archived')),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.club_members (
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  club_role TEXT NOT NULL DEFAULT 'member' CHECK (club_role IN ('member', 'moderator', 'owner')),
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, user_id)
);

CREATE TABLE public.club_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  is_announcement BOOLEAN NOT NULL DEFAULT false,
  moderation_status TEXT NOT NULL DEFAULT 'published' CHECK (moderation_status IN ('published', 'pending_review', 'blocked', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.club_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.post_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_events ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view post categories" ON public.post_categories FOR SELECT USING (true);
CREATE POLICY "Admins manage post categories" ON public.post_categories FOR ALL USING (public.is_admin());

CREATE POLICY "Authenticated users view published posts" ON public.posts
  FOR SELECT USING (auth.role() = 'authenticated' AND (moderation_status = 'published' OR author_id = auth.uid() OR public.is_admin()));

CREATE POLICY "Active students can create posts" ON public.posts
  FOR INSERT WITH CHECK (auth.uid() = author_id AND public.is_active_student());

CREATE POLICY "Authors can update own posts" ON public.posts
  FOR UPDATE USING (auth.uid() = author_id AND public.is_active_student());

CREATE POLICY "Authors or admins can delete posts" ON public.posts
  FOR DELETE USING (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Authenticated users view attachments" ON public.post_attachments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Active students insert attachments" ON public.post_attachments
  FOR INSERT WITH CHECK (public.is_active_student());

CREATE POLICY "Authenticated users view published comments" ON public.comments
  FOR SELECT USING (auth.role() = 'authenticated' AND (moderation_status = 'published' OR author_id = auth.uid() OR public.is_admin()));

CREATE POLICY "Active students can comment" ON public.comments
  FOR INSERT WITH CHECK (auth.uid() = author_id AND public.is_active_student());

CREATE POLICY "Authors can update own comments" ON public.comments
  FOR UPDATE USING (auth.uid() = author_id AND public.is_active_student());

CREATE POLICY "Authors or admins can delete comments" ON public.comments
  FOR DELETE USING (auth.uid() = author_id OR public.is_admin());

CREATE POLICY "Authenticated users view reactions" ON public.reactions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Active students manage own reactions" ON public.reactions
  FOR ALL USING (auth.uid() = user_id AND public.is_active_student());

CREATE POLICY "Users manage own post bookmarks" ON public.post_bookmarks
  FOR ALL USING (auth.uid() = user_id);

-- Clubs RLS
CREATE POLICY "Authenticated users view active clubs" ON public.clubs
  FOR SELECT USING (auth.role() = 'authenticated' AND (status = 'active' OR created_by = auth.uid() OR public.is_admin()));

CREATE POLICY "Active students can create clubs" ON public.clubs
  FOR INSERT WITH CHECK (auth.uid() = created_by AND public.is_active_student());

CREATE POLICY "Club owners or admins update clubs" ON public.clubs
  FOR UPDATE USING (created_by = auth.uid() OR public.is_admin());

CREATE POLICY "Authenticated users view club members" ON public.club_members
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Active students can join clubs" ON public.club_members
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_active_student());

CREATE POLICY "Users can leave clubs" ON public.club_members
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Authenticated users view published club posts" ON public.club_posts
  FOR SELECT USING (auth.role() = 'authenticated' AND (moderation_status = 'published' OR author_id = auth.uid() OR public.is_admin()));

CREATE POLICY "Active club members can post" ON public.club_posts
  FOR INSERT WITH CHECK (auth.uid() = author_id AND public.is_active_student());

CREATE POLICY "Authenticated users view club events" ON public.club_events
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Active club owners/admins create events" ON public.club_events
  FOR INSERT WITH CHECK (auth.uid() = created_by AND public.is_active_student());

-- Indexes
CREATE INDEX idx_posts_category ON public.posts(category_id);
CREATE INDEX idx_posts_created ON public.posts(created_at DESC);
CREATE INDEX idx_posts_search ON public.posts USING GIN(search_vector);
CREATE INDEX idx_comments_post ON public.comments(post_id);
CREATE INDEX idx_reactions_target ON public.reactions(target_type, target_id);
CREATE INDEX idx_club_posts_club ON public.club_posts(club_id, created_at DESC);
