-- NEXO ONE V1.1 — Partner Network, Ledger, Service Delivery, Suppliers & Profitability Migration
-- Blueprint for future PostgreSQL / Supabase deployment.

CREATE TABLE IF NOT EXISTS partner_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  legal_name TEXT,
  entity_type TEXT NOT NULL,
  partner_types TEXT[] NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  province TEXT,
  service_area TEXT,
  skills TEXT[] DEFAULT '{}',
  level TEXT NOT NULL DEFAULT 'Registered',
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'internal_delivery')),
  approval_status TEXT NOT NULL DEFAULT 'pending',
  referral_code TEXT UNIQUE NOT NULL,
  pending_balance_vnd BIGINT NOT NULL DEFAULT 0,
  available_balance_vnd BIGINT NOT NULL DEFAULT 0 CHECK (available_balance_vnd >= 0),
  reserved_balance_vnd BIGINT NOT NULL DEFAULT 0 CHECK (reserved_balance_vnd >= 0),
  paid_balance_vnd BIGINT NOT NULL DEFAULT 0,
  reversed_balance_vnd BIGINT NOT NULL DEFAULT 0,
  adjustment_balance_vnd BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS partner_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  applicant_name TEXT NOT NULL,
  email TEXT NOT NULL,
  requested_types TEXT[] NOT NULL,
  approved_types TEXT[] DEFAULT '{}',
  application_status TEXT NOT NULL,
  internal_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS partner_stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES partner_profiles(id),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  brand_color TEXT DEFAULT '#155EEF',
  published BOOLEAN NOT NULL DEFAULT false,
  visits INTEGER NOT NULL DEFAULT 0,
  revenue_vnd BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lead_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  partner_id UUID NOT NULL REFERENCES partner_profiles(id),
  sales_model TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  tax_id TEXT,
  company_name TEXT,
  website TEXT,
  protection_until TIMESTAMPTZ NOT NULL,
  registration_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category_key TEXT NOT NULL,
  base_type TEXT NOT NULL CHECK (base_type IN ('net_revenue', 'gross_profit', 'fixed')),
  new_rate NUMERIC(6,2) NOT NULL,
  renewal_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
  min_gross_margin_pct NUMERIC(5,2) NOT NULL DEFAULT 15,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Immutable append-only partner ledger
CREATE TABLE IF NOT EXISTS partner_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code TEXT UNIQUE NOT NULL,
  partner_id UUID NOT NULL REFERENCES partner_profiles(id),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  entry_type TEXT NOT NULL,
  amount_vnd BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'VND',
  reference TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id),
  label TEXT NOT NULL,
  percentage NUMERIC(5,2) NOT NULL,
  due_date DATE NOT NULL,
  expected_amount_vnd BIGINT NOT NULL,
  received_amount_vnd BIGINT NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL,
  transaction_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS renewal_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  subscription_id UUID NOT NULL REFERENCES subscriptions(id),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  cycle_months INTEGER NOT NULL,
  base_price_vnd BIGINT NOT NULL,
  supplier_cost_vnd BIGINT NOT NULL,
  total_amount_vnd BIGINT NOT NULL,
  gross_profit_vnd BIGINT NOT NULL,
  payment_status TEXT NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS service_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  project_id UUID REFERENCES projects(id),
  title TEXT NOT NULL,
  required_skills TEXT[] DEFAULT '{}',
  budget_min_vnd BIGINT NOT NULL,
  budget_max_vnd BIGINT NOT NULL,
  deadline DATE,
  job_status TEXT NOT NULL,
  selected_partner_id UUID REFERENCES partner_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  project_id UUID REFERENCES projects(id),
  partner_id UUID NOT NULL REFERENCES partner_profiles(id),
  title TEXT NOT NULL,
  agreed_cost_vnd BIGINT NOT NULL,
  work_order_status TEXT NOT NULL,
  settlement_ledger_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  supplier_type TEXT NOT NULL,
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_backup BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  project_id UUID REFERENCES projects(id),
  expected_cost_vnd BIGINT NOT NULL,
  actual_cost_vnd BIGINT NOT NULL,
  po_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS project_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id),
  category TEXT NOT NULL,
  description TEXT,
  estimated_cost_vnd BIGINT NOT NULL,
  actual_cost_vnd BIGINT NOT NULL,
  source_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
