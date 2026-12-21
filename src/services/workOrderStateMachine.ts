import type { RoleKey } from '../types';
import type { WorkOrder, WorkOrderStatus } from '../types/v11';

const ALLOWED_TRANSITIONS: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  Draft: ['Offered'],
  Offered: ['Accepted', 'Draft'],
  Accepted: ['In Progress', 'Submitted'],
  'In Progress': ['Submitted', 'Revision'],
  Submitted: ['Internal Review', 'Revision'],
  'Internal Review': ['Approved', 'Revision'],
  Revision: ['In Progress', 'Submitted'],
  Approved: ['Completed', 'Revision'],
  Completed: ['Payment Eligible', 'Revision'],
  'Payment Eligible': ['Settled'],
  Settled: [],
};

export interface TransitionValidation {
  ok: boolean;
  reason?: string;
}

/**
 * Enforces strict Work Order State Machine and preconditions before income recognition.
 */
export function validateWorkOrderTransition(
  wo: WorkOrder,
  nextStatus: WorkOrderStatus,
  actorRole: RoleKey
): TransitionValidation {
  if (wo.workOrderStatus === nextStatus) {
    return { ok: true };
  }

  const allowed = ALLOWED_TRANSITIONS[wo.workOrderStatus] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      reason: `Không thể chuyển Work Order từ "${wo.workOrderStatus}" sang "${nextStatus}" theo quy trình nghiệm thu.`,
    };
  }

  if (nextStatus === 'Payment Eligible') {
    if (!(actorRole === 'finance' || actorRole === 'admin' || actorRole === 'super_admin')) {
      return { ok: false, reason: 'Chỉ Finance hoặc Admin có quyền xác nhận đủ điều kiện thanh toán.' };
    }
    if (!wo.partnerId) {
      return { ok: false, reason: 'Work Order chưa gắn đối tác hợp lệ.' };
    }
    if (!wo.agreedCost || wo.agreedCost <= 0) {
      return { ok: false, reason: 'Work Order chưa có chi phí thỏa thuận hợp lệ.' };
    }
    if (wo.disputeNote && wo.disputeNote.trim().length > 0) {
      return { ok: false, reason: 'Work Order đang có tranh chấp chưa giải quyết.' };
    }
    if (wo.settlementLedgerKey) {
      return { ok: false, reason: 'Work Order đã được ghi nhận thu nhập trước đó (chống trùng).' };
    }
    if (wo.deliverables.length === 0) {
      return { ok: false, reason: 'Chưa có sản phẩm bàn giao nào được nộp.' };
    }
    const latest = wo.deliverables[0];
    if (latest.internalStatus !== 'approved' || latest.customerStatus !== 'approved') {
      return {
        ok: false,
        reason: 'Cần đủ xác nhận nghiệm thu nội bộ và khách hàng trước khi chuyển sang Payment Eligible.',
      };
    }
  }

  if (nextStatus === 'Settled') {
    if (!(actorRole === 'finance' || actorRole === 'admin' || actorRole === 'super_admin')) {
      return { ok: false, reason: 'Chỉ Finance hoặc Admin có quyền quyết toán Work Order.' };
    }
    if (!wo.settlementLedgerKey) {
      return { ok: false, reason: 'Chưa có bút toán ghi nhận thu nhập Payment Eligible.' };
    }
  }

  return { ok: true };
}
