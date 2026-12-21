import { ROLE_DEFINITIONS } from '../config/roles';
import type { RoleKey, UserProfile } from '../types';

export interface AccessContext {
  activeRole: RoleKey;
  currentUserId: string | null;
  activeOrganizationId: string | null;
  users: UserProfile[];
  activePartnerProfileId?: string | null;
}

export function isStaffRole(role: RoleKey): boolean {
  const grp = ROLE_DEFINITIONS[role]?.group;
  return grp === 'staff' || grp === 'admin';
}

export function canViewCostAndMargin(role: RoleKey): boolean {
  return Boolean(ROLE_DEFINITIONS[role]?.canViewCostPrice);
}

export function hasOrganizationAccess(ctx: AccessContext, targetOrgId: string | null | undefined): boolean {
  if (!targetOrgId) return false;
  if (isStaffRole(ctx.activeRole)) return true;
  if (!ctx.currentUserId) return false;
  const user = ctx.users.find((u) => u.id === ctx.currentUserId);
  if (!user) return false;
  return user.organizationIds.includes(targetOrgId);
}

export function canReadOrgRecord(ctx: AccessContext, recordOrgId: string | null | undefined): boolean {
  if (!recordOrgId) return false;
  if (isStaffRole(ctx.activeRole)) return true;
  if (!ctx.activeOrganizationId) return false;
  if (recordOrgId !== ctx.activeOrganizationId) return false;
  return hasOrganizationAccess(ctx, recordOrgId);
}

export function canMutateOrgRecord(ctx: AccessContext, recordOrgId: string | null | undefined): boolean {
  if (!recordOrgId) return false;
  if (ctx.activeRole === 'admin' || ctx.activeRole === 'super_admin' || ctx.activeRole === 'finance' || ctx.activeRole === 'sales_executive') {
    return true;
  }
  return canReadOrgRecord(ctx, recordOrgId);
}

export function filterByActiveOrganization<T extends { organizationId?: string }>(
  records: T[],
  ctx: AccessContext
): T[] {
  if (!ctx.activeOrganizationId) return [];
  if (!isStaffRole(ctx.activeRole) && !hasOrganizationAccess(ctx, ctx.activeOrganizationId)) {
    return [];
  }
  return records.filter((r) => r.organizationId === ctx.activeOrganizationId);
}

export function canReadPartnerFinancials(ctx: AccessContext, targetPartnerId: string): boolean {
  if (ctx.activeRole === 'admin' || ctx.activeRole === 'super_admin' || ctx.activeRole === 'finance') {
    return true;
  }
  if (ctx.activeRole === 'partner' && ctx.activePartnerProfileId && ctx.activePartnerProfileId === targetPartnerId) {
    return true;
  }
  return false;
}
