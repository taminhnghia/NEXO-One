import { FieldValue } from 'firebase-admin/firestore';
import { getServerBusinessMode } from '../envConfig.js';
import type { AuthenticatedActor } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';
import { requireAdminDb, serializeDocData } from '../lib/firestore.js';
import { hasPermission } from '../lib/permissions.js';

// =========================================================
// 1. V2.5 AUTOMATION WORKFLOW TEMPLATES (WF001 - WF020)
// =========================================================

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
  name: string;
  trigger: string;
  category: 'CRM' | 'ORDER' | 'BILLING' | 'RENEWAL' | 'SUPPORT' | 'PARTNER' | 'OPS' | 'SECURITY';
  actionSummary: string;
  requiresExternalChannel: boolean;
  requiresFinancialSettlement: boolean;
  defaultEnabled: boolean;
  maxRetries: number;
  defaultRisk: 'low' | 'medium' | 'high';
}

export const AUTOMATION_WORKFLOW_TEMPLATES_20: AutomationWorkflowTemplate[] = [
  { code: 'WF001', name: 'Tiếp nhận Lead mới', trigger: 'lead.created', category: 'CRM', actionSummary: 'Tạo thông báo nội bộ cho Sales & ghi nhật ký nguồn', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF002', name: 'Chấm điểm Lead tự động', trigger: 'lead.scored', category: 'CRM', actionSummary: 'Tính điểm ưu tiên theo tiêu chí minh bạch', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF003', name: 'Phân công Lead doanh nghiệp', trigger: 'lead.qualified', category: 'CRM', actionSummary: 'Tạo internal task cho Sales Manager xem xét phân công', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF004', name: 'Nhắc follow-up Lead 24h', trigger: 'lead.stale_24h', category: 'CRM', actionSummary: 'Gắn nhắc việc nội bộ (cần scheduler thực để chạy tự động)', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF005', name: 'Yêu cầu báo giá mới', trigger: 'quote.created', category: 'CRM', actionSummary: 'Tạo thông báo Sales & kiểm tra SKU hợp lệ', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF006', name: 'Nhắc báo giá sắp hết hạn', trigger: 'quote.expiring_soon', category: 'CRM', actionSummary: 'Tạo internal task nhắc Sales xác nhận khách', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF007', name: 'Tạo đơn hàng chờ duyệt', trigger: 'order.created', category: 'ORDER', actionSummary: 'Ghi orderEvent & thông báo Sales/Finance nội bộ', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF008', name: 'Gửi email xác nhận đơn hàng', trigger: 'order.confirmed', category: 'ORDER', actionSummary: 'KHÓA ở precommercial (chưa cấu hình nhà cung cấp email thật)', requiresExternalChannel: true, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF009', name: 'Cảnh báo thanh toán quá hạn', trigger: 'payment.overdue', category: 'BILLING', actionSummary: 'Tạo internal task cho bộ phận Tài chính đối chiếu', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF010', name: 'Ghi nhận đối soát thanh toán thủ công', trigger: 'payment.verified', category: 'BILLING', actionSummary: 'Đánh dấu kiểm tra kế toán (không tự xuất hóa đơn)', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'high' },
  { code: 'WF011', name: 'Checklist bàn giao Onboarding', trigger: 'order.fulfilled', category: 'OPS', actionSummary: 'Sinh checklist onboarding cho đội triển khai', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF012', name: 'Nhắc gia hạn thuê bao T-30', trigger: 'subscription.renewal_30d', category: 'RENEWAL', actionSummary: 'Tạo thông báo nội bộ & đánh dấu cần liên hệ', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF013', name: 'Nhắc gia hạn thuê bao T-7 (Zalo/SMS)', trigger: 'subscription.renewal_7d', category: 'RENEWAL', actionSummary: 'KHÓA ở precommercial (chưa cấu hình SMS/Zalo thật)', requiresExternalChannel: true, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF014', name: 'Ticket mới vượt SLA', trigger: 'ticket.sla_risk', category: 'SUPPORT', actionSummary: 'Cảnh báo nội bộ cho Trưởng bộ phận Hỗ trợ', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'low' },
  { code: 'WF015', name: 'Khảo sát hài lòng sau đóng Ticket', trigger: 'ticket.resolved', category: 'SUPPORT', actionSummary: 'Lưu yêu cầu CSAT nội bộ (email khách khóa ở precommercial)', requiresExternalChannel: true, requiresFinancialSettlement: false, defaultEnabled: false, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF016', name: 'Ghi nhận hoa hồng chờ duyệt', trigger: 'commission.accrued', category: 'PARTNER', actionSummary: 'KHÓA tự động quyết toán ở precommercial (AUTO_SETTLEMENT_ENABLED=false)', requiresExternalChannel: false, requiresFinancialSettlement: true, defaultEnabled: false, maxRetries: 2, defaultRisk: 'high' },
  { code: 'WF017', name: 'Chi trả đối tác tự động', trigger: 'payout.requested', category: 'PARTNER', actionSummary: 'KHÓA tuyệt đối ở precommercial (REAL_PAYOUT_ENABLED=false)', requiresExternalChannel: false, requiresFinancialSettlement: true, defaultEnabled: false, maxRetries: 1, defaultRisk: 'high' },
  { code: 'WF018', name: 'Cảnh báo nghi vấn tự giới thiệu', trigger: 'referral.self_flag', category: 'SECURITY', actionSummary: 'Gắn cờ kiểm duyệt Affiliate & tạo audit log', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 3, defaultRisk: 'medium' },
  { code: 'WF019', name: 'Cảnh báo lỗi dữ liệu SKU/Giá', trigger: 'data_quality.issue_found', category: 'OPS', actionSummary: 'Tạo internal task kiểm tra sản phẩm thiếu giá duyệt', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 2, defaultRisk: 'low' },
  { code: 'WF020', name: 'Theo dõi Dead-letter Automation', trigger: 'automation.dead_letter', category: 'SECURITY', actionSummary: 'Ghi cảnh báo cho System Admin xem xét replay thủ công', requiresExternalChannel: false, requiresFinancialSettlement: false, defaultEnabled: true, maxRetries: 1, defaultRisk: 'medium' },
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
  reason?: string;
  nextAttempt?: number;
  shouldCreateDeadLetterTask: boolean;
  blockedByPrecommercialPolicy: boolean;
  duplicateBlocked: boolean;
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
        reason: `TRANSIENT_FAILURE_ATTEMPT_${attempt}_OF_${maxRetries}`,
        nextAttempt: attempt + 1,
        shouldCreateDeadLetterTask: false,
        blockedByPrecommercialPolicy: false,
        duplicateBlocked: false,
      };
    }
    return {
      workflowCode: tpl.code,
      idempotencyKey: input.idempotencyKey,
      state: 'DEAD_LETTER',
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
    shouldCreateDeadLetterTask: false,
    blockedByPrecommercialPolicy: false,
    duplicateBlocked: false,
  };
}

// =========================================================
// 2. SERVER-SIDE KPI AGGREGATION (Global != Page Limit)
// =========================================================

export interface KpiOrderFixture {
  id: string;
  organizationId?: string | null;
  orderStatus?: string;
  paymentStatus?: string;
  totalFirstPayment?: number;
  collectedAmount?: number;
  setupFeeTotal?: number;
  recurringMonthlyAmount?: number;
}

export interface KpiLeadFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
}

