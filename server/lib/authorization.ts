import type { AuthenticatedActor } from './auth.js';
import { AppError } from './errors.js';
import { hasPermission, type BusinessRole, type Permission } from './permissions.js';

export type GlobalScopeRole = 'super_admin' | 'system_admin';

const GLOBAL_ADMIN_ROLES: ReadonlySet<BusinessRole> = new Set<BusinessRole>([
  'super_admin',
  'system_admin',
]);

export interface ProtectedResourceMeta {
  ownerUid?: string | null;
  organizationId?: string | null;
  assignedToUid?: string | null;
  partnerId?: string | null;
}

const ORG_ROLE_TO_PERMISSIONS: Record<string, ReadonlySet<Permission>> = {
  organization_admin: new Set<Permission>([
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
    'analytics:read',
    'audit:read',
    'PAYMENT_VIEW',
    'PAYMENT_CREATE',
    'REFUND_REQUEST',
  ]),
  owner: new Set<Permission>([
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
    'analytics:read',
    'audit:read',
  ]),
  org_manager: new Set<Permission>([
    'leads:read_all',
    'leads:write',
    'quotes:read_all',
    'quotes:read_own',
    'quotes:create',
    'quotes:approve',
    'orders:read_all',
    'orders:read_own',
    'orders:create',
    'tickets:read_all',
    'tickets:read_own',
    'tickets:create',
    'tickets:reply_staff',
    'pricing:read_public',
    'analytics:read',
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
    'CREDIT_APPROVE',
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
  employee: new Set<Permission>([
    'quotes:read_own',
    'quotes:create',
    'orders:read_own',
    'orders:create',
    'tickets:read_own',
    'tickets:create',
    'pricing:read_public',
  ]),
  member: new Set<Permission>([
    'quotes:read_own',
    'quotes:create',
    'orders:read_own',
    'orders:create',
    'tickets:read_own',
    'tickets:create',
    'pricing:read_public',
  ]),
  viewer: new Set<Permission>(['pricing:read_public']),
};

export function isGlobalAdminActor(actor: AuthenticatedActor): boolean {
  if (!actor.isAuthenticated) return false;
  if (actor.isSuperAdmin) return true;
  return GLOBAL_ADMIN_ROLES.has(actor.role);
}

/**
 * Verifies authentication and active account status.
 * Throws 401 when unauthenticated, 403 when disabled/suspended.
 */
export function assertActiveAuthenticatedActor(actor: AuthenticatedActor): void {
  if (!actor.isAuthenticated || !actor.uid) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để thực hiện thao tác này.');
  }
  if (actor.status && actor.status !== 'active') {
    throw new AppError(403, 'FORBIDDEN', 'Tài khoản của bạn đang bị tạm khóa hoặc ngừng hoạt động.');
  }
}

/**
 * Strict fail-closed membership check.
 * Missing, revoked, suspended, or invited membership statuses are ALL denied.
 */
export function hasActiveVerifiedOrgMembership(
  actor: AuthenticatedActor,
  organizationId: string | null | undefined
): boolean {
  if (!actor.isAuthenticated || !organizationId) return false;
  const oid = organizationId.trim();
  if (!oid) return false;
  const statusMap = actor.orgMembershipStatuses;
  if (!statusMap || !Object.prototype.hasOwnProperty.call(statusMap, oid)) {
    return false;
  }
  return statusMap[oid] === 'active';
}

/**
 * Strict fail-closed partner membership check (V3.6 P0).
 * Never relies solely on `actor.partnerIds` when partner membership status is revoked/suspended/expired.
 */
export function hasActiveVerifiedPartnerMembership(
  actor: AuthenticatedActor,
  partnerId: string | null | undefined
): boolean {
  if (!actor.isAuthenticated || !partnerId) return false;
  const pid = partnerId.trim();
  if (!pid) return false;
  const statusMap = actor.partnerMembershipStatuses;
  if (statusMap && Object.prototype.hasOwnProperty.call(statusMap, pid)) {
    return statusMap[pid] === 'active';
  }
  return Array.isArray(actor.partnerIds) && actor.partnerIds.includes(pid) && !statusMap;
}

/**
 * Returns the actor's verified role STRICTLY inside `organizationId`.
 * Fails closed (returns null) if membership is missing or non-active.
 * Never carries `organization_admin` from ORG-01 into ORG-02.
 */
export function resolveActorOrgRole(
  actor: AuthenticatedActor,
  organizationId: string | null | undefined
): string | null {
  if (!actor.isAuthenticated || !organizationId) return null;
  const oid = organizationId.trim();
  if (!oid) return null;

  if (!hasActiveVerifiedOrgMembership(actor, oid)) {
    return null;
  }

  if (actor.orgRoles && Object.prototype.hasOwnProperty.call(actor.orgRoles, oid)) {
    const r = actor.orgRoles[oid]?.trim().toLowerCase();
    return r || null;
  }

  return null;
}

/**
 * Evaluates a permission STRICTLY inside `organizationId` using the actor's
 * verified per-organization role. Never falls back to `actor.role` from another org.
 */
export function hasOrgPermission(
  actor: AuthenticatedActor,
  organizationId: string | null | undefined,
  permission: Permission
): boolean {
  if (!actor.isAuthenticated) return false;
  if (isGlobalAdminActor(actor)) return true;

  const orgRole = resolveActorOrgRole(actor, organizationId);
  if (!orgRole) return false;

  const perms = ORG_ROLE_TO_PERMISSIONS[orgRole];
  return perms ? perms.has(permission) : false;
}

/**
 * Collects ONLY verified active organization IDs (fail-closed).
 */
export function getVerifiedActiveOrgIds(actor: AuthenticatedActor): string[] {
  const verified = new Set<string>();
  const statusMap = actor.orgMembershipStatuses || {};
  for (const [oid, status] of Object.entries(statusMap)) {
    if (oid && status === 'active') {
      verified.add(oid);
    }
  }
  return Array.from(verified);
}

/**
 * Centralized FAIL-CLOSED organization scoping guard (V3.2).
 * - Never trusts client-supplied organizationId to widen access.
 * - Global admins (`super_admin` / `system_admin`) may pass `null` (global) or any orgId.
 * - Non-global users MUST possess an explicitly verified `status === 'active'` membership.
 * - Missing, revoked, suspended, or invited memberships are rejected with 403 FORBIDDEN.
 * - Never blindly returns `actor.organizationId` without verifying active membership!
 */
export function resolveScopedOrganizationId(
  actor: AuthenticatedActor,
  requestedOrgId?: string | null,
  options?: { allowUnscopedPersonal?: boolean }
): string | null {
  assertActiveAuthenticatedActor(actor);

  const normalizedReq =
    typeof requestedOrgId === 'string' && requestedOrgId.trim()
      ? requestedOrgId.trim()
      : null;

  if (isGlobalAdminActor(actor)) {
    return normalizedReq;
  }

  const verifiedOrgs = getVerifiedActiveOrgIds(actor);

  if (normalizedReq) {
    if (!hasActiveVerifiedOrgMembership(actor, normalizedReq)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Bạn không có tư cách thành viên hợp lệ đang hoạt động trong tổ chức được yêu cầu.'
      );
    }
    return normalizedReq;
  }

  // Only return primary organizationId if its membership is explicitly verified active
  if (actor.organizationId && hasActiveVerifiedOrgMembership(actor, actor.organizationId)) {
    return actor.organizationId;
  }

  if (verifiedOrgs.length === 1) {
    return verifiedOrgs[0];
  }

  if (options?.allowUnscopedPersonal) {
    return null;
  }

  throw new AppError(
    403,
    'FORBIDDEN',
    'Tài khoản chưa có tư cách thành viên tổ chức đang hoạt động đã được xác minh.'
  );
}

