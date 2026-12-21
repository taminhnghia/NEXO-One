-- NEXO ONE V1.0 — Production PostgreSQL Schema Blueprint
-- Intended for Supabase / PostgreSQL deployment when exiting Demo Mode.
-- All multi-tenant customer records are scoped by organization_id.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Organizations (Tenants)
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tax_code TEXT,
  industry TEXT NOT NULL,
  size TEXT NOT NULL CHECK (size IN ('individual', 'startup', 'sme', 'enterprise', 'group')),
  employee_count INTEGER NOT NULL DEFAULT 1,
  branch_count INTEGER NOT NULL DEFAULT 1,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  owner_user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Organization Memberships (RBAC)
CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  org_role TEXT NOT NULL CHECK (org_role IN ('owner', 'admin', 'finance', 'marketing', 'it', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

-- Catalog Categories & Products
CREATE TABLE IF NOT EXISTS service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category_id UUID NOT NULL REFERENCES service_categories(id),
  name TEXT NOT NULL,
  service_type TEXT NOT NULL,
  short_description TEXT,
  base_price_vnd BIGINT NOT NULL CHECK (base_price_vnd >= 0),
  billing_cycle TEXT NOT NULL,
  dynamic_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  plans JSONB NOT NULL DEFAULT '[]'::jsonb,
  addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_service_type ON products(service_type);

-- Quotations & Orders (Integer VND amounts; tax & totals verified server-side)
CREATE TABLE IF NOT EXISTS quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  organization_id UUID REFERENCES organizations(id),
  title TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  items JSONB NOT NULL,
  subtotal_vnd BIGINT NOT NULL CHECK (subtotal_vnd >= 0),
  discount_vnd BIGINT NOT NULL DEFAULT 0 CHECK (discount_vnd >= 0),
  tax_vnd BIGINT NOT NULL DEFAULT 0 CHECK (tax_vnd >= 0),
  total_vnd BIGINT NOT NULL CHECK (total_vnd >= 0),
  quote_status TEXT NOT NULL CHECK (quote_status IN ('draft', 'sent', 'accepted', 'rejected', 'expired', 'converted')),
  notes TEXT,
  valid_until DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  company_name TEXT,
  tax_code TEXT,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  order_status TEXT NOT NULL CHECK (order_status IN ('draft', 'pending_payment', 'paid', 'provisioning', 'in_progress', 'awaiting_customer', 'completed', 'cancelled', 'refund_requested', 'refunded')),
  currency TEXT NOT NULL DEFAULT 'VND',
  subtotal_vnd BIGINT NOT NULL CHECK (subtotal_vnd >= 0),
  discount_vnd BIGINT NOT NULL DEFAULT 0 CHECK (discount_vnd >= 0),
  tax_vnd BIGINT NOT NULL DEFAULT 0 CHECK (tax_vnd >= 0),
  total_vnd BIGINT NOT NULL CHECK (total_vnd >= 0),
  coupon_code TEXT,
  partner_referral_code TEXT,
  items JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_org ON orders(organization_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);

-- Subscriptions & Digital Assets
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  order_id UUID REFERENCES orders(id),
  product_id UUID REFERENCES products(id),
  service_name TEXT NOT NULL,
  service_type TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  billing_cycle TEXT NOT NULL,
  renewal_price_vnd BIGINT NOT NULL CHECK (renewal_price_vnd >= 0),
  auto_renewal_consent BOOLEAN NOT NULL DEFAULT false,
  start_date DATE NOT NULL,
  next_billing_date DATE NOT NULL,
  sub_status TEXT NOT NULL CHECK (sub_status IN ('active', 'expiring_soon', 'past_due', 'cancelled', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS digital_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  asset_type TEXT NOT NULL,
  name TEXT NOT NULL,
  identifier TEXT,
  provider TEXT,
  renewal_cost_vnd BIGINT NOT NULL DEFAULT 0,
  renewal_date DATE,
  auto_renew BOOLEAN NOT NULL DEFAULT false,
  owner_email TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assets_org ON digital_assets(organization_id);
CREATE INDEX IF NOT EXISTS idx_assets_renewal ON digital_assets(renewal_date);

-- Projects, Tasks, Marketing & Support Tickets
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  order_id UUID REFERENCES orders(id),
  title TEXT NOT NULL,
  stage TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  owner_name TEXT,
  approvals JSONB NOT NULL DEFAULT '[]'::jsonb,
  comments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id),
  subject TEXT NOT NULL,
  department TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  ticket_status TEXT NOT NULL,
  sla_due_at TIMESTAMPTZ NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
  rating_comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Partners & Idempotent Commissions
CREATE TABLE IF NOT EXISTS partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  user_id UUID,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  partner_type TEXT NOT NULL,
  level TEXT NOT NULL,
  referral_code TEXT UNIQUE NOT NULL,
  commission_rate NUMERIC(5,2) NOT NULL CHECK (commission_rate BETWEEN 0 AND 50),
  available_balance_vnd BIGINT NOT NULL DEFAULT 0,
  pending_balance_vnd BIGINT NOT NULL DEFAULT 0,
  paid_balance_vnd BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  partner_id UUID NOT NULL REFERENCES partners(id),
  order_id UUID NOT NULL REFERENCES orders(id),
  order_amount_vnd BIGINT NOT NULL,
  rate NUMERIC(5,2) NOT NULL,
  commission_amount_vnd BIGINT NOT NULL,
  commission_type TEXT NOT NULL CHECK (commission_type IN ('first_purchase', 'recurring', 'fixed')),
  commission_status TEXT NOT NULL CHECK (commission_status IN ('Pending', 'Approved', 'Available', 'Paid', 'Reversed', 'Cancelled')),
  rule_key TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-Only Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