export interface KpiTicketFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
}

export interface KpiCommissionFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
  amount?: number;
}

export interface KpiSubscriptionFixture {
  id: string;
  organizationId?: string | null;
  status?: string;
  monthlyRecurringAmount?: number;
}

export interface ExecutiveKpiSummary {
  organizationScope: string;
  pageLimitReference: number;
  pageCount: number;
  filteredTotalOrders: number;
  globalTotalOrders: number;
  globalTotalLeads: number;
  totalCustomersEstimate: number;
  openTickets: number;
  activeSubscriptions: number;
  confirmedOrderValue: number;
  collectedRevenue: number;
  outstandingReceivables: number;
  mrrExclSetup: number;
  approvedCommissions: number;
  computedAt: string;
  source: 'fixture_aggregation' | 'firestore_server_aggregation';
  definitions: Record<string, string>;
}

const KPI_DEFINITIONS: Record<string, string> = {
  confirmedOrderValue: 'Tổng giá trị đơn hàng ở trạng thái confirmed/processing/completed (KHÔNG gồm đơn hủy).',
  collectedRevenue: 'Chỉ tính số tiền đã xác nhận thanh toán (paid/partial collectedAmount).',
  outstandingReceivables: 'confirmedOrderValue trừ collectedRevenue (công nợ còn lại >= 0).',
  mrrExclSetup: 'Doanh thu định kỳ hàng tháng từ thuê bao active (LOẠI TRỪ phí khởi tạo một lần).',
  globalTotalOrders: 'Tổng số đơn hàng toàn hệ thống/phạm vi, KHÔNG giới hạn bởi kích thước trang (limit=100).',
};

