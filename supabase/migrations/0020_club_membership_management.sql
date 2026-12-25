-- 0020_club_membership_management.sql
-- Club membership RLS:
-- 1. Club creator (owner) can approve/reject pending applications and assign/revoke manager (moderator) role.
-- 2. Club managers (owner or moderator) can remove members.

DROP POLICY IF EXISTS "Club owners can update member status and roles" ON public.club_members;
CREATE POLICY "Club owners can update member status and roles" ON public.club_members
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.clubs c
      WHERE c.id = club_id AND c.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can leave or managers can remove members" ON public.club_members;
CREATE POLICY "Users can leave or managers can remove members" ON public.club_members
  FOR DELETE USING (
    auth.uid() = user_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.clubs c
      WHERE c.id = club_id AND c.created_by = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.club_members cm
      WHERE cm.club_id = club_id
        AND cm.user_id = auth.uid()
        AND cm.status = 'approved'
        AND cm.club_role IN ('owner', 'moderator')
    )
  );