/**
 * Ensures actor can read global cross-organization KPIs / exports.
 */
export function assertGlobalAnalyticsAccess(actor: AuthenticatedActor): void {
  assertActiveAuthenticatedActor(actor);
  if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'analytics:read_global')) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Chỉ Quản trị viên hệ thống mới có quyền xem chỉ số tổng hợp toàn hệ thống.'
    );
  }
}

/**
 * Centralized resource-level authorization check (V3.2 — FAIL-CLOSED).
 * Enforces:
 * - Active authenticated identity
 * - Verified global admin override only (`super_admin` / `system_admin`)
 * - Strict active organization membership for org-scoped resources
 * - Organization-specific permission (`hasOrgPermission`) — NEVER leaks ORG-01 role to ORG-02
 * - Ownership (`ownerUid`), assigned staff (`assignedToUid`), or verified partner membership (`partnerIds`)
 */
export function assertResourceAccess(
  actor: AuthenticatedActor,
  resource: ProtectedResourceMeta,
  options: {
    readAllPermission?: Permission;
    allowOwner?: boolean;
    allowAssignedStaff?: boolean;
    allowPartnerMember?: boolean;
  } = {}
): void {
  assertActiveAuthenticatedActor(actor);

  if (isGlobalAdminActor(actor)) return;

  const targetOrgId =
    typeof resource.organizationId === 'string' && resource.organizationId.trim()
      ? resource.organizationId.trim()
      : null;

  // If the resource belongs to an organization:
  if (targetOrgId) {
    const isVerifiedMember = hasActiveVerifiedOrgMembership(actor, targetOrgId);

    // Non-members (or revoked/suspended/invited/unverified) cannot read/write org resources via role!
    if (!isVerifiedMember) {
      // Allow ONLY explicit verified partner attribution on partner-shared records
      if (
        options.allowPartnerMember &&
        resource.partnerId &&
        hasActiveVerifiedPartnerMembership(actor, resource.partnerId)
      ) {
        return;
      }
      throw new AppError(
        403,
        'FORBIDDEN',
        'Bạn không có tư cách thành viên đang hoạt động hợp lệ trong tổ chức sở hữu tài nguyên này.'
      );
    }

    // Check organization-specific role permission (NEVER global actor.role bleed across orgs!)
    if (options.readAllPermission && hasOrgPermission(actor, targetOrgId, options.readAllPermission)) {
      return;
    }

    if (options.allowOwner !== false && resource.ownerUid && resource.ownerUid === actor.uid) {
      return;
    }

    if (options.allowAssignedStaff && resource.assignedToUid && resource.assignedToUid === actor.uid) {
      return;
    }

    if (
      options.allowPartnerMember &&
      resource.partnerId &&
      hasActiveVerifiedPartnerMembership(actor, resource.partnerId)
    ) {
      return;
    }

    throw new AppError(
      403,
      'FORBIDDEN',
      'Vai trò của bạn trong tổ chức này không có quyền truy cập tài nguyên.'
    );
  }

  // Personal / org-less resources:
  if (options.allowOwner !== false && resource.ownerUid && resource.ownerUid === actor.uid) {
    return;
  }

  if (options.allowAssignedStaff && resource.assignedToUid && resource.assignedToUid === actor.uid) {
    return;
  }

  if (
    options.allowPartnerMember &&
    resource.partnerId &&
    hasActiveVerifiedPartnerMembership(actor, resource.partnerId)
  ) {
    return;
  }

  throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập tài nguyên này.');
}