export function aggregateExecutiveKpis(params: {
  orders: KpiOrderFixture[];
  leads: KpiLeadFixture[];
  tickets: KpiTicketFixture[];
  commissions?: KpiCommissionFixture[];
  subscriptions?: KpiSubscriptionFixture[];
  organizationId?: string | null;
  pageLimit?: number;
}): ExecutiveKpiSummary {
  const org = params.organizationId?.trim() || null;
  const matchOrg = (item: { organizationId?: string | null }) =>
    !org || item.organizationId === org;

  const ordersFiltered = params.orders.filter(matchOrg);
  const leadsFiltered = params.leads.filter(matchOrg);
  const ticketsFiltered = params.tickets.filter(matchOrg);
  const commsFiltered = (params.commissions || []).filter(matchOrg);
  const subsFiltered = (params.subscriptions || []).filter(matchOrg);

  let confirmedOrderValue = 0;
  let collectedRevenue = 0;
  for (const o of ordersFiltered) {
    const status = (o.orderStatus || '').toLowerCase();
    const payStatus = (o.paymentStatus || '').toLowerCase();
    const total = Number(o.totalFirstPayment || 0);
    if (status === 'confirmed' || status === 'processing' || status === 'completed') {
      confirmedOrderValue += total;
    }
    if (typeof o.collectedAmount === 'number') {
      collectedRevenue += Math.max(0, o.collectedAmount);
    } else if (payStatus === 'paid') {
      collectedRevenue += total;
    }
  }

  const outstandingReceivables = Math.max(0, confirmedOrderValue - collectedRevenue);

  let activeSubscriptions = 0;
  let mrrExclSetup = 0;
  for (const s of subsFiltered) {
    if ((s.status || '').toLowerCase() === 'active') {
      activeSubscriptions += 1;
      mrrExclSetup += Math.max(0, Number(s.monthlyRecurringAmount || 0));
    }
  }

  let approvedCommissions = 0;
  for (const c of commsFiltered) {
    const st = (c.status || '').toLowerCase();
    if (st === 'approved' || st === 'available' || st === 'paid') {
      approvedCommissions += Math.max(0, Number(c.amount || 0));
    }
  }

  const openTickets = ticketsFiltered.filter((t) => {
    const st = (t.status || '').toLowerCase();
    return st === 'open' || st === 'in_progress' || st === 'pending' || st === 'escalated';
  }).length;

  const pageLimit = params.pageLimit ?? 100;

  return {
    organizationScope: org || 'ALL',
    pageLimitReference: pageLimit,
    pageCount: Math.min(ordersFiltered.length, pageLimit),
    filteredTotalOrders: ordersFiltered.length,
    globalTotalOrders: params.orders.length,
    globalTotalLeads: leadsFiltered.length,
    totalCustomersEstimate: new Set(ordersFiltered.map((o) => o.organizationId || o.id)).size,
    openTickets,
    activeSubscriptions,
    confirmedOrderValue,
    collectedRevenue,
    outstandingReceivables,
    mrrExclSetup,
    approvedCommissions,
    computedAt: new Date().toISOString(),
    source: 'fixture_aggregation',
    definitions: KPI_DEFINITIONS,
  };
}

