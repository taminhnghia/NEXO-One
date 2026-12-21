import type { NexoDatabase, Project, RoleKey } from '../types';
import type { PartnerLedgerEntry, PartnerProfile, WorkOrder, WorkOrderDeliverable } from '../types/v11';

export interface AccessContext {
  activeRole: RoleKey;
  activePartnerProfileId?: string | null;
  activeOrgId?: string | null;
  assignedProjectIds?: string[];
  currentUserId?: string | null;
}

const ADMIN_SCOPES: RoleKey[] = ['admin', 'super_admin'];
const FINANCE_SCOPES: RoleKey[] = ['admin', 'super_admin', 'finance'];
const PM_SCOPES: RoleKey[] = ['admin', 'super_admin', 'project_manager'];

/**
 * Resolves the active PartnerProfile strictly by ID.
 * P0 Fix: NEVER falls back to db.v11.partnerProfiles[0].
 */
export function getAccessiblePartnerProfile(
  db: NexoDatabase,
  ctx: AccessContext
): PartnerProfile | null {
  if (!ctx.activePartnerProfileId) return null;
  const found = db.v11.partnerProfiles.find((p) => p.id === ctx.activePartnerProfileId);
  if (!found) return null;
  if (ADMIN_SCOPES.includes(ctx.activeRole) || FINANCE_SCOPES.includes(ctx.activeRole) || PM_SCOPES.includes(ctx.activeRole)) {
    return found;
  }
  if (ctx.activeRole === 'partner') {
    return found;
  }
  return null;
}

/**
 * Returns only Work Orders permitted by the actor's role & partner scope.
 * - Admin / Super Admin / Finance: full administrative/financial scope
 * - Project Manager: assigned project IDs (or all when no filter list supplied)
 * - Partner (Freelancer / Agency): strictly their own Work Orders only
 * - Customer / Visitor / Marketing / Support: empty unless explicitly public org-level summary
 */
export function getAccessibleWorkOrders(
  db: NexoDatabase,
  ctx: AccessContext
): WorkOrder[] {
  if (ADMIN_SCOPES.includes(ctx.activeRole) || FINANCE_SCOPES.includes(ctx.activeRole)) {
    return db.v11.workOrders;
  }
  if (ctx.activeRole === 'project_manager') {
    if (ctx.assignedProjectIds && ctx.assignedProjectIds.length > 0) {
      return db.v11.workOrders.filter((wo) => ctx.assignedProjectIds!.includes(wo.projectId));
    }
    return db.v11.workOrders;
  }
  if (ctx.activeRole === 'partner') {
    const profile = getAccessiblePartnerProfile(db, ctx);
    if (!profile) return [];
    return db.v11.workOrders.filter((wo) => wo.partnerId === profile.id);
  }
  if (ctx.activeRole === 'personal_customer' || ctx.activeRole === 'business_customer' || ctx.activeRole === 'org_owner') {
    if (!ctx.activeOrgId) return [];
    return db.v11.workOrders
      .filter((wo) => wo.organizationId === ctx.activeOrgId)
      .map((wo) => ({
        ...wo,
        // Customers must not see internal supplier/delivery cost details
        estimatedCost: 0,
        agreedCost: 0,
      }));
  }
  return [];
}

/**
 * Returns Projects scoped strictly by role and organization/partner assignment.
 */
export function getAccessibleProjects(
  db: NexoDatabase,
  ctx: AccessContext
): Project[] {
  if (ADMIN_SCOPES.includes(ctx.activeRole) || FINANCE_SCOPES.includes(ctx.activeRole)) {
    return db.projects;
  }
  if (ctx.activeRole === 'project_manager') {
    if (ctx.assignedProjectIds && ctx.assignedProjectIds.length > 0) {
      return db.projects.filter((p) => ctx.assignedProjectIds!.includes(p.id));
    }
    return db.projects;
  }
  if (ctx.activeRole === 'partner') {
    const woProjectIds = new Set(getAccessibleWorkOrders(db, ctx).map((wo) => wo.projectId));
    return db.projects.filter((p) => woProjectIds.has(p.id));
  }
  if (ctx.activeRole === 'personal_customer' || ctx.activeRole === 'business_customer' || ctx.activeRole === 'org_owner') {
    if (!ctx.activeOrgId) return [];
    return db.projects.filter((p) => p.organizationId === ctx.activeOrgId);
  }
  return [];
}

