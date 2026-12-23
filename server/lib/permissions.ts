export type BusinessRole =
  | 'super_admin'
  | 'system_admin'
  | 'business_manager'
  | 'sales_manager'
  | 'sales_staff'
  | 'customer_support'
  | 'technical_staff'
  | 'finance'
  | 'content_editor'
  | 'partner'
  | 'affiliate'
  | 'business_customer'
  | 'individual_customer'
  | 'guest';

export type Permission =
  | 'leads:read_all'
  | 'leads:write'
  | 'quotes:read_all'
  | 'quotes:read_own'
  | 'quotes:create'
  | 'quotes:approve'
  | 'orders:read_all'
  | 'orders:read_own'
  | 'orders:create'
  | 'orders:manage_status'
  | 'orders:manage_payment'
  | 'tickets:read_all'
  | 'tickets:read_own'
  | 'tickets:create'
  | 'tickets:reply_staff'
  | 'pricing:read_public'
  | 'pricing:manage'
  | 'audit:read'
  | 'system:readiness'
  | 'analytics:read'
  | 'analytics:read_global'
  | 'automation:manage'
  | 'automation:replay'
  | 'exports:read'
  | 'cms:publish'
  | 'data_quality:read'
  | 'partners:manage'
  | 'referrals:verify'
  | 'PAYMENT_VIEW'
  | 'PAYMENT_CREATE'
  | 'PAYMENT_RECONCILE'
  | 'PAYMENT_APPROVE'
  | 'REFUND_REQUEST'
  | 'REFUND_APPROVE'
  | 'FINANCE_EXPORT'
  | 'BANK_ACCOUNT_MANAGE'
  | 'PROVIDER_CONFIGURE'
  | 'CREDIT_APPROVE'
  | 'JOURNAL_ADJUST';

const STAFF_ROLES: BusinessRole[] = [
  'super_admin',
  'system_admin',
  'business_manager',
  'sales_manager',
  'sales_staff',
  'customer_support',
  'technical_staff',
  'finance',
  'content_editor',
];

const ROLE_PERMISSIONS: Record<BusinessRole, ReadonlySet<Permission>> = {
  super_admin: new Set<Permission>([
    'leads:read_all',
    'leads:write',
    'quotes:read_all',
    'quotes:read_own',
    'quotes:create',
    'quotes:approve',
    'orders:read_all',
    'orders:read_own',
    'orders:create',
    'orders:manage_status',
    'orders:manage_payment',
    'tickets:read_all',
    'tickets:read_own',
    'tickets:create',
    'tickets:reply_staff',
    'pricing:read_public',
    'pricing:manage',
    'audit:read',
    'system:readiness',
    'analytics:read',
    'analytics:read_global',
    'automation:manage',
    'automation:replay',
    'exports:read',
    'cms:publish',
    'data_quality:read',
    'partners:manage',
    'referrals:verify',
    'PAYMENT_VIEW',
    'PAYMENT_CREATE',
    'PAYMENT_RECONCILE',
    'PAYMENT_APPROVE',
    'REFUND_REQUEST',
    'REFUND_APPROVE',
    'FINANCE_EXPORT',
    'BANK_ACCOUNT_MANAGE',
    'PROVIDER_CONFIGURE',
    'CREDIT_APPROVE',
    'JOURNAL_ADJUST',
  ]),
  system_admin: new Set<Permission>([
    'leads:read_all',
    'leads:write',
    'quotes:read_all',
    'quotes:read_own',
    'quotes:create',
    'quotes:approve',
    'orders:read_all',
    'orders:read_own',
    'orders:create',
    'orders:manage_status',
    'tickets:read_all',
    'tickets:read_own',
    'tickets:create',
    'tickets:reply_staff',
    'pricing:read_public',
    'pricing:manage',
    'audit:read',
    'system:readiness',
    'analytics:read',
    'analytics:read_global',
    'automation:manage',
    'automation:replay',
    'exports:read',
    'data_quality:read',
    'partners:manage',
    'referrals:verify',
  ]),
  business_manager: new Set<Permission>([
    'leads:read_all',
    'leads:write',
    'quotes:read_all',
    'quotes:create',
    'quotes:approve',
    'orders:read_all',
    'orders:manage_status',
    'tickets:read_all',
    'tickets:reply_staff',
    'pricing:read_public',
    'audit:read',
    'system:readiness',
    'analytics:read',
    'data_quality:read',
    'partners:manage',
    'referrals:verify',
  ]),
  sales_manager: new Set<Permission>([
    'leads:read_all',
    'leads:write',
    'quotes:read_all',
    'quotes:create',
    'quotes:approve',
    'orders:read_all',
    'pricing:read_public',
    'analytics:read',
  ]),
  sales_staff: new Set<Permission>([
    'leads:read_all',
    'leads:write',
    'quotes:read_all',
    'quotes:create',
    'orders:read_own',
    'pricing:read_public',
  ]),
  customer_support: new Set<Permission>([
    'tickets:read_all',
    'tickets:reply_staff',
    'orders:read_all',
    'pricing:read_public',
  ]),
  technical_staff: new Set<Permission>([
    'tickets:read_all',
    'tickets:reply_staff',
    'orders:read_all',
    'pricing:read_public',
  ]),
  finance: new Set<Permission>([
    'orders:read_all',
    'orders:manage_payment',
    'quotes:read_all',
    'pricing:read_public',
    'audit:read',
    'PAYMENT_VIEW',
    'PAYMENT_RECONCILE',
    'PAYMENT_APPROVE',
    'REFUND_REQUEST',
    'REFUND_APPROVE',
    'FINANCE_EXPORT',
    'BANK_ACCOUNT_MANAGE',
    'CREDIT_APPROVE',
    'JOURNAL_ADJUST',
  ]),
  content_editor: new Set<Permission>(['pricing:read_public']),
  partner: new Set<Permission>([
    'quotes:read_own',
    'quotes:create',
    'orders:read_own',
    'orders:create',
    'tickets:read_own',
    'tickets:create',
    'pricing:read_public',
  ]),
  affiliate: new Set<Permission>([
    'quotes:read_own',
    'orders:read_own',
    'tickets:read_own',
    'tickets:create',
    'pricing:read_public',
  ]),
  business_customer: new Set<Permission>([
    'quotes:read_own',
    'quotes:create',
    'orders:read_own',
    'orders:create',
    'tickets:read_own',
    'tickets:create',
    'pricing:read_public',
  ]),
  individual_customer: new Set<Permission>([
    'quotes:read_own',
    'quotes:create',
    'orders:read_own',
    'orders:create',
    'tickets:read_own',
    'tickets:create',
    'pricing:read_public',
  ]),
  guest: new Set<Permission>(['pricing:read_public']),
};

export function normalizeRole(raw: unknown): BusinessRole {
  if (typeof raw !== 'string') return 'guest';
  const v = raw.trim().toLowerCase();
  if (v === 'admin') return 'system_admin';
  if (v === 'member' || v === 'customer') return 'individual_customer';
  if (v in ROLE_PERMISSIONS) return v as BusinessRole;
  return 'guest';
}

export function hasPermission(role: BusinessRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function isStaffRole(role: BusinessRole): boolean {
  return STAFF_ROLES.includes(role);
}
