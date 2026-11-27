

-- 1. Helper functions to get current user's organization_id and role safely
CREATE OR REPLACE FUNCTION public.get_my_org_id()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS VARCHAR
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- 2. Enable Row Level Security on all 6 tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- 3. Organizations policies
CREATE POLICY "Users can view their own organization"
  ON public.organizations
  FOR SELECT
  USING (id = public.get_my_org_id());

-- 4. Profiles policies
CREATE POLICY "Users can view profiles in their organization"
  ON public.profiles
  FOR SELECT
  USING (organization_id = public.get_my_org_id());

CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 5. Venues policies (scoped by organization_id)
CREATE POLICY "Users can view venues in their organization"
  ON public.venues
  FOR SELECT
  USING (organization_id = public.get_my_org_id());

CREATE POLICY "Admins and staff can manage venues in their organization"
  ON public.venues
  FOR ALL
  USING (
    organization_id = public.get_my_org_id()
    AND public.get_my_role() IN ('admin', 'staff')
  )
  WITH CHECK (
    organization_id = public.get_my_org_id()
    AND public.get_my_role() IN ('admin', 'staff')
  );

-- 6. Children policies (scoped via venue -> organization, plus parent ownership)
CREATE POLICY "Org members can view children in their organization"
  ON public.children
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.venues v
      WHERE v.id = children.venue_id
        AND v.organization_id = public.get_my_org_id()
    )
    AND (
      public.get_my_role() IN ('admin', 'staff')
      OR parent_id = auth.uid()
    )
  );

CREATE POLICY "Admins and staff can manage children in their organization"
  ON public.children
  FOR ALL
  USING (
    public.get_my_role() IN ('admin', 'staff')
    AND EXISTS (
      SELECT 1
      FROM public.venues v
      WHERE v.id = children.venue_id
        AND v.organization_id = public.get_my_org_id()
    )
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'staff')
    AND EXISTS (
      SELECT 1
      FROM public.venues v
      WHERE v.id = children.venue_id
        AND v.organization_id = public.get_my_org_id()
    )
  );

-- 7. Attendance policies (scoped via child -> venue -> organization)
CREATE POLICY "Users can view attendance in their organization"
  ON public.attendance
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.children c
      JOIN public.venues v ON v.id = c.venue_id
      WHERE c.id = attendance.child_id
        AND v.organization_id = public.get_my_org_id()
        AND (
          public.get_my_role() IN ('admin', 'staff')
          OR c.parent_id = auth.uid()
        )
    )
  );

CREATE POLICY "Admins and staff can manage attendance in their organization"
  ON public.attendance
  FOR ALL
  USING (
    public.get_my_role() IN ('admin', 'staff')
    AND EXISTS (
      SELECT 1
      FROM public.children c
      JOIN public.venues v ON v.id = c.venue_id
      WHERE c.id = attendance.child_id
        AND v.organization_id = public.get_my_org_id()
    )
  )
  WITH CHECK (
    public.get_my_role() IN ('admin', 'staff')
    AND EXISTS (
      SELECT 1
      FROM public.children c
      JOIN public.venues v ON v.id = c.venue_id
      WHERE c.id = attendance.child_id
        AND v.organization_id = public.get_my_org_id()
    )
  );

-- 8. Posts policies (kidz-zone within org venue, or private-feed for author/target family/staff/admin)
CREATE POLICY "Users can view allowed posts in their organization"
  ON public.posts
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.venues v
      WHERE v.id = posts.venue_id
        AND v.organization_id = public.get_my_org_id()
    )
    AND (
      public.get_my_role() IN ('admin', 'staff')
      OR author_id = auth.uid()
      OR (type = 'kidz-zone')
      OR (type = 'private-feed' AND target_family_id = auth.uid())
    )
  );

CREATE POLICY "Authenticated org members can create posts in their organization"
  ON public.posts
  FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.venues v
      WHERE v.id = posts.venue_id
        AND v.organization_id = public.get_my_org_id()
    )
  );
