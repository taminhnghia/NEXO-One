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
 * Centralized organization scoping guard.
 * - Never trusts client-supplied organizationId to widen access.
 * - Global admins (`super_admin` / `system_admin`) may pass `null` (global) or any orgId.
 * - Non-global users MUST have a server-verified `actor.organizationId` or `memberOrgIds`.
 * - Rejects cross-organization requests with 403 FORBIDDEN.
 */
export function resolveScopedOrganizationId(
  actor: AuthenticatedActor,
  requestedOrgId?: string | null,
  options?: { allowUnscopedPersonal?: boolean }
): string | null {
  assertActiveAuthenticatedActor(actor);

  const normalizedReq = typeof requestedOrgId === 'string' && requestedOrgId.trim()
    ? requestedOrgId.trim()
    : null;

  if (isGlobalAdminActor(actor)) {
    return normalizedReq;
  }

  const allowedOrgs = new Set<string>();
  if (actor.organizationId) allowedOrgs.add(actor.organizationId);
  for (const orgId of actor.memberOrgIds || []) {
    if (orgId) allowedOrgs.add(orgId);
  }

  if (normalizedReq) {
    if (!allowedOrgs.has(normalizedReq)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Bạn không có quyền truy cập dữ liệu của tổ chức khác.'
      );
    }
    return normalizedReq;
  }

  if (actor.organizationId) {
    return actor.organizationId;
  }
  if (allowedOrgs.size === 1) {
    return Array.from(allowedOrgs)[0];
  }
  if (options?.allowUnscopedPersonal) {
    return null;
  }

  throw new AppError(
    403,
    'FORBIDDEN',
    'Tài khoản chưa được gán vào tổ chức hợp lệ để thực hiện truy vấn theo phạm vi tổ chức.'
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
 * Centralized resource-level authorization check enforcing:
 * - Active authenticated user
 * - Global admin override (only for server-verified `super_admin` / `system_admin`)
 * - Organization boundary isolation (never allows cross-org leakage)
 * - Ownership (`ownerUid`), assigned staff (`assignedToUid`), or server-verified partner membership (`partnerIds`)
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

  const allowedOrgs = new Set<string>();
  if (actor.organizationId) allowedOrgs.add(actor.organizationId);
  for (const orgId of actor.memberOrgIds || []) {
    if (orgId) allowedOrgs.add(orgId);
  }

  const sameOrg = Boolean(
    resource.organizationId && allowedOrgs.has(resource.organizationId)
  );
  const crossOrg = Boolean(
    resource.organizationId && allowedOrgs.size > 0 && !sameOrg
  );

  // Strict cross-organization block for non-global actors
  if (crossOrg) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập tài nguyên thuộc tổ chức khác.');
  }

  if (options.readAllPermission && hasPermission(actor.role, options.readAllPermission)) {
    // Org-scoped staff with read_all permission can only view resources inside their org (or org-less public/personal intake for global staff)
    if (!resource.organizationId || sameOrg) return;
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập tài nguyên ngoài phạm vi tổ chức.');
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
    Array.isArray(actor.partnerIds) &&
    actor.partnerIds.includes(resource.partnerId)
  ) {
    return;
  }

  throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập tài nguyên này.');
}

/**
 * Strips any client-supplied authorization/privilege fields from request bodies
 * so callers can never elevate role, organizationId, or partner ownership.
 */
export function rejectSpoofedRoleClaim(body: Record<string, unknown>): void {
  const forbiddenKeys = ['__role', 'overrideRole', 'isSuperAdmin', 'forceGlobal'];
  for (const key of forbiddenKeys) {
    if (key in body && body[key] !== undefined) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Không chấp nhận tham số phân quyền gửi trực tiếp từ trình khách.'
      );
    }
  }
}