export async function getServerExecutiveKpis(
  actor: AuthenticatedActor,
  organizationId?: string | null
): Promise<ExecutiveKpiSummary> {
  if (!hasPermission(actor.role, 'analytics:read')) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập KPI quản trị.');
  }
  const db = requireAdminDb();
  const org = organizationId?.trim() || null;

  const ordersCol = db.collection('orders');
  const leadsCol = db.collection('leads');
  const ticketsCol = db.collection('supportTickets');
  const subsCol = db.collection('subscriptions');
  const commCol = db.collection('commissionTransactions');

  const ordersQuery = org ? ordersCol.where('organizationId', '==', org) : ordersCol;
  const leadsQuery = org ? leadsCol.where('organizationId', '==', org) : leadsCol;
  const ticketsQuery = org ? ticketsCol.where('organizationId', '==', org) : ticketsCol;

  const [
    globalOrdersCount,
    filteredOrdersCount,
    leadsCount,
    openTicketsCount,
    activeSubsCount,
    confirmedSnap,
    paidSnap,
    commSnap,
  ] = await Promise.all([
    ordersCol.count().get(),
    ordersQuery.count().get(),
    leadsQuery.count().get(),
    ticketsQuery.where('status', 'in', ['open', 'in_progress', 'pending', 'escalated']).count().get(),
    (org ? subsCol.where('organizationId', '==', org) : subsCol).where('status', '==', 'active').count().get(),
    ordersQuery.where('orderStatus', 'in', ['confirmed', 'processing', 'completed']).select('totalFirstPayment').get(),
    ordersQuery.where('paymentStatus', '==', 'paid').select('totalFirstPayment').get(),
    (org ? commCol.where('organizationId', '==', org) : commCol).where('status', 'in', ['approved', 'available', 'paid']).select('amount').get(),
  ]);

  let confirmedOrderValue = 0;
  confirmedSnap.forEach((doc) => {
    confirmedOrderValue += Number(doc.data().totalFirstPayment || 0);
  });

  let collectedRevenue = 0;
  paidSnap.forEach((doc) => {
    collectedRevenue += Number(doc.data().totalFirstPayment || 0);
  });

  let approvedCommissions = 0;
  commSnap.forEach((doc) => {
    approvedCommissions += Number(doc.data().amount || 0);
  });

  const filteredTotal = filteredOrdersCount.data().count;
  return {
    organizationScope: org || 'ALL',
    pageLimitReference: 100,
    pageCount: Math.min(filteredTotal, 100),
    filteredTotalOrders: filteredTotal,
    globalTotalOrders: globalOrdersCount.data().count,
    globalTotalLeads: leadsCount.data().count,
    totalCustomersEstimate: 0, // honest: requires dedicated customerProfiles count collection
    openTickets: openTicketsCount.data().count,
    activeSubscriptions: activeSubsCount.data().count,
    confirmedOrderValue,
    collectedRevenue,
    outstandingReceivables: Math.max(0, confirmedOrderValue - collectedRevenue),
    mrrExclSetup: 0, // honest: requires monthlyRecurringAmount aggregation field in active subscriptions
    approvedCommissions,
    computedAt: new Date().toISOString(),
    source: 'firestore_server_aggregation',
    definitions: KPI_DEFINITIONS,
  };
}

// =========================================================
// 3. AFFILIATE / REFERRAL CODE VERIFICATION
// =========================================================

