import crypto from 'node:crypto';
import { FieldValue, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { getServerBusinessMode } from '../envConfig.js';
import type { AuthenticatedActor } from '../lib/auth.js';
import {
  assertActiveAuthenticatedActor,
  hasOrgPermission,
  isGlobalAdminActor,
  resolveScopedOrganizationId,
} from '../lib/authorization.js';
import { AppError } from '../lib/errors.js';
import { requireAdminDb, serializeDocData } from '../lib/firestore.js';
import { hasPermission } from '../lib/permissions.js';

// =========================================================
// 1. V3.0 AUTOMATION WORKFLOW TEMPLATES (WF001 - WF020)
// =========================================================

export type AutomationLifecycleStage =
  | 'TEMPLATE'
  | 'CONFIGURED_RULE'
  | 'PENDING_EVENT'
  | 'RUNNING_EXECUTION'
  | 'COMPLETED_ACTION';

export type AutomationExecutionState =
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'RETRYING'
  | 'FAILED'
  | 'DEAD_LETTER'
  | 'SKIPPED';

export interface AutomationWorkflowTemplate {
  code: string;
  version: number;
  name: string;
  trigger: string;
  category: 'CRM' | 'ORDER' | 'BILLING' | 'RENEWAL' | 'SUPPORT' | 'PARTNER' | 'OPS' | 'SECURITY';
  actionSummary: string;
  internalActionType:
    | 'internal_notification'
    | 'internal_task'
    | 'work_order_task'
    | 'onboarding_checklist_task'
    | 'support_queue_task'
    | 'sla_warning'
    | 'renewal_task'
    | 'approval_task'
    | 'fraud_review_task'
    | 'data_quality_task'
    | 'admin_alert'
    | 'external_locked'
    | 'financial_locked';
  requiresExternalChannel: boolean;
  requiresFinancialSettlement: boolean;
  defaultEnabled: boolean;
  maxRetries: number;
  defaultRisk: 'low' | 'medium' | 'high';
}

export const AUTOMATION_WORKFLOW_TEMPLATES_20: AutomationWorkflowTemplate[] = [
  { code: 'WF001', version: 2, name: 'Tiếp nhận Lead mới', trigger: 'lead.created', category: 'CRM', actionSummary: 'Tạo thông báo nội bộ cho Sales & ghi nhật ký nguồn', internalActionType: 'internal_notification', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF002', version: 2, name: 'Chấm điểm Lead tự động', trigger: 'lead.scored', category: 'CRM', actionSummary: 'Tính điểm ưu tiên theo tiêu chí minh bạch', internalActionType: 'internal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF003', version: 2, name: 'Phân công Lead doanh nghiệp', trigger: 'lead.qualified', category: 'CRM', actionSummary: 'Tạo internal task cho Sales Manager xem xét phân công', internalActionType: 'internal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF004', version: 2, name: 'Nhắc follow-up Lead 24h', trigger: 'lead.stale_24h', category: 'CRM', actionSummary: 'Gắn nhắc việc nội bộ (cần scheduler thực để chạy tự động)', internalActionType: 'internal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF005', version: 2, name: 'Yêu cầu báo giá mới', trigger: 'quote.created', category: 'CRM', actionSummary: 'Tạo internal review task & kiểm tra SKU hợp lệ', internalActionType: 'internal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF006', version: 2, name: 'Nhắc báo giá sắp hết hạn', trigger: 'quote.expiring_soon', category: 'CRM', actionSummary: 'Tạo internal task nhắc Sales xác nhận khách', internalActionType: 'internal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF007', version: 2, name: 'Tạo đơn hàng chờ duyệt', trigger: 'order.created', category: 'ORDER', actionSummary: 'Ghi orderEvent & thông báo Sales/Finance nội bộ', internalActionType: 'internal_notification', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF008', version: 2, name: 'Gửi email xác nhận đơn hàng', trigger: 'order.confirmed', category: 'ORDER', actionSummary: 'KHÓA kênh gửi ngoài ở precommercial; tạo Work Order nội bộ qua WF008-INT', internalActionType: 'external_locked', requiresExternalChannel: true, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF009', version: 2, name: 'Cảnh báo thanh toán quá hạn', trigger: 'payment.overdue', category: 'BILLING', actionSummary: 'Tạo internal task cho bộ phận Tài chính đối chiếu', internalActionType: 'internal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF010', version: 2, name: 'Ghi nhận đối soát thanh toán thủ công', trigger: 'payment.verified', category: 'BILLING', actionSummary: 'Đánh dấu kiểm tra kế toán (không tự xuất hóa đơn)', internalActionType: 'internal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'high' },
  { code: 'WF011', version: 2, name: 'Checklist bàn giao Onboarding', trigger: 'order.fulfilled', category: 'OPS', actionSummary: 'Sinh checklist onboarding & yêu cầu nghiệm thu cho đội triển khai', internalActionType: 'onboarding_checklist_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF012', version: 2, name: 'Nhắc gia hạn thuê bao T-30', trigger: 'subscription.renewal_30d', category: 'RENEWAL', actionSummary: 'Tạo internal renewal task & đánh dấu cần liên hệ', internalActionType: 'renewal_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF013', version: 2, name: 'Nhắc gia hạn thuê bao T-7 (Zalo/SMS)', trigger: 'subscription.renewal_7d', category: 'RENEWAL', actionSummary: 'KHÓA ở precommercial (chưa cấu hình SMS/Zalo thật)', internalActionType: 'external_locked', requiresExternalChannel: true, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF014', version: 2, name: 'Ticket mới vượt SLA', trigger: 'ticket.sla_risk', category: 'SUPPORT', actionSummary: 'Cảnh báo nội bộ cho Trưởng bộ phận Hỗ trợ', internalActionType: 'sla_warning', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF015', version: 2, name: 'Khảo sát hài lòng sau đóng Ticket', trigger: 'ticket.resolved', category: 'SUPPORT', actionSummary: 'Lưu yêu cầu CSAT nội bộ (email khách khóa ở precommercial)', internalActionType: 'external_locked', requiresExternalChannel: true, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF016', version: 2, name: 'Ghi nhận hoa hồng chờ duyệt', trigger: 'commission.accrued', category: 'PARTNER', actionSummary: 'KHÓA tự động quyết toán ở precommercial (AUTO_SETTLEMENT_ENABLED=false)', internalActionType: 'financial_locked', requiresExternalChannel: false, requiresFinancialSettlement: true, defaultEnabled: false, maxRetries: 2, defaultRisk: 'high' },
  { code: 'WF017', version: 2, name: 'Chi trả đối tác tự động', trigger: 'payout.requested', category: 'PARTNER', actionSummary: 'KHÓA tuyệt đối ở precommercial (REAL_PAYOUT_ENABLED=false)', internalActionType: 'financial_locked', requiresExternalChannel: false, requiresFinancialSettlement: true, defaultEnabled: false, maxRetries: 1, defaultRisk: 'high' },
  { code: 'WF018', version: 2, name: 'Cảnh báo nghi vấn tự giới thiệu', trigger: 'referral.self_flag', category: 'SECURITY', actionSummary: 'Gắn cờ kiểm duyệt Affiliate & tạo audit log + fraud review task', internalActionType: 'fraud_review_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF019', version: 2, name: 'Cảnh báo lỗi dữ liệu SKU/Giá', trigger: 'data_quality.issue_found', category: 'OPS', actionSummary: 'Tạo internal task kiểm tra sản phẩm thiếu giá duyệt', internalActionType: 'data_quality_task', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF020', version: 2, name: 'Theo dõi Dead-letter Automation', trigger: 'automation.dead_letter', category: 'SECURITY', actionSummary: 'Ghi cảnh báo cho System Admin xem xét replay thủ công', internalActionType: 'admin_alert', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 1, defaultRisk: 'medium' },
];

export interface AutomationDispatchInput {
  idempotencyKey: string;
  workflowCode: string;
  depth?: number;
  maxDepth?: number;
  attempt?: number;
  maxRetries?: number;
  simulateFailure?: boolean;
  existingStateByKey?: Record<string, AutomationExecutionState>;
  businessMode?: 'demo' | 'precommercial' | 'commercial';
}

export interface AutomationDispatchResult {
  workflowCode: string;
  idempotencyKey: string;
  state: AutomationExecutionState;
  lifecycleStage: AutomationLifecycleStage;
  reason?: string;
  nextAttempt?: number;
  nextRetryDelayMs?: number;
  shouldCreateDeadLetterTask: boolean;
  blockedByPrecommercialPolicy: boolean;
  duplicateBlocked: boolean;
}

export function computeRetryBackoffMs(attempt: number, baseMs = 30_000, maxMs = 15 * 60_000): number {
  const exp = Math.max(0, Math.min(8, attempt - 1));
  return Math.min(maxMs, baseMs * Math.pow(2, exp));
}

export function evaluateAutomationExecution(input: AutomationDispatchInput): AutomationDispatchResult {
  const tpl = AUTOMATION_WORKFLOW_TEMPLATES_20.find((t) => t.code === input.workflowCode);
  const mode = input.businessMode || getServerBusinessMode();
  const depth = input.depth ?? 0;
  const maxDepth = input.maxDepth ?? 3;
  const attempt = input.attempt ?? 1;
  const maxRetries = input.maxRetries ?? tpl?.maxRetries ?? 3;

  if (!tpl) {
    return {
      workflowCode: input.workflowCode,
      idempotencyKey: input.idempotencyKey,
      state: 'FAILED',
      lifecycleStage: 'PENDING_EVENT',
      reason: 'WORKFLOW_TEMPLATE_NOT_FOUND',
      shouldCreateDeadLetterTask: false,
      blockedByPrecommercialPolicy: false,
      duplicateBlocked: false,
    };
  }

  if (input.existingStateByKey && input.existingStateByKey[input.idempotencyKey]) {
    const prev = input.existingStateByKey[input.idempotencyKey];
    if (prev === 'COMPLETED' || prev === 'RUNNING') {
      return {
        workflowCode: tpl.code,
        idempotencyKey: input.idempotencyKey,
        state: 'SKIPPED',
        lifecycleStage: prev === 'COMPLETED' ? 'COMPLETED_ACTION' : 'RUNNING_EXECUTION',
        reason: `DUPLICATE_IDEMPOTENCY_KEY:${prev}`,
        shouldCreateDeadLetterTask: false,
        blockedByPrecommercialPolicy: false,
        duplicateBlocked: true,
      };
    }
  }

  if (depth >= maxDepth) {
    return {
      workflowCode: tpl.code,
      idempotencyKey: input.idempotencyKey,
      state: 'DEAD_LETTER',
      lifecycleStage: 'PENDING_EVENT',
      reason: `RECURSION_DEPTH_EXCEEDED:${depth}>=${maxDepth}`,
      shouldCreateDeadLetterTask: true,
      blockedByPrecommercialPolicy: false,
      duplicateBlocked: false,
    };
  }

  if (mode !== 'commercial' && (tpl.requiresExternalChannel || tpl.requiresFinancialSettlement)) {
    return {
      workflowCode: tpl.code,
      idempotencyKey: input.idempotencyKey,
      state: 'SKIPPED',
      lifecycleStage: 'CONFIGURED_RULE',
      reason: tpl.requiresFinancialSettlement
        ? 'BLOCKED_PRECOMMERCIAL_FINANCIAL_ACTION'
        : 'BLOCKED_PRECOMMERCIAL_EXTERNAL_CHANNEL',
      shouldCreateDeadLetterTask: false,
      blockedByPrecommercialPolicy: true,
      duplicateBlocked: false,
    };
  }

  if (input.simulateFailure) {
    if (attempt < maxRetries) {
      return {
        workflowCode: tpl.code,
        idempotencyKey: input.idempotencyKey,
        state: 'RETRYING',
        lifecycleStage: 'PENDING_EVENT',
        reason: `TRANSIENT_FAILURE_ATTEMPT_${attempt}_OF_${maxRetries}`,
        nextAttempt: attempt + 1,
        nextRetryDelayMs: computeRetryBackoffMs(attempt),
        shouldCreateDeadLetterTask: false,
        blockedByPrecommercialPolicy: false,
        duplicateBlocked: false,
      };
    }
    return {
      workflowCode: tpl.code,
      idempotencyKey: input.idempotencyKey,
      state: 'DEAD_LETTER',
      lifecycleStage: 'PENDING_EVENT',
      reason: `MAX_RETRIES_EXCEEDED:${maxRetries}`,
      shouldCreateDeadLetterTask: true,
      blockedByPrecommercialPolicy: false,
      duplicateBlocked: false,
    };
  }

  return {
    workflowCode: tpl.code,
    idempotencyKey: input.idempotencyKey,
    state: 'COMPLETED',
    lifecycleStage: 'COMPLETED_ACTION',
    shouldCreateDeadLetterTask: false,
    blockedByPrecommercialPolicy: false,
    duplicateBlocked: false,
  };
}

// =========================================================
// 1B. PERSISTENT OUTBOX, LEASE CLAIM & INTERNAL ACTIONS
// =========================================================

export interface PersistentAutomationEventInput {
  eventType: string;
  entityType: string;
  entityId: string;
  organizationId?: string | null;
  actorUid?: string | null;
  correlationId?: string;
  depth?: number;
  payload?: Record<string, unknown>;
  idempotencyKey?: string;
}

export interface PlannedInternalAction {
  collection: 'internalTasks' | 'notifications' | 'onboardingChecklists' | 'auditLogs';
  actionType: string;
  title: string;
  description: string;
  recipientScope: string;
  priority: 'low' | 'medium' | 'high';
  entityType: string;
  entityId: string;
  organizationId: string | null;
  actorUid: string;
  sourceEventId: string;
  idempotencyKey: string;
}

/**
 * Pure planner mapping internal business events to persisted internal actions.
 * Zero external providers (Email/SMS/Zalo) and zero real payouts.
 */
export function planInternalAutomationAction(params: {
  eventId: string;
  eventType: string;
  entityType: string;
  entityId: string;
  organizationId: string | null;
  actorUid: string;
  workflowCode: string;
  payload?: Record<string, unknown>;
}): PlannedInternalAction | null {
  const refCode = String(params.payload?.code || params.entityId);
  const idem = `${params.workflowCode}:${params.eventId}`;

  switch (params.eventType) {
    case 'lead.created':
      return {
        collection: 'notifications',
        actionType: 'internal_notification',
        title: `Lead mới ${refCode}`,
        description: `Hệ thống tiếp nhận yêu cầu tư vấn mới (${refCode}).`,
        recipientScope: 'role:sales_manager',
        priority: 'medium',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'lead.assigned':
    case 'lead.qualified':
      return {
        collection: 'internalTasks',
        actionType: 'lead_follow_up_task',
        title: `Follow-up Lead ${refCode}`,
        description: `Theo dõi và liên hệ khách hàng tiềm năng (${refCode}).`,
        recipientScope: String(params.payload?.ownerUid || 'role:sales_manager'),
        priority: 'medium',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'quote.created':
      return {
        collection: 'internalTasks',
        actionType: 'quote_review_task',
        title: `Rà soát báo giá ${refCode}`,
        description: `Kiểm tra SKU, chính sách giá và phạm vi triển khai cho báo giá ${refCode}.`,
        recipientScope: 'role:sales_manager',
        priority: 'high',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'order.created':
      return {
        collection: 'notifications',
        actionType: 'order_review_notification',
        title: `Đơn hàng mới chờ duyệt ${refCode}`,
        description: `Đơn hàng ${refCode} cần Sales/Finance xác nhận (precommercial).`,
        recipientScope: 'role:sales_manager',
        priority: 'high',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'order.confirmed':
      return {
        collection: 'internalTasks',
        actionType: 'work_order_creation_task',
        title: `Tạo Work Order triển khai ${refCode}`,
        description: `Phân công đội kỹ thuật tiếp nhận đơn hàng đã xác nhận ${refCode}.`,
        recipientScope: 'role:technical_staff',
        priority: 'high',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'order.fulfilled':
      return {
        collection: 'onboardingChecklists',
        actionType: 'onboarding_checklist_task',
        title: `Checklist Onboarding & Nghiệm thu ${refCode}`,
        description: `Hoàn tất bàn giao và gửi yêu cầu nghiệm thu nội bộ cho ${refCode}.`,
        recipientScope: 'role:technical_staff',
        priority: 'medium',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'ticket.created':
      return {
        collection: 'internalTasks',
        actionType: 'support_queue_task',
        title: `Ticket mới vào hàng đợi ${refCode}`,
        description: `Phân loại và phản hồi yêu cầu hỗ trợ ${refCode}.`,
        recipientScope: 'role:customer_support',
        priority: 'medium',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'ticket.sla_risk':
      return {
        collection: 'notifications',
        actionType: 'ticket_sla_warning',
        title: `Cảnh báo SLA Ticket ${refCode}`,
        description: `Ticket ${refCode} có nguy cơ vượt thời gian cam kết phản hồi.`,
        recipientScope: 'role:customer_support',
        priority: 'high',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'subscription.renewal_30d':
    case 'subscription.renewal_due':
      return {
        collection: 'internalTasks',
        actionType: 'renewal_follow_up_task',
        title: `Nhắc gia hạn thuê bao ${refCode}`,
        description: `Liên hệ khách hàng xác nhận kế hoạch gia hạn dịch vụ ${refCode}.`,
        recipientScope: 'role:sales_manager',
        priority: 'medium',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'partner.application_created':
      return {
        collection: 'internalTasks',
        actionType: 'partner_approval_task',
        title: `Duyệt hồ sơ đối tác ${refCode}`,
        description: `Kiểm tra thông tin pháp lý và phê duyệt hồ sơ đối tác ${refCode}.`,
        recipientScope: 'role:business_manager',
        priority: 'medium',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'data_quality.issue_found':
      return {
        collection: 'internalTasks',
        actionType: 'data_quality_admin_task',
        title: `Xử lý cảnh báo chất lượng dữ liệu ${refCode}`,
        description: `Kiểm tra SKU/giá/slug bị cảnh báo bởi Data Quality Center.`,
        recipientScope: 'role:system_admin',
        priority: 'medium',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    case 'referral.self_flag':
      return {
        collection: 'internalTasks',
        actionType: 'referral_fraud_review_task',
        title: `Kiểm duyệt nghi vấn tự giới thiệu ${refCode}`,
        description: `Xác minh quan hệ khách hàng/đối tác trước khi ghi nhận hoa hồng.`,
        recipientScope: 'role:system_admin',
        priority: 'high',
        entityType: params.entityType,
        entityId: params.entityId,
        organizationId: params.organizationId,
        actorUid: params.actorUid,
        sourceEventId: params.eventId,
        idempotencyKey: idem,
      };
    default:
      return null;
  }
}

export interface ClaimCandidateState {
  status: AutomationExecutionState;
  attempt: number;
  maxRetries: number;
  leaseExpiresAtMs: number | null;
  nextRetryAtMs: number | null;
}

/**
 * Pure lease-claim evaluator for transactional execution claims.
 * Supports atomic claim, expired-lease reclaim, retry scheduling, and duplicate protection.
 */
export function canClaimExecutionLease(
  state: ClaimCandidateState,
  nowMs: number
): { claimable: boolean; reason: string; isLeaseRecovery: boolean } {
  if (state.status === 'COMPLETED' || state.status === 'SKIPPED') {
    return { claimable: false, reason: `ALREADY_${state.status}`, isLeaseRecovery: false };
  }
  if (state.status === 'DEAD_LETTER') {
    return { claimable: false, reason: 'IN_DEAD_LETTER_REQUIRES_MANUAL_REPLAY', isLeaseRecovery: false };
  }
  if (state.status === 'RUNNING') {
    if (state.leaseExpiresAtMs !== null && state.leaseExpiresAtMs <= nowMs) {
      return { claimable: true, reason: 'EXPIRED_LEASE_RECLAIMED', isLeaseRecovery: true };
    }
    return { claimable: false, reason: 'LEASE_ACTIVE', isLeaseRecovery: false };
  }
  if (state.status === 'RETRYING' && state.nextRetryAtMs !== null && state.nextRetryAtMs > nowMs) {
    return { claimable: false, reason: 'RETRY_BACKOFF_NOT_DUE', isLeaseRecovery: false };
  }
  if (state.attempt >= state.maxRetries) {
    return { claimable: false, reason: 'MAX_RETRIES_EXHAUSTED', isLeaseRecovery: false };
  }
  return { claimable: true, reason: 'READY_TO_CLAIM', isLeaseRecovery: false };
}

/**
 * Writes a durable outbox event inside an existing Firestore business transaction.
 */
export function enqueueAutomationEventInTx(
  db: Firestore,
  tx: Transaction,
  input: PersistentAutomationEventInput
): string {
  const eventRef = db.collection('automationEvents').doc();
  const correlationId = input.correlationId || `corr_${crypto.randomBytes(6).toString('hex')}`;
  const idempotencyKey =
    input.idempotencyKey || `${input.eventType}:${input.entityType}:${input.entityId}`;

  tx.set(eventRef, {
    eventType: input.eventType,
    entityType: input.entityType,
    entityId: input.entityId,
    organizationId: input.organizationId || null,
    actorUid: input.actorUid || 'system',
    correlationId,
    depth: input.depth ?? 0,
    idempotencyKey,
    payload: input.payload || {},
    status: 'PENDING' as AutomationExecutionState,
    lifecycleStage: 'PENDING_EVENT' as AutomationLifecycleStage,
    attempt: 0,
    maxRetries: 3,
    leaseOwner: null,
    leaseExpiresAt: null,
    nextRetryAt: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return eventRef.id;
}

// =========================================================
// 2. V3.0 SERVER-SIDE KPI AGGREGATION (RBAC + Currency + Date)
// =========================================================

export interface KpiMetricValue<T = number> {
  value: T | null;
  status: 'COMPUTED' | 'NOT_AVAILABLE';
  reason?: string;
}

export interface CurrencyFinancialTotals {
  currency: string;
  pilotOrderValue: number;
  confirmedOrderValue: number;
  collectedRevenue: number;
  refundedAmount: number;
  canceledOrderValue: number;
  outstandingReceivables: number;
  mrrExclSetup: number | null;
  approvedCommissions: number;
}

export interface KpiOrderFixture {
  id: string;
  organizationId?: string | null;
  customerId?: string | null;
  customerEmail?: string | null;
  orderStatus?: string;
  paymentStatus?: string;
  currency?: string;
  totalFirstPayment?: number;
  collectedAmount?: number;
  refundedAmount?: number;
  setupFeeTotal?: number;
  recurringMonthlyAmount?: number;
  isPilot?: boolean;
  dataScope?: string;
  excludeFromCommercialRevenue?: boolean;
  createdAt?: string | null;
}

export interface KpiLeadFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
  createdAt?: string | null;
}

export interface KpiTicketFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
  createdAt?: string | null;
}

export interface KpiCommissionFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
  currency?: string;
  amount?: number;
  isPilot?: boolean;
  dataScope?: string;
  excludeFromCommercialRevenue?: boolean;
  createdAt?: string | null;
}

export interface KpiSubscriptionFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
  currency?: string;
  billingCycle?: 'monthly' | 'quarterly' | 'annually' | 'one_time' | 'project';
  monthlyRecurringAmount?: number;
  recurringPrice?: number;
}

export interface KpiCustomerFixture {
  id: string;
  organizationId?: string | null;
  createdAt?: string | null;
}

export interface ExecutiveKpiSummary {
  organizationScope: string;
  isGlobalView: boolean;
  timezone: string;
  startDate: string | null;
  endDate: string | null;
  primaryCurrency: string;
  mixedCurrenciesDetected: boolean;
  pageLimitReference: number;
  pageCount: number;
  filteredTotalOrders: number;
  globalTotalOrders: number | null; // null when caller lacks global permission (no cross-org leakage!)
  globalTotalLeads: number;
  totalCustomersEstimate: number | null;
  openTickets: number;
  activeSubscriptions: number;
  pilotOrderValue: number;
  excludedPilotOrdersCount: number;
  excludedPilotCommissionsCount: number;
  confirmedOrderValue: number;
  collectedRevenue: number;
  refundedAmount: number;
  canceledOrderValue: number;
  outstandingReceivables: number;
  mrrExclSetup: number | null;
  approvedCommissions: number;
  byCurrency: Record<string, CurrencyFinancialTotals>;
  metrics: {
    globalTotalOrders: KpiMetricValue<number>;
    totalCustomers: KpiMetricValue<number>;
    mrrExclSetup: KpiMetricValue<number>;
    collectedRevenue: KpiMetricValue<number>;
  };
  computedAt: string;
  source: 'fixture_aggregation' | 'firestore_server_aggregation';
  definitions: Record<string, string>;
}

const KPI_DEFINITIONS: Record<string, string> = {
  confirmedOrderValue: 'Tổng giá trị đơn hàng hợp lệ (confirmed/processing/in_progress/completed), LOẠI TRỪ đơn hủy.',
  collectedRevenue: 'Tổng tiền thực thu đã xác nhận (bao gồm thanh toán từng phần collectedAmount), trừ hoàn tiền.',
  refundedAmount: 'Tổng số tiền đã hoàn trả (refundedAmount hoặc đơn refunded).',
  canceledOrderValue: 'Giá trị đơn hàng bị hủy (tách riêng, không cộng vào confirmedOrderValue).',
  outstandingReceivables: 'confirmedOrderValue trừ (collectedRevenue + refundedAmount) >= 0.',
  mrrExclSetup: 'Doanh thu định kỳ hàng tháng từ thuê bao active, chuẩn hóa theo chu kỳ tháng/quý/năm, LOẠI TRỪ phí khởi tạo một lần.',
  globalTotalOrders: 'Chỉ trả về cho Quản trị viên hệ thống (analytics:read_global). Trả null với phạm vi tổ chức để tránh rò rỉ dữ liệu chéo.',
  byCurrency: 'Tách biệt hoàn toàn theo từng loại tiền tệ (VND/USD/...), tuyệt đối không cộng trộn.',
};

function normalizeDateMs(iso: string | null | undefined, endOfDay = false): number | null {
  if (!iso || typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed.length === 10 ? `${trimmed}T${endOfDay ? '23:59:59.999Z' : '00:00:00.000Z'}` : trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeMonthlyRecurring(sub: KpiSubscriptionFixture): number | null {
  if (typeof sub.monthlyRecurringAmount === 'number' && Number.isFinite(sub.monthlyRecurringAmount)) {
    return Math.max(0, sub.monthlyRecurringAmount);
  }
  if (typeof sub.recurringPrice === 'number' && Number.isFinite(sub.recurringPrice)) {
    if (sub.billingCycle === 'annually') return Math.round(sub.recurringPrice / 12);
    if (sub.billingCycle === 'quarterly') return Math.round(sub.recurringPrice / 3);
    if (sub.billingCycle === 'monthly' || !sub.billingCycle) return Math.max(0, sub.recurringPrice);
    return 0;
  }
  return null;
}

function isPilotOrNonCommercialRecord(item: {
  isPilot?: boolean;
  dataScope?: string;
  excludeFromCommercialRevenue?: boolean;
}): boolean {
  if (item.isPilot === true || item.excludeFromCommercialRevenue === true) return true;
  const scope = typeof item.dataScope === 'string' ? item.dataScope.trim().toLowerCase() : '';
  return scope === 'pilot' || scope === 'test' || scope === 'demo';
}

function getOrCreateCurrencyBucket(
  buckets: Record<string, CurrencyFinancialTotals>,
  rawCurrency?: string
): CurrencyFinancialTotals {
  const cur = (rawCurrency || 'VND').trim().toUpperCase() || 'VND';
  if (!buckets[cur]) {
    buckets[cur] = {
      currency: cur,
      pilotOrderValue: 0,
      confirmedOrderValue: 0,
      collectedRevenue: 0,
      refundedAmount: 0,
      canceledOrderValue: 0,
      outstandingReceivables: 0,
      mrrExclSetup: 0,
      approvedCommissions: 0,
    };
  }
  return buckets[cur];
}

export function aggregateExecutiveKpis(params: {
  orders: KpiOrderFixture[];
  leads: KpiLeadFixture[];
  tickets: KpiTicketFixture[];
  customers?: KpiCustomerFixture[];
  commissions?: KpiCommissionFixture[];
  subscriptions?: KpiSubscriptionFixture[];
  organizationId?: string | null;
  canViewGlobalTotal?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  timezone?: string;
  pageLimit?: number;
}): ExecutiveKpiSummary {
  const org = params.organizationId?.trim() || null;
  const canViewGlobal = params.canViewGlobalTotal ?? !org;
  const timezone = params.timezone?.trim() || 'Asia/Ho_Chi_Minh';
  const startMs = normalizeDateMs(params.startDate, false);
  const endMs = normalizeDateMs(params.endDate, true);

  const matchOrg = (item: { organizationId?: string | null }) =>
    !org || item.organizationId === org;
  const matchDate = (item: { createdAt?: string | null }) => {
    if (startMs === null && endMs === null) return true;
    const ts = normalizeDateMs(item.createdAt, false);
    if (ts === null) return false;
    if (startMs !== null && ts < startMs) return false;
    if (endMs !== null && ts > endMs) return false;
    return true;
  };

  const ordersFiltered = params.orders.filter((o) => matchOrg(o) && matchDate(o));
  const leadsFiltered = params.leads.filter((l) => matchOrg(l) && matchDate(l));
  const ticketsFiltered = params.tickets.filter((t) => matchOrg(t) && matchDate(t));
  const commsFiltered = (params.commissions || []).filter((c) => matchOrg(c) && matchDate(c));
  const subsFiltered = (params.subscriptions || []).filter(matchOrg);
  const customersFiltered = params.customers ? params.customers.filter(matchOrg) : null;

  const byCurrency: Record<string, CurrencyFinancialTotals> = {};
  let excludedPilotOrdersCount = 0;

  for (const o of ordersFiltered) {
    const bucket = getOrCreateCurrencyBucket(byCurrency, o.currency);
    const status = (o.orderStatus || '').toLowerCase();
    const payStatus = (o.paymentStatus || '').toLowerCase();
    const rawTotal = Number(o.totalFirstPayment || 0);
    const absTotal = Number.isFinite(rawTotal) ? Math.abs(rawTotal) : 0;

    // Mega 16 §10: Isolate pilot/demo/test orders from commercial KPI revenue
    if (isPilotOrNonCommercialRecord(o)) {
      excludedPilotOrdersCount += 1;
      if (status !== 'cancelled' && status !== 'canceled' && rawTotal > 0) {
        bucket.pilotOrderValue += rawTotal;
      }
      continue;
    }

    // Mega 16 §10: Preserve legitimate negative credit-note / refund adjustments
    if (rawTotal < 0) {
      bucket.refundedAmount += absTotal;
      bucket.collectedRevenue -= absTotal;
      continue;
    }

    const total = Math.max(0, rawTotal);

    if (status === 'cancelled' || status === 'canceled') {
      bucket.canceledOrderValue += total;
    } else if (
      status === 'confirmed' ||
      status === 'processing' ||
      status === 'in_progress' ||
      status === 'completed'
    ) {
      bucket.confirmedOrderValue += total;
    }

    const explicitRefund =
      typeof o.refundedAmount === 'number' && Number.isFinite(o.refundedAmount)
        ? Math.abs(o.refundedAmount)
        : payStatus === 'refunded' || status === 'refunded'
          ? total
          : 0;
    bucket.refundedAmount += explicitRefund;

    let grossCollected = 0;
    if (typeof o.collectedAmount === 'number' && Number.isFinite(o.collectedAmount)) {
      grossCollected = Math.max(0, o.collectedAmount);
    } else if (payStatus === 'paid') {
      grossCollected = total;
    }
    bucket.collectedRevenue += grossCollected - explicitRefund;
  }

  let activeSubscriptions = 0;
  let mrrMissingFields = false;
  for (const s of subsFiltered) {
    if ((s.status || '').toLowerCase() === 'active') {
      activeSubscriptions += 1;
      const monthly = normalizeMonthlyRecurring(s);
      const bucket = getOrCreateCurrencyBucket(byCurrency, s.currency);
      if (monthly === null) {
        mrrMissingFields = true;
      } else {
        bucket.mrrExclSetup = (bucket.mrrExclSetup ?? 0) + monthly;
      }
    }
  }

  let excludedPilotCommissionsCount = 0;
  for (const c of commsFiltered) {
    if (isPilotOrNonCommercialRecord(c)) {
      excludedPilotCommissionsCount += 1;
      continue;
    }
    const st = (c.status || '').toLowerCase();
    if (st === 'approved' || st === 'available' || st === 'paid') {
      const bucket = getOrCreateCurrencyBucket(byCurrency, c.currency);
      bucket.approvedCommissions += Math.max(0, Number(c.amount || 0));
    }
  }

  for (const bucket of Object.values(byCurrency)) {
    bucket.outstandingReceivables = Math.max(
      0,
      bucket.confirmedOrderValue - bucket.collectedRevenue - bucket.refundedAmount
    );
    if (mrrMissingFields && bucket.mrrExclSetup === 0) {
      bucket.mrrExclSetup = null;
    }
  }

  const currencyKeys = Object.keys(byCurrency);
  const mixedCurrenciesDetected = currencyKeys.length > 1;
  const primaryCurrency = currencyKeys.includes('VND') ? 'VND' : currencyKeys[0] || 'VND';
  const primary = byCurrency[primaryCurrency] || {
    currency: primaryCurrency,
    pilotOrderValue: 0,
    confirmedOrderValue: 0,
    collectedRevenue: 0,
    refundedAmount: 0,
    canceledOrderValue: 0,
    outstandingReceivables: 0,
    mrrExclSetup: subsFiltered.length > 0 && mrrMissingFields ? null : 0,
    approvedCommissions: 0,
  };

  const openTickets = ticketsFiltered.filter((t) => {
    const st = (t.status || '').toLowerCase();
    return st === 'open' || st === 'in_progress' || st === 'pending' || st === 'escalated' || st === 'waiting_customer';
  }).length;

  let customerCount: number | null = null;
  let customerMetric: KpiMetricValue<number>;
  if (customersFiltered !== null) {
    customerCount = customersFiltered.length;
    customerMetric = { value: customerCount, status: 'COMPUTED' };
  } else {
    const distinctIds = new Set<string>();
    for (const o of ordersFiltered) {
      if (o.customerId) distinctIds.add(`cid:${o.customerId}`);
      else if (o.customerEmail) distinctIds.add(`em:${o.customerEmail.toLowerCase()}`);
    }
    if (distinctIds.size > 0 || ordersFiltered.length === 0) {
      customerCount = distinctIds.size;
      customerMetric = {
        value: customerCount,
        status: distinctIds.size > 0 ? 'COMPUTED' : 'NOT_AVAILABLE',
        reason: distinctIds.size === 0 ? 'NO_CUSTOMER_RECORDS_IN_SCOPE' : 'DERIVED_FROM_DISTINCT_ORDER_CUSTOMERS',
      };
    } else {
      customerMetric = { value: null, status: 'NOT_AVAILABLE', reason: 'MISSING_CUSTOMER_IDENTIFIERS' };
    }
  }

  const mrrValue = activeSubscriptions > 0 && mrrMissingFields && primary.mrrExclSetup === null ? null : primary.mrrExclSetup ?? 0;
  const pageLimit = params.pageLimit ?? 100;
  const globalTotal = canViewGlobal ? params.orders.length : null;

  return {
    organizationScope: org || 'ALL',
    isGlobalView: canViewGlobal && !org,
    timezone,
    startDate: params.startDate || null,
    endDate: params.endDate || null,
    primaryCurrency,
    mixedCurrenciesDetected,
    pageLimitReference: pageLimit,
    pageCount: Math.min(ordersFiltered.length, pageLimit),
    filteredTotalOrders: ordersFiltered.length,
    globalTotalOrders: globalTotal,
    globalTotalLeads: leadsFiltered.length,
    totalCustomersEstimate: customerCount,
    openTickets,
    activeSubscriptions,
    pilotOrderValue: primary.pilotOrderValue,
    excludedPilotOrdersCount,
    excludedPilotCommissionsCount,
    confirmedOrderValue: primary.confirmedOrderValue,
    collectedRevenue: primary.collectedRevenue,
    refundedAmount: primary.refundedAmount,
    canceledOrderValue: primary.canceledOrderValue,
    outstandingReceivables: primary.outstandingReceivables,
    mrrExclSetup: mrrValue,
    approvedCommissions: primary.approvedCommissions,
    byCurrency,
    metrics: {
      globalTotalOrders:
        globalTotal !== null
          ? { value: globalTotal, status: 'COMPUTED' }
          : { value: null, status: 'NOT_AVAILABLE', reason: 'GLOBAL_SCOPE_PERMISSION_REQUIRED' },
      totalCustomers: customerMetric,
      mrrExclSetup:
        mrrValue !== null
          ? { value: mrrValue, status: 'COMPUTED' }
          : { value: null, status: 'NOT_AVAILABLE', reason: 'SUBSCRIPTION_MRR_FIELDS_MISSING' },
      collectedRevenue: { value: primary.collectedRevenue, status: 'COMPUTED' },
    },
    computedAt: new Date().toISOString(),
    source: 'fixture_aggregation',
    definitions: KPI_DEFINITIONS,
  };
}

export async function getServerExecutiveKpis(
  actor: AuthenticatedActor,
  requestedOrganizationId?: string | null,
  options?: { startDate?: string | null; endDate?: string | null; timezone?: string }
): Promise<ExecutiveKpiSummary> {
  assertActiveAuthenticatedActor(actor);

  const scopedOrg = resolveScopedOrganizationId(actor, requestedOrganizationId);
  const canViewGlobal = isGlobalAdminActor(actor) && hasPermission(actor.role, 'analytics:read_global');
  if (!canViewGlobal) {
    if (!scopedOrg || !hasOrgPermission(actor, scopedOrg, 'analytics:read')) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập KPI của tổ chức này.');
    }
  }
  const timezone = options?.timezone?.trim() || 'Asia/Ho_Chi_Minh';
  const startDate = options?.startDate || null;
  const endDate = options?.endDate || null;
  const startMs = normalizeDateMs(startDate, false);
  const endMs = normalizeDateMs(endDate, true);

  const db = requireAdminDb();
  const ordersCol = db.collection('orders');
  const leadsCol = db.collection('leads');
  const ticketsCol = db.collection('supportTickets');
  const subsCol = db.collection('subscriptions');
  const commCol = db.collection('commissionTransactions');
  const custCol = db.collection('customerProfiles');

  const ordersQuery = scopedOrg ? ordersCol.where('organizationId', '==', scopedOrg) : ordersCol;
  const leadsQuery = scopedOrg ? leadsCol.where('organizationId', '==', scopedOrg) : leadsCol;
  const ticketsQuery = scopedOrg ? ticketsCol.where('organizationId', '==', scopedOrg) : ticketsCol;
  const subsQuery = scopedOrg ? subsCol.where('organizationId', '==', scopedOrg) : subsCol;
  const commQuery = scopedOrg ? commCol.where('organizationId', '==', scopedOrg) : commCol;
  const custQuery = scopedOrg ? custCol.where('organizationId', '==', scopedOrg) : custCol;

  const [
    globalOrdersCountSnap,
    filteredOrdersCountSnap,
    leadsCountSnap,
    openTicketsCountSnap,
    customersCountSnap,
    ordersSnap,
    subsSnap,
    commSnap,
  ] = await Promise.all([
    canViewGlobal ? ordersCol.count().get() : Promise.resolve(null),
    ordersQuery.count().get(),
    leadsQuery.count().get(),
    ticketsQuery
      .where('status', 'in', ['open', 'in_progress', 'pending', 'escalated', 'waiting_customer'])
      .count()
      .get(),
    custQuery.count().get(),
    ordersQuery
      .select(
        'organizationId',
        'orderStatus',
        'paymentStatus',
        'currency',
        'totalFirstPayment',
        'collectedAmount',
        'refundedAmount',
        'isPilot',
        'dataScope',
        'excludeFromCommercialRevenue',
        'createdAt'
      )
      .limit(1000)
      .get(),
    subsQuery
      .where('status', '==', 'active')
      .select('organizationId', 'status', 'currency', 'billingCycle', 'monthlyRecurringAmount', 'recurringPrice')
      .limit(1000)
      .get(),
    commQuery
      .where('status', 'in', ['approved', 'available', 'paid'])
      .select('organizationId', 'status', 'currency', 'amount', 'isPilot', 'dataScope', 'excludeFromCommercialRevenue', 'createdAt')
      .limit(1000)
      .get(),
  ]);

  const toIso = (val: unknown): string | null => {
    if (val && typeof val === 'object' && typeof (val as { toDate?: () => Date }).toDate === 'function') {
      return (val as { toDate: () => Date }).toDate().toISOString();
    }
    return typeof val === 'string' ? val : null;
  };

  const ordersFixture: KpiOrderFixture[] = ordersSnap.docs.map((doc) => {
    const d = doc.data() || {};
    return {
      id: doc.id,
      organizationId: (d.organizationId as string | null) || null,
      orderStatus: typeof d.orderStatus === 'string' ? d.orderStatus : undefined,
      paymentStatus: typeof d.paymentStatus === 'string' ? d.paymentStatus : undefined,
      currency: typeof d.currency === 'string' ? d.currency : 'VND',
      totalFirstPayment: Number(d.totalFirstPayment || 0),
      collectedAmount: typeof d.collectedAmount === 'number' ? d.collectedAmount : undefined,
      refundedAmount: typeof d.refundedAmount === 'number' ? d.refundedAmount : undefined,
      isPilot: d.isPilot === true,
      dataScope: typeof d.dataScope === 'string' ? d.dataScope : undefined,
      excludeFromCommercialRevenue: d.excludeFromCommercialRevenue === true,
      createdAt: toIso(d.createdAt),
    };
  });

  const subsFixture: KpiSubscriptionFixture[] = subsSnap.docs.map((doc) => {
    const d = doc.data() || {};
    return {
      id: doc.id,
      organizationId: (d.organizationId as string | null) || null,
      status: typeof d.status === 'string' ? d.status : 'active',
      currency: typeof d.currency === 'string' ? d.currency : 'VND',
      billingCycle: d.billingCycle as KpiSubscriptionFixture['billingCycle'],
      monthlyRecurringAmount:
        typeof d.monthlyRecurringAmount === 'number' ? d.monthlyRecurringAmount : undefined,
      recurringPrice: typeof d.recurringPrice === 'number' ? d.recurringPrice : undefined,
    };
  });

  const commFixture: KpiCommissionFixture[] = commSnap.docs.map((doc) => {
    const d = doc.data() || {};
    return {
      id: doc.id,
      organizationId: (d.organizationId as string | null) || null,
      status: typeof d.status === 'string' ? d.status : undefined,
      currency: typeof d.currency === 'string' ? d.currency : 'VND',
      amount: Number(d.amount || 0),
      isPilot: d.isPilot === true,
      dataScope: typeof d.dataScope === 'string' ? d.dataScope : undefined,
      excludeFromCommercialRevenue: d.excludeFromCommercialRevenue === true,
      createdAt: toIso(d.createdAt),
    };
  });

  const aggregated = aggregateExecutiveKpis({
    orders: ordersFixture,
    leads: [],
    tickets: [],
    subscriptions: subsFixture,
    commissions: commFixture,
    organizationId: scopedOrg,
    canViewGlobalTotal: canViewGlobal,
    startDate,
    endDate,
    timezone,
    pageLimit: 100,
  });

  const filteredTotal = startMs === null && endMs === null
    ? filteredOrdersCountSnap.data().count
    : aggregated.filteredTotalOrders;
  const globalTotal = globalOrdersCountSnap ? globalOrdersCountSnap.data().count : null;
  const customerTotal = customersCountSnap.data().count;

  return {
    ...aggregated,
    pageCount: Math.min(filteredTotal, 100),
    filteredTotalOrders: filteredTotal,
    globalTotalOrders: globalTotal,
    globalTotalLeads: leadsCountSnap.data().count,
    totalCustomersEstimate: customerTotal,
    openTickets: openTicketsCountSnap.data().count,
    activeSubscriptions: subsSnap.size,
    metrics: {
      ...aggregated.metrics,
      globalTotalOrders:
        globalTotal !== null
          ? { value: globalTotal, status: 'COMPUTED' }
          : { value: null, status: 'NOT_AVAILABLE', reason: 'GLOBAL_SCOPE_PERMISSION_REQUIRED' },
      totalCustomers: {
        value: customerTotal,
        status: customerTotal > 0 ? 'COMPUTED' : 'NOT_AVAILABLE',
        reason: customerTotal === 0 ? 'NO_CUSTOMER_PROFILES_YET' : undefined,
      },
    },
    source: 'firestore_server_aggregation',
  };
}

// =========================================================
// 3. AFFILIATE / REFERRAL CODE VERIFICATION & COMMISSION
// =========================================================

export interface ReferralPartnerRecord {
  id: string;
  referralCode: string;
  status: 'active' | 'pending' | 'suspended' | 'rejected';
  ownerUid?: string | null;
  ownerEmail?: string | null;
  campaignId?: string | null;
  campaignActive?: boolean;
  campaignStartAt?: string | null;
  campaignEndAt?: string | null;
  attributionExpiresAt?: string | null;
  eligibleProductCodes?: string[] | null;
  displayName?: string;
}

export interface ReferralVerificationResult {
  code: string;
  valid: boolean;
  reason: string;
  partnerId?: string;
  partnerDisplayName?: string;
  campaignId?: string | null;
  preserveExistingOwner: boolean;
  attributionNote: string;
}

const REFERRAL_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{2,23}$/;

export function verifyReferralAttribution(params: {
  rawCode: string;
  partners: ReferralPartnerRecord[];
  actorUid?: string | null;
  actorEmail?: string | null;
  productCode?: string | null;
  existingCustomerPartnerId?: string | null;
  nowMs?: number;
  maskInternalPartnerMetadata?: boolean;
}): ReferralVerificationResult {
  const nowMs = params.nowMs ?? Date.now();
  const code = params.rawCode.trim().toUpperCase();
  const redact = (res: ReferralVerificationResult): ReferralVerificationResult => {
    if (!params.maskInternalPartnerMetadata) return res;
    return {
      code: res.code,
      valid: res.valid,
      reason: res.reason,
      preserveExistingOwner: res.preserveExistingOwner,
      attributionNote: res.attributionNote,
    };
  };

  if (!code || !REFERRAL_CODE_RE.test(code)) {
    return redact({
      code,
      valid: false,
      reason: 'INVALID_CODE_FORMAT',
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Mã giới thiệu không đúng định dạng (chỉ cho phép A-Z, 0-9, -, _, độ dài 3-24).',
    });
  }

  const partner = params.partners.find((p) => p.referralCode.trim().toUpperCase() === code);
  if (!partner) {
    return redact({
      code,
      valid: false,
      reason: 'PARTNER_NOT_FOUND',
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Không tìm thấy đối tác tương ứng với mã giới thiệu này.',
    });
  }

  if (partner.status !== 'active') {
    return redact({
      code,
      valid: false,
      reason: `PARTNER_STATUS_${partner.status.toUpperCase()}`,
      partnerId: partner.id,
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Đối tác hiện không ở trạng thái hoạt động nên mã giới thiệu chưa hợp lệ.',
    });
  }

  if (partner.campaignId && partner.campaignActive === false) {
    return redact({
      code,
      valid: false,
      reason: 'CAMPAIGN_INACTIVE',
      partnerId: partner.id,
      campaignId: partner.campaignId,
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Chiến dịch giới thiệu đã kết thúc hoặc tạm dừng.',
    });
  }

  if (partner.campaignStartAt) {
    const start = Date.parse(partner.campaignStartAt);
    if (Number.isFinite(start) && nowMs < start) {
      return redact({
        code,
        valid: false,
        reason: 'CAMPAIGN_NOT_STARTED',
        partnerId: partner.id,
        campaignId: partner.campaignId ?? null,
        preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
        attributionNote: 'Chiến dịch giới thiệu chưa đến thời gian bắt đầu.',
      });
    }
  }

  if (partner.campaignEndAt) {
    const end = Date.parse(partner.campaignEndAt);
    if (Number.isFinite(end) && nowMs > end) {
      return redact({
        code,
        valid: false,
        reason: 'CAMPAIGN_EXPIRED',
        partnerId: partner.id,
        campaignId: partner.campaignId ?? null,
        preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
        attributionNote: 'Chiến dịch giới thiệu đã hết hạn.',
      });
    }
  }

  if (partner.attributionExpiresAt) {
    const exp = Date.parse(partner.attributionExpiresAt);
    if (Number.isFinite(exp) && nowMs > exp) {
      return redact({
        code,
        valid: false,
        reason: 'ATTRIBUTION_EXPIRED',
        partnerId: partner.id,
        preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
        attributionNote: 'Thời hạn ghi nhận attribution cho mã này đã hết.',
      });
    }
  }

  if (
    params.productCode &&
    Array.isArray(partner.eligibleProductCodes) &&
    partner.eligibleProductCodes.length > 0 &&
    !partner.eligibleProductCodes.includes(params.productCode)
  ) {
    return redact({
      code,
      valid: false,
      reason: 'PRODUCT_NOT_ELIGIBLE',
      partnerId: partner.id,
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Sản phẩm này không thuộc danh mục áp dụng hoa hồng của chiến dịch.',
    });
  }

  const sameUid = Boolean(params.actorUid && partner.ownerUid && params.actorUid === partner.ownerUid);
  const sameEmail = Boolean(
    params.actorEmail &&
      partner.ownerEmail &&
      params.actorEmail.trim().toLowerCase() === partner.ownerEmail.trim().toLowerCase()
  );
  if (sameUid || sameEmail) {
    return redact({
      code,
      valid: false,
      reason: 'SELF_REFERRAL_BLOCKED',
      partnerId: partner.id,
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Không cho phép tự giới thiệu chính tài khoản của đối tác (đã gắn cờ WF018).',
    });
  }

  if (params.existingCustomerPartnerId && params.existingCustomerPartnerId !== partner.id) {
    return redact({
      code,
      valid: false,
      reason: 'EXISTING_PARTNER_OWNERSHIP_PRESERVED',
      partnerId: params.existingCustomerPartnerId,
      preserveExistingOwner: true,
      attributionNote: 'Khách hàng đã thuộc quyền chăm sóc của đối tác gốc; không ghi đè hoa hồng.',
    });
  }

  return redact({
    code,
    valid: true,
    reason: 'VERIFIED',
    partnerId: partner.id,
    partnerDisplayName: partner.displayName,
    campaignId: partner.campaignId ?? null,
    preserveExistingOwner: false,
    attributionNote: 'Mã giới thiệu hợp lệ và sẵn sàng ghi nhận chuỗi Lead → Quote → Order.',
  });
}

export interface CommissionEstimateRecord {
  ruleId: string;
  ruleVersion: number;
  orderRef: string;
  currency: string;
  eligibleAmount: number;
  ratePercent: number;
  estimatedCommission: number;
  status: 'PENDING_ESTIMATE' | 'REVERSED' | 'BLOCKED_DUPLICATE';
  calculationBreakdown: string;
  realPayoutEnabled: false;
  autoSettlementEnabled: false;
}

export function computeCommissionEstimate(params: {
  ruleId: string;
  ruleVersion: number;
  orderRef: string;
  currency: string;
  eligibleAmount: number;
  ratePercent: number;
  orderStatus?: string;
  paymentStatus?: string;
  existingConvertedOrderRefs?: string[];
}): CommissionEstimateRecord {
  if ((params.existingConvertedOrderRefs || []).includes(params.orderRef)) {
    return {
      ruleId: params.ruleId,
      ruleVersion: params.ruleVersion,
      orderRef: params.orderRef,
      currency: params.currency,
      eligibleAmount: 0,
      ratePercent: params.ratePercent,
      estimatedCommission: 0,
      status: 'BLOCKED_DUPLICATE',
      calculationBreakdown: `Chặn trùng chuyển đổi cho đơn ${params.orderRef}.`,
      realPayoutEnabled: false,
      autoSettlementEnabled: false,
    };
  }
  const st = (params.orderStatus || '').toLowerCase();
  const pay = (params.paymentStatus || '').toLowerCase();
  if (st === 'cancelled' || st === 'canceled' || st === 'refunded' || pay === 'refunded') {
    return {
      ruleId: params.ruleId,
      ruleVersion: params.ruleVersion,
      orderRef: params.orderRef,
      currency: params.currency,
      eligibleAmount: Math.max(0, Math.round(params.eligibleAmount)),
      ratePercent: params.ratePercent,
      estimatedCommission: 0,
      status: 'REVERSED',
      calculationBreakdown: `Hoàn/hủy hoa hồng ước tính do đơn ${params.orderRef} ở trạng thái ${st || pay}.`,
      realPayoutEnabled: false,
      autoSettlementEnabled: false,
    };
  }
  const safeBase = Math.max(0, Math.round(params.eligibleAmount));
  const safeRate = Math.max(0, Math.min(50, params.ratePercent));
  const estimated = Math.round((safeBase * safeRate) / 100);
  return {
    ruleId: params.ruleId,
    ruleVersion: params.ruleVersion,
    orderRef: params.orderRef,
    currency: params.currency,
    eligibleAmount: safeBase,
    ratePercent: safeRate,
    estimatedCommission: estimated,
    status: 'PENDING_ESTIMATE',
    calculationBreakdown: `${safeBase.toLocaleString('vi-VN')} ${params.currency} × ${safeRate}% = ${estimated.toLocaleString('vi-VN')} ${params.currency} (chưa quyết toán).`,
    realPayoutEnabled: false,
    autoSettlementEnabled: false,
  };
}

export async function verifyReferralCodeFromServer(
  rawCode: string,
  actor?: { uid?: string | null; email?: string | null; isAuthenticated?: boolean }
): Promise<ReferralVerificationResult & { verifiedBy: 'firestore' }> {
  const code = rawCode.trim().toUpperCase();
  if (!REFERRAL_CODE_RE.test(code)) {
    return {
      ...verifyReferralAttribution({
        rawCode: code,
        partners: [],
        actorUid: actor?.uid,
        actorEmail: actor?.email,
        maskInternalPartnerMetadata: !actor?.isAuthenticated,
      }),
      verifiedBy: 'firestore',
    };
  }
  const db = requireAdminDb();
  const snap = await db.collection('partnerProfiles').where('referralCode', '==', code).limit(1).get();
  const partners: ReferralPartnerRecord[] = snap.docs.map((doc) => {
    const d = doc.data() || {};
    return {
      id: doc.id,
      referralCode: String(d.referralCode || ''),
      status: (d.status || 'pending') as ReferralPartnerRecord['status'],
      ownerUid: d.ownerUid || null,
      ownerEmail: typeof d.ownerEmail === 'string' ? d.ownerEmail : null,
      campaignId: d.campaignId || null,
      campaignActive: d.campaignActive !== false,
      campaignStartAt: typeof d.campaignStartAt === 'string' ? d.campaignStartAt : null,
      campaignEndAt: typeof d.campaignEndAt === 'string' ? d.campaignEndAt : null,
      attributionExpiresAt: typeof d.attributionExpiresAt === 'string' ? d.attributionExpiresAt : null,
      eligibleProductCodes: Array.isArray(d.eligibleProductCodes)
        ? (d.eligibleProductCodes as string[])
        : null,
      displayName: typeof d.displayName === 'string' ? d.displayName : undefined,
    };
  });

  return {
    ...verifyReferralAttribution({
      rawCode: code,
      partners,
      actorUid: actor?.uid,
      actorEmail: actor?.email,
      maskInternalPartnerMetadata: !actor?.isAuthenticated,
    }),
    verifiedBy: 'firestore',
  };
}

// =========================================================
// 4. PERSISTENT AUTOMATION CENTER API (Firestore-backed)
// =========================================================

export async function listAutomationState(actor: AuthenticatedActor) {
  assertActiveAuthenticatedActor(actor);
  if (!hasPermission(actor.role, 'automation:manage')) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập Automation Center.');
  }
  const db = requireAdminDb();
  const [rulesSnap, eventsSnap, execSnap, failSnap] = await Promise.all([
    db.collection('automationRules').orderBy('updatedAt', 'desc').limit(100).get(),
    db.collection('automationEvents').orderBy('createdAt', 'desc').limit(50).get(),
    db.collection('automationExecutions').orderBy('createdAt', 'desc').limit(50).get(),
    db.collection('automationFailures').orderBy('createdAt', 'desc').limit(50).get(),
  ]);
  return {
    templates: AUTOMATION_WORKFLOW_TEMPLATES_20,
    rules: rulesSnap.docs.map((d) => serializeDocData(d.id, d.data())),
    events: eventsSnap.docs.map((d) => serializeDocData(d.id, d.data())),
    executions: execSnap.docs.map((d) => serializeDocData(d.id, d.data())),
    failures: failSnap.docs.map((d) => serializeDocData(d.id, d.data())),
    schedulerStatus: 'not_configured' as const,
    schedulerNote:
      'Chưa kết nối external cron/scheduler thật; không giả lập background job. Admin có thể chạy thủ công batch sự kiện đến hạn.',
    persisted: true,
  };
}

export async function saveAutomationRule(
  actor: AuthenticatedActor,
  payload: { code: string; enabled: boolean; note?: string }
) {
  assertActiveAuthenticatedActor(actor);
  if (!hasPermission(actor.role, 'automation:manage')) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thay đổi quy tắc tự động hóa.');
  }
  const tpl = AUTOMATION_WORKFLOW_TEMPLATES_20.find((t) => t.code === payload.code);
  if (!tpl) {
    throw new AppError(400, 'VALIDATION_ERROR', `Không tìm thấy workflow template ${payload.code}.`);
  }
  const mode = getServerBusinessMode();
  if (mode !== 'commercial' && payload.enabled && (tpl.requiresExternalChannel || tpl.requiresFinancialSettlement)) {
    throw new AppError(
      409,
      'POLICY_LOCKED',
      `Không thể bật ${tpl.code} trong chế độ ${mode} do yêu cầu kênh ngoài hoặc quyết toán tài chính thật.`
    );
  }
  const db = requireAdminDb();
  const ruleRef = db.collection('automationRules').doc(tpl.code);
  const verRef = db.collection('automationVersions').doc();
  const nowIso = new Date().toISOString();

  await db.runTransaction(async (tx) => {
    tx.set(
      ruleRef,
      {
        code: tpl.code,
        version: tpl.version,
        name: tpl.name,
        trigger: tpl.trigger,
        enabled: payload.enabled,
        lifecycleStage: 'CONFIGURED_RULE' as AutomationLifecycleStage,
        note: (payload.note || '').slice(0, 500),
        updatedBy: actor.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    tx.set(verRef, {
      ruleCode: tpl.code,
      version: tpl.version,
      enabled: payload.enabled,
      note: (payload.note || '').slice(0, 500),
      actorUid: actor.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    code: tpl.code,
    version: tpl.version,
    enabled: payload.enabled,
    savedAt: nowIso,
    persisted: true,
  };
}

/**
 * Manually processes up to `batchSize` (max 20) due persistent events from `automationEvents`.
 * Uses atomic transaction lease claim, idempotency guard, bounded retry, and dead-letter escalation.
 */
export async function processAutomationEventBatch(
  actor: AuthenticatedActor,
  batchSize = 10
) {
  assertActiveAuthenticatedActor(actor);
  if (!hasPermission(actor.role, 'automation:manage')) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền chạy tác vụ tự động hóa.');
  }
  const safeBatch = Math.max(1, Math.min(20, Math.floor(batchSize)));
  const db = requireAdminDb();
  const nowMs = Date.now();
  const leaseOwner = `admin_run:${actor.uid}:${nowMs}`;
  const leaseMs = 60_000;

  const snap = await db
    .collection('automationEvents')
    .where('status', 'in', ['PENDING', 'RETRYING', 'RUNNING'])
    .limit(safeBatch)
    .get();

  const summary = {
    scanned: snap.size,
    completed: 0,
    skipped: 0,
    retrying: 0,
    deadLetter: 0,
    processedEventIds: [] as string[],
  };

  for (const eventDoc of snap.docs) {
    const claimed = await db.runTransaction(async (tx) => {
      const ref = db.collection('automationEvents').doc(eventDoc.id);
      const fresh = await tx.get(ref);
      if (!fresh.exists) return null;
      const d = fresh.data() || {};
      const leaseExp =
        typeof d.leaseExpiresAt === 'string' ? Date.parse(d.leaseExpiresAt) : null;
      const nextRetry =
        typeof d.nextRetryAt === 'string' ? Date.parse(d.nextRetryAt) : null;

      const check = canClaimExecutionLease(
        {
          status: (d.status || 'PENDING') as AutomationExecutionState,
          attempt: Number(d.attempt || 0),
          maxRetries: Number(d.maxRetries || 3),
          leaseExpiresAtMs: Number.isFinite(leaseExp as number) ? leaseExp : null,
          nextRetryAtMs: Number.isFinite(nextRetry as number) ? nextRetry : null,
        },
        nowMs
      );
      if (!check.claimable) return null;

      tx.update(ref, {
        status: 'RUNNING' as AutomationExecutionState,
        lifecycleStage: 'RUNNING_EXECUTION' as AutomationLifecycleStage,
        attempt: Number(d.attempt || 0) + 1,
        leaseOwner,
        leaseExpiresAt: new Date(nowMs + leaseMs).toISOString(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return {
        id: fresh.id,
        eventType: String(d.eventType || ''),
        entityType: String(d.entityType || ''),
        entityId: String(d.entityId || ''),
        organizationId: (d.organizationId as string | null) || null,
        actorUid: String(d.actorUid || 'system'),
        depth: Number(d.depth || 0),
        attempt: Number(d.attempt || 0) + 1,
        maxRetries: Number(d.maxRetries || 3),
        payload: (d.payload || {}) as Record<string, unknown>,
      };
    });

    if (!claimed) {
      summary.skipped += 1;
      continue;
    }

    summary.processedEventIds.push(claimed.id);
    const tpl = AUTOMATION_WORKFLOW_TEMPLATES_20.find((t) => t.trigger === claimed.eventType);
    const idemKey = `${tpl?.code || 'WF'}:${claimed.id}`;
    const evalRes = evaluateAutomationExecution({
      workflowCode: tpl?.code || 'UNKNOWN',
      idempotencyKey: idemKey,
      depth: claimed.depth,
      attempt: claimed.attempt,
      maxRetries: claimed.maxRetries,
      businessMode: getServerBusinessMode(),
    });

    await db.runTransaction(async (tx) => {
      const eventRef = db.collection('automationEvents').doc(claimed.id);
      const execRef = db.collection('automationExecutions').doc();

      if (evalRes.state === 'SKIPPED') {
        tx.update(eventRef, {
          status: 'SKIPPED',
          leaseOwner: null,
          leaseExpiresAt: null,
          lastReason: evalRes.reason || null,
          updatedAt: FieldValue.serverTimestamp(),
        });
        tx.set(execRef, {
          eventId: claimed.id,
          workflowCode: evalRes.workflowCode,
          idempotencyKey: idemKey,
          organizationId: claimed.organizationId,
          status: 'SKIPPED',
          reason: evalRes.reason || null,
          actorUid: actor.uid,
          createdAt: FieldValue.serverTimestamp(),
        });
        summary.skipped += 1;
        return;
      }

      if (evalRes.state === 'DEAD_LETTER' || evalRes.state === 'FAILED') {
        tx.update(eventRef, {
          status: 'DEAD_LETTER',
          leaseOwner: null,
          leaseExpiresAt: null,
          lastReason: evalRes.reason || 'FAILED',
          updatedAt: FieldValue.serverTimestamp(),
        });
        tx.set(db.collection('automationFailures').doc(), {
          eventId: claimed.id,
          workflowCode: evalRes.workflowCode,
          organizationId: claimed.organizationId,
          reason: evalRes.reason || 'FAILED',
          attempt: claimed.attempt,
          replayed: false,
          createdAt: FieldValue.serverTimestamp(),
        });
        summary.deadLetter += 1;
        return;
      }

      const plan = planInternalAutomationAction({
        eventId: claimed.id,
        eventType: claimed.eventType,
        entityType: claimed.entityType,
        entityId: claimed.entityId,
        organizationId: claimed.organizationId,
        actorUid: claimed.actorUid,
        workflowCode: evalRes.workflowCode,
        payload: claimed.payload,
      });

      if (!plan) {
        tx.update(eventRef, {
          status: 'SKIPPED',
          leaseOwner: null,
          leaseExpiresAt: null,
          lastReason: 'NO_INTERNAL_ACTION_HANDLER',
          updatedAt: FieldValue.serverTimestamp(),
        });
        summary.skipped += 1;
        return;
      }

      const actionRef = db.collection(plan.collection).doc(idemKey.replace(/[^a-zA-Z0-9_\-:]/g, '_'));
      const existingAction = await tx.get(actionRef);
      if (!existingAction.exists) {
        tx.set(actionRef, {
          title: plan.title,
          description: plan.description,
          message: plan.description,
          actionType: plan.actionType,
          recipientScope: plan.recipientScope,
          priority: plan.priority,
          entityType: plan.entityType,
          entityId: plan.entityId,
          organizationId: plan.organizationId,
          actorUid: plan.actorUid,
          sourceEventId: plan.sourceEventId,
          idempotencyKey: plan.idempotencyKey,
          status: 'open',
          read: false,
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      tx.update(eventRef, {
        status: 'COMPLETED',
        lifecycleStage: 'COMPLETED_ACTION',
        leaseOwner: null,
        leaseExpiresAt: null,
        actionDocPath: `${plan.collection}/${actionRef.id}`,
        completedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      tx.set(execRef, {
        eventId: claimed.id,
        workflowCode: evalRes.workflowCode,
        workflowVersion: tpl?.version || 1,
        idempotencyKey: idemKey,
        organizationId: claimed.organizationId,
        actionDocPath: `${plan.collection}/${actionRef.id}`,
        status: 'COMPLETED',
        lifecycleStage: 'COMPLETED_ACTION',
        actorUid: actor.uid,
        createdAt: FieldValue.serverTimestamp(),
      });
      summary.completed += 1;
    });
  }

  return {
    ...summary,
    schedulerStatus: 'not_configured' as const,
    executedAt: new Date().toISOString(),
  };
}

export async function replayDeadLetterEvent(actor: AuthenticatedActor, eventId: string) {
  assertActiveAuthenticatedActor(actor);
  if (!hasPermission(actor.role, 'automation:replay')) {
    throw new AppError(403, 'FORBIDDEN', 'Chỉ Quản trị viên hệ thống mới có quyền replay dead-letter event.');
  }
  const db = requireAdminDb();
  const ref = db.collection('automationEvents').doc(eventId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy automation event.');
    const cur = snap.data() || {};
    if (cur.status !== 'DEAD_LETTER' && cur.status !== 'FAILED') {
      throw new AppError(409, 'CONFLICT', 'Chỉ có thể replay sự kiện ở trạng thái DEAD_LETTER hoặc FAILED.');
    }
    tx.update(ref, {
      status: 'PENDING',
      lifecycleStage: 'PENDING_EVENT',
      attempt: 0,
      leaseOwner: null,
      leaseExpiresAt: null,
      nextRetryAt: null,
      replayedBy: actor.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { eventId, status: 'PENDING', replayedBy: actor.uid };
}
