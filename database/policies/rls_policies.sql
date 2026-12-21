-- NEXO ONE V1.0 — Row-Level Security (RLS) Policy Templates
-- Enforce strict tenant isolation per organization_id and least-privilege RBAC.

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE digital_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper predicates (map to Supabase Auth JWT claims / staff_roles table in production)
CREATE OR REPLACE FUNCTION is_member_of_org(target_org_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = target_org_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION is_nexo_staff()
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') IN (
    'super_admin', 'admin', 'sales_executive', 'account_manager',
    'project_manager', 'support_agent', 'finance_officer'
  ), false);
$$;

-- Tenant-scoped SELECT policies
CREATE POLICY org_select ON organizations
  FOR SELECT USING (is_member_of_org(id) OR is_nexo_staff());

CREATE POLICY orders_select ON orders
  FOR SELECT USING (is_member_of_org(organization_id) OR is_nexo_staff());

CREATE POLICY subscriptions_select ON subscriptions
  FOR SELECT USING (is_member_of_org(organization_id) OR is_nexo_staff());

CREATE POLICY assets_select ON digital_assets
  FOR SELECT USING (is_member_of_org(organization_id) OR is_nexo_staff());

CREATE POLICY assets_modify ON digital_assets
  FOR ALL USING (is_member_of_org(organization_id) OR is_nexo_staff())
  WITH CHECK (is_member_of_org(organization_id) OR is_nexo_staff());

CREATE POLICY projects_select ON projects
  FOR SELECT USING (is_member_of_org(organization_id) OR is_nexo_staff());

CREATE POLICY tickets_select ON support_tickets
  FOR SELECT USING (is_member_of_org(organization_id) OR is_nexo_staff());

-- Partner isolation
CREATE POLICY partners_self_select ON partners
  FOR SELECT USING (user_id = auth.uid() OR is_nexo_staff());

CREATE POLICY commissions_self_select ON commissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM partners p
      WHERE p.id = commissions.partner_id AND p.user_id = auth.uid()
    ) OR is_nexo_staff()
  );

-- Audit logs: append-only from server service role, readable only by Admin/Super Admin
CREATE POLICY audit_admin_read ON audit_logs
  FOR SELECT USING (
    COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') IN ('super_admin', 'admin'), false)
  );