/**
 * Returns Deliverables scoped strictly to accessible Work Orders.
 */
export function getAccessibleDeliverables(
  db: NexoDatabase,
  ctx: AccessContext,
  workOrderId?: string
): WorkOrderDeliverable[] {
  const allowedWos = getAccessibleWorkOrders(db, ctx);
  const filtered = workOrderId ? allowedWos.filter((wo) => wo.id === workOrderId) : allowedWos;
  return filtered.flatMap((wo) => wo.deliverables);
}

/**
 * Returns immutable Partner Ledger entries strictly scoped by partner or admin/finance.
 */
export function getAccessiblePartnerLedger(
  db: NexoDatabase,
  ctx: AccessContext,
  targetPartnerId?: string
): PartnerLedgerEntry[] {
  if (FINANCE_SCOPES.includes(ctx.activeRole)) {
    return targetPartnerId
      ? db.v11.partnerLedger.filter((e) => e.partnerId === targetPartnerId)
      : db.v11.partnerLedger;
  }
  if (ctx.activeRole === 'partner') {
    const profile = getAccessiblePartnerProfile(db, ctx);
    if (!profile) return [];
    if (targetPartnerId && targetPartnerId !== profile.id) return [];
    return db.v11.partnerLedger.filter((e) => e.partnerId === profile.id);
  }
  return [];
}

export function canViewDeliveryCosts(role: RoleKey): boolean {
  return ADMIN_SCOPES.includes(role) || FINANCE_SCOPES.includes(role) || role === 'project_manager';
}

export function canApproveWorkOrderPayment(role: RoleKey): boolean {
  return ADMIN_SCOPES.includes(role) || FINANCE_SCOPES.includes(role);
}

export function canMutateWorkOrder(
  wo: WorkOrder,
  ctx: AccessContext,
  action: 'accept' | 'submit_deliverable' | 'internal_review' | 'customer_review' | 'approve_payment' | 'status_change'
): { allowed: boolean; reason?: string } {
  if (action === 'approve_payment') {
    if (!canApproveWorkOrderPayment(ctx.activeRole)) {
      return { allowed: false, reason: 'Chỉ Finance hoặc Admin mới có quyền duyệt thanh toán Work Order.' };
    }
    return { allowed: true };
  }
  if (action === 'internal_review') {
    if (!PM_SCOPES.includes(ctx.activeRole)) {
      return { allowed: false, reason: 'Chỉ Project Manager hoặc Admin mới có quyền nghiệm thu nội bộ.' };
    }
    return { allowed: true };
  }
  if (action === 'customer_review') {
    if (ADMIN_SCOPES.includes(ctx.activeRole)) return { allowed: true };
    if (
      (ctx.activeRole === 'personal_customer' || ctx.activeRole === 'business_customer' || ctx.activeRole === 'org_owner') &&
      ctx.activeOrgId &&
      wo.organizationId === ctx.activeOrgId
    ) {
      return { allowed: true };
    }
    return { allowed: false, reason: 'Chỉ khách hàng sở hữu dự án mới có quyền nghiệm thu.' };
  }
  // Partner-scoped mutations: accept / submit_deliverable / status_change
  if (ADMIN_SCOPES.includes(ctx.activeRole) || (action === 'status_change' && ctx.activeRole === 'project_manager')) {
    return { allowed: true };
  }
  if (ctx.activeRole === 'partner') {
    if (!ctx.activePartnerProfileId) {
      return { allowed: false, reason: 'Chưa xác định hồ sơ đối tác hợp lệ.' };
    }
    if (wo.partnerId !== ctx.activePartnerProfileId) {
      return { allowed: false, reason: 'Truy cập bị từ chối: Work Order này thuộc đối tác khác.' };
    }
    return { allowed: true };
  }
  return { allowed: false, reason: 'Không đủ quyền thao tác trên Work Order này.' };
}