/**
 * Ensures actor has a verified active membership AND verified role in `organizationId`.
 * Fails closed — NEVER fabricates a default `employee` role when membership is unverified.
 */
export function assertActiveOrgMembership(
  actor: AuthenticatedActor,
  organizationId: string
): string {
  assertActiveAuthenticatedActor(actor);
  const oid = organizationId.trim();
  if (!oid) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu mã tổ chức hợp lệ.');
  }
  if (isGlobalAdminActor(actor)) {
    return 'global_admin';
  }
  const scopedRole = resolveActorOrgRole(actor, oid);
  if (!scopedRole) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Tư cách thành viên hoặc vai trò trong tổ chức này chưa được xác minh hoặc không còn hiệu lực.'
    );
  }
  return scopedRole;
}

/**
 * Enforces that an actor holds one of the allowed roles WITHIN the specific target organization.
 * Prevents privilege bleed (e.g. User A as organization_admin in ORG-01 acting as admin in ORG-02).
 */
export function assertOrgRole(
  actor: AuthenticatedActor,
  organizationId: string,
  allowedOrgRoles: readonly string[]
): string {
  assertActiveAuthenticatedActor(actor);
  if (isGlobalAdminActor(actor)) {
    return 'global_admin';
  }
  const actualRole = assertActiveOrgMembership(actor, organizationId);
  const normalizedAllowed = new Set(allowedOrgRoles.map((r) => r.trim().toLowerCase()));
  if (!normalizedAllowed.has(actualRole)) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Vai trò của bạn trong tổ chức này không có quyền thực hiện thao tác.'
    );
  }
  return actualRole;
}

/**
 * Strips any client-supplied authorization/privilege fields from request bodies
 * so callers can never elevate role, organizationId, or partner ownership.
 */
export function rejectSpoofedRoleClaim(body: Record<string, unknown>): void {
  const forbiddenKeys = [
    '__role',
    'overrideRole',
    'isSuperAdmin',
    'forceGlobal',
    'orgRoles',
    'orgMembershipStatuses',
    'partnerMembershipStatuses',
    'realPayoutEnabled',
    'priceApproved',
    'approvedPricing',
    'customerConsentGiven',
    'actorContext',
    'isAuthenticated',
    'activeAuthorizedPartner',
    'contractIds',
    'publicDisplayOnly',
    'isPilot',
    'dataScope',
    'excludeFromCommercialRevenue',
    'pricingSnapshot',
    'pricingSnapshots',
    'paymentStatus',
    'verifiedAmount',
    'amountPaid',
    'creditLimit',
    'availableCredit',
    'journalEntry',
    'reconciliationStatus',
    'approvedBy',
    'providerVerified',
    'autoRefundEnabled',
    'livePaymentEnabled',
  ];
  for (const key of forbiddenKeys) {
    if (key in body && body[key] !== undefined) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Không chấp nhận tham số phân quyền hoặc phê duyệt thương mại gửi trực tiếp từ trình khách.'
      );
    }
  }
}
