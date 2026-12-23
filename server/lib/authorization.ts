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
  const statusMap = actor.orgMembershipStatuses || {};
  const isOrgAllowed = (oid: string): boolean => {
    const st = statusMap[oid];
    return st !== 'revoked' && st !== 'suspended' && st !== 'invited';
  };
  if (actor.organizationId && isOrgAllowed(actor.organizationId)) allowedOrgs.add(actor.organizationId);
  for (const orgId of actor.memberOrgIds || []) {
    if (orgId && isOrgAllowed(orgId)) allowedOrgs.add(orgId);
  }

  if (normalizedReq) {
    if (!isOrgAllowed(normalizedReq)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Tư cách thành viên trong tổ chức này đã bị thu hồi hoặc tạm ngưng.'
      );
    }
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
 * Resolves the actor's role STRICTLY within the specified organizationId.
 * Never carries `organization_admin` from ORG-01 into ORG-02.
 */
export function resolveActorOrgRole(
  actor: AuthenticatedActor,
  organizationId: string | null | undefined
): string | null {
  if (!actor.isAuthenticated || !organizationId) return null;
  const oid = organizationId.trim();
  if (!oid) return null;

  const explicitStatus = actor.orgMembershipStatuses?.[oid];
  if (explicitStatus && explicitStatus !== 'active') {
    return null;
  }

  if (actor.orgRoles && Object.prototype.hasOwnProperty.call(actor.orgRoles, oid)) {
    return actor.orgRoles[oid]?.trim().toLowerCase() || null;
  }

  // Fallback only if orgRoles map was not supplied AND org matches actor's primary organizationId
  if (!actor.orgRoles && actor.organizationId === oid && actor.orgRole) {
    return actor.orgRole.trim().toLowerCase();
  }

  return null;
}

/**
 * Ensures actor has an active membership in `organizationId` (or is a global admin).
 */
export function assertActiveOrgMembership(
  actor: AuthenticatedActor,
  organizationId: string
): string | null {
  assertActiveAuthenticatedActor(actor);
  const oid = organizationId.trim();
  if (!oid) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu mã tổ chức hợp lệ.');
  }
  if (isGlobalAdminActor(actor)) {
    return 'global_admin';
  }
  const explicitStatus = actor.orgMembershipStatuses?.[oid];
  if (explicitStatus === 'revoked' || explicitStatus === 'suspended' || explicitStatus === 'invited') {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Tư cách thành viên trong tổ chức này không còn hiệu lực.'
    );
  }
  const scopedRole = resolveActorOrgRole(actor, oid);
  if (!scopedRole && actor.organizationId !== oid && !(actor.memberOrgIds || []).includes(oid)) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Bạn không thuộc tổ chức được yêu cầu.'
    );
  }
  return scopedRole || 'employee';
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
  if (!actualRole || !normalizedAllowed.has(actualRole)) {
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