export interface ReferralPartnerRecord {
  id: string;
  referralCode: string;
  status: 'active' | 'pending' | 'suspended' | 'rejected';
  ownerUid?: string | null;
  campaignId?: string | null;
  campaignActive?: boolean;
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
  existingCustomerPartnerId?: string | null;
}): ReferralVerificationResult {
  const code = params.rawCode.trim().toUpperCase();
  if (!code || !REFERRAL_CODE_RE.test(code)) {
    return {
      code,
      valid: false,
      reason: 'INVALID_CODE_FORMAT',
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Mã giới thiệu không đúng định dạng (chỉ cho phép A-Z, 0-9, -, _, độ dài 3-24).',
    };
  }

  const partner = params.partners.find((p) => p.referralCode.trim().toUpperCase() === code);
  if (!partner) {
    return {
      code,
      valid: false,
      reason: 'PARTNER_NOT_FOUND',
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Không tìm thấy đối tác tương ứng với mã giới thiệu này.',
    };
  }

  if (partner.status !== 'active') {
    return {
      code,
      valid: false,
      reason: `PARTNER_STATUS_${partner.status.toUpperCase()}`,
      partnerId: partner.id,
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Đối tác hiện không ở trạng thái hoạt động nên mã giới thiệu chưa hợp lệ.',
    };
  }

  if (partner.campaignId && partner.campaignActive === false) {
    return {
      code,
      valid: false,
      reason: 'CAMPAIGN_INACTIVE',
      partnerId: partner.id,
      campaignId: partner.campaignId,
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Chiến dịch giới thiệu đã kết thúc hoặc tạm dừng.',
    };
  }

  if (params.actorUid && partner.ownerUid && params.actorUid === partner.ownerUid) {
    return {
      code,
      valid: false,
      reason: 'SELF_REFERRAL_BLOCKED',
      partnerId: partner.id,
      preserveExistingOwner: Boolean(params.existingCustomerPartnerId),
      attributionNote: 'Không cho phép tự giới thiệu chính tài khoản của đối tác (đã gắn cờ WF018).',
    };
  }

  if (params.existingCustomerPartnerId && params.existingCustomerPartnerId !== partner.id) {
    return {
      code,
      valid: false,
      reason: 'EXISTING_PARTNER_OWNERSHIP_PRESERVED',
      partnerId: params.existingCustomerPartnerId,
      preserveExistingOwner: true,
      attributionNote: 'Khách hàng đã thuộc quyền chăm sóc của đối tác gốc; không ghi đè hoa hồng.',
    };
  }

  return {
    code,
    valid: true,
    reason: 'VERIFIED',
    partnerId: partner.id,
    partnerDisplayName: partner.displayName,
    campaignId: partner.campaignId ?? null,
    preserveExistingOwner: false,
    attributionNote: 'Mã giới thiệu hợp lệ và sẵn sàng ghi nhận chuỗi Lead → Quote → Order.',
  };
}

export async function verifyReferralCodeFromServer(
  rawCode: string,
  actorUid?: string | null
): Promise<ReferralVerificationResult & { verifiedBy: 'firestore' }> {
  const code = rawCode.trim().toUpperCase();
  if (!REFERRAL_CODE_RE.test(code)) {
    return {
      ...verifyReferralAttribution({ rawCode: code, partners: [], actorUid }),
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
      campaignId: d.campaignId || null,
      campaignActive: d.campaignActive !== false,
      displayName: typeof d.displayName === 'string' ? d.displayName : undefined,
    };
  });

  return {
    ...verifyReferralAttribution({ rawCode: code, partners, actorUid }),
    verifiedBy: 'firestore',
  };
}

// =========================================================
// 4. PERSISTENT AUTOMATION CENTER API (Firestore-backed)
// =========================================================

export async function listAutomationState(actor: AuthenticatedActor) {
  if (!hasPermission(actor.role, 'automation:manage')) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập Automation Center.');
  }
  const db = requireAdminDb();
  const [rulesSnap, execSnap, failSnap] = await Promise.all([
    db.collection('automationRules').orderBy('updatedAt', 'desc').limit(100).get(),
    db.collection('automationExecutions').orderBy('createdAt', 'desc').limit(50).get(),
    db.collection('automationFailures').orderBy('createdAt', 'desc').limit(50).get(),
  ]);
  return {
    templates: AUTOMATION_WORKFLOW_TEMPLATES_20,
    rules: rulesSnap.docs.map((d) => serializeDocData(d.id, d.data())),
    executions: execSnap.docs.map((d) => serializeDocData(d.id, d.data())),
    failures: failSnap.docs.map((d) => serializeDocData(d.id, d.data())),
    schedulerStatus: 'not_configured' as const,
    schedulerNote: 'Chưa kết nối external cron/scheduler thật; các luồng theo lịch (T-30, T-7, 24h) không tự chạy ngầm.',
    persisted: true,
  };
}

export async function saveAutomationRule(
  actor: AuthenticatedActor,
  payload: { code: string; enabled: boolean; note?: string }
) {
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
        name: tpl.name,
        trigger: tpl.trigger,
        enabled: payload.enabled,
        note: (payload.note || '').slice(0, 500),
        updatedBy: actor.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    tx.set(verRef, {
      ruleCode: tpl.code,
      enabled: payload.enabled,
      note: (payload.note || '').slice(0, 500),
      actorUid: actor.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    code: tpl.code,
    enabled: payload.enabled,
    savedAt: nowIso,
    persisted: true,
  };
}
