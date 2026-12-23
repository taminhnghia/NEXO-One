/**
 * NEXO ONE V3.3–V3.5 — Business Engine, Ecosystem Governance & Readiness Modules
 *
 * Truthfulness & Safety Locks:
 * - Zero paid AI calls, zero fake KPIs, zero real payouts.
 * - All cross-sell/upsell suggestions are deterministic rule-based.
 * - Ecosystem Lead Handoff strictly requires explicit customer consent and defaults to MANUAL_HANDOFF when no API is live.
 * - Customer Health Score returns INSUFFICIENT_DATA when verified usage metrics are absent.
 * - Work Order milestones require attached evidence before transition to COMPLETED.
 */

export type PublicationStatus = 'DRAFT' | 'REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export interface MasterDataGovernanceMeta {
  version: string;
  createdBy: string;
  approvedBy: string | null;
  effectiveDate: string;
  publicationStatus: PublicationStatus;
}

export interface IdempotentSeedResult {
  dryRun: boolean;
  entityType: string;
  scanned: number;
  created: number;
  updated: number;
  skipped: number;
  planVersion: string;
}

export interface CrossSellRule {
  ruleId: string;
  triggerKeywords: string[];
  recommendedTargets: Array<{
    slugOrId: string;
    label: string;
    type: 'product' | 'service' | 'ecosystem';
    rationale: string;
  }>;
}

export const CROSS_SELL_RULES: CrossSellRule[] = [
  {
    ruleId: 'CS-WEB-01',
    triggerKeywords: ['website', 'web', 'landing', 'ecommerce'],
    recommendedTargets: [
      { slugOrId: 'domains', label: 'Tên miền doanh nghiệp', type: 'service', rationale: 'Định danh thương hiệu chính thức.' },
      { slugOrId: 'hosting', label: 'Business Hosting NVMe', type: 'service', rationale: 'Hạ tầng lưu trữ tốc độ cao.' },
      { slugOrId: 'email', label: 'Email theo tên miền', type: 'service', rationale: 'Tăng uy tín giao dịch B2B.' },
      { slugOrId: 'digital-marketing', label: 'SEO kỹ thuật nền tảng', type: 'service', rationale: 'Chuẩn hóa tìm kiếm tự nhiên.' },
      { slugOrId: 'socivi', label: 'SOCIVI', type: 'ecosystem', rationale: 'Tự động hóa phân phối nội dung mạng xã hội.' },
    ],
  },
  {
    ruleId: 'CS-ERP-02',
    triggerKeywords: ['erp', 'crm', 'hrm', 'operations'],
    recommendedTargets: [
      { slugOrId: 'vinaoffice', label: 'VinaOffice', type: 'ecosystem', rationale: 'Văn phòng số và phê duyệt nội bộ.' },
      { slugOrId: 'ai-automation', label: 'Workflow Automation (n8n)', type: 'service', rationale: 'Tự động hóa đồng bộ chứng từ.' },
      { slugOrId: 'data-bi', label: 'Báo cáo quản trị BI', type: 'service', rationale: 'Tổng hợp dữ liệu điều hành thực tế.' },
    ],
  },
  {
    ruleId: 'CS-HOSP-03',
    triggerKeywords: ['hotel', 'hospitality', 'resort', 'travel', 'property'],
    recommendedTargets: [
      { slugOrId: 'ntrip', label: 'NTrip', type: 'ecosystem', rationale: 'Vận hành đặt chỗ & trải nghiệm du lịch.' },
      { slugOrId: 'nestra', label: 'NESTRA', type: 'ecosystem', rationale: 'Quản lý bất động sản & lưu trú.' },
    ],
  },
  {
    ruleId: 'CS-HR-04',
    triggerKeywords: ['hiring', 'recruitment', 'hr', 'talent'],
    recommendedTargets: [
      { slugOrId: 'viecai', label: 'ViecAI', type: 'ecosystem', rationale: 'Hỗ trợ sàng lọc & kết nối ứng viên.' },
      { slugOrId: 'vinaoffice', label: 'VinaOffice', type: 'ecosystem', rationale: 'Quản lý onboarding và quy trình nhân sự.' },
    ],
  },
  {
    ruleId: 'CS-OFFICE-05',
    triggerKeywords: ['office', 'workspace', 'stationery', 'supplies'],
    recommendedTargets: [
      { slugOrId: 'bizbox', label: 'BIZBOX (Coming Soon)', type: 'ecosystem', rationale: 'Định hướng cung ứng văn phòng tập trung.' },
    ],
  },
  {
    ruleId: 'CS-SOURCE-06',
    triggerKeywords: ['sourcing', 'export', 'import', 'manufacturing', 'supply-chain'],
    recommendedTargets: [
      { slugOrId: 'vietsource', label: 'VietSource', type: 'ecosystem', rationale: 'Kết nối nguồn hàng & đối tác sản xuất.' },
    ],
  },
];

export function evaluateCrossSellRecommendations(contextText: string): CrossSellRule['recommendedTargets'] {
  const lower = contextText.toLowerCase();
  const seen = new Set<string>();
  const results: CrossSellRule['recommendedTargets'] = [];
  for (const rule of CROSS_SELL_RULES) {
    if (rule.triggerKeywords.some((kw) => lower.includes(kw))) {
      for (const target of rule.recommendedTargets) {
        if (!seen.has(target.slugOrId)) {
          seen.add(target.slugOrId);
          results.push(target);
        }
      }
    }
  }
  return results;
}

// Consent-based Ecosystem Lead Handoff
export type LeadHandoffMode = 'API_LIVE' | 'MANUAL_HANDOFF';
export type LeadHandoffState = 'DRAFT' | 'CONSENT_REQUIRED' | 'READY_TO_HANDOFF' | 'HANDED_OFF' | 'ACKNOWLEDGED' | 'CLOSED';

export interface LeadHandoffRequest {
  leadId: string;
  targetEcosystemSlug: string;
  customerConsentGiven: boolean;
  consentTimestamp: string | null;
  apiEndpointConfigured: boolean;
  minimalContact: {
    displayName: string;
    organizationName?: string;
    needSummary: string;
  };
}

export interface LeadHandoffResult {
  allowed: boolean;
  state: LeadHandoffState;
  mode: LeadHandoffMode;
  reason?: string;
  projectedPayload?: {
    leadId: string;
    targetEcosystemSlug: string;
    displayName: string;
    organizationName: string | null;
    needSummary: string;
    consentTimestamp: string;
  };
}

export function prepareEcosystemLeadHandoff(req: LeadHandoffRequest): LeadHandoffResult {
  const mode: LeadHandoffMode = req.apiEndpointConfigured ? 'API_LIVE' : 'MANUAL_HANDOFF';
  if (!req.customerConsentGiven || !req.consentTimestamp) {
    return {
      allowed: false,
      state: 'CONSENT_REQUIRED',
      mode,
      reason: 'Customer explicit consent is required before transferring lead data to an ecosystem platform.',
    };
  }
  return {
    allowed: true,
    state: 'READY_TO_HANDOFF',
    mode,
    projectedPayload: {
      leadId: req.leadId,
      targetEcosystemSlug: req.targetEcosystemSlug,
      displayName: req.minimalContact.displayName.trim(),
      organizationName: req.minimalContact.organizationName?.trim() || null,
      needSummary: req.minimalContact.needSummary.trim().slice(0, 500),
      consentTimestamp: req.consentTimestamp,
    },
  };
}

// Integration Foundation Contracts
export type IntegrationEventType =
  | 'lead.created'
  | 'lead.handed_off'
  | 'quote.approved'
  | 'order.confirmed'
  | 'work_order.milestone_completed'
  | 'subscription.renewal_due';

export const INTEGRATION_WEBHOOK_HEADERS = {
  signature: 'X-Nexo-Signature-256',
  timestamp: 'X-Nexo-Timestamp',
  idempotencyKey: 'X-Nexo-Idempotency-Key',
  eventType: 'X-Nexo-Event-Type',
  deliveryAttempt: 'X-Nexo-Attempt',
} as const;

// Commission Governance State Machine (zero auto-payout)
export type CommissionLifecycleState =
  | 'ESTIMATED'
  | 'PENDING'
  | 'ELIGIBLE'
  | 'APPROVED'
  | 'PAYABLE'
  | 'PAID'
  | 'REVERSED'
  | 'REJECTED';

export const COMMISSION_TRANSITIONS: Record<CommissionLifecycleState, CommissionLifecycleState[]> = {
  ESTIMATED: ['PENDING', 'REJECTED'],
  PENDING: ['ELIGIBLE', 'REJECTED'],
  ELIGIBLE: ['APPROVED', 'REJECTED', 'REVERSED'],
  APPROVED: ['PAYABLE', 'REVERSED'],
  PAYABLE: ['PAID', 'REVERSED'],
  PAID: ['REVERSED'],
  REVERSED: [],
  REJECTED: [],
};

export function canTransitionCommission(
  from: CommissionLifecycleState,
  to: CommissionLifecycleState,
  options?: { realPayoutEnabled?: boolean }
): { allowed: boolean; reason?: string } {
  if (!COMMISSION_TRANSITIONS[from].includes(to)) {
    return { allowed: false, reason: `Invalid commission transition: ${from} -> ${to}` };
  }
  if (to === 'PAID' && options?.realPayoutEnabled !== true) {
    return { allowed: false, reason: 'REAL_PAYOUT_ENABLED=false — real payouts are locked in pre-commercial mode.' };
  }
  return { allowed: true };
}

// Explainable Customer Health Score (returns INSUFFICIENT_DATA when verified inputs missing)
export interface CustomerHealthInput {
  verifiedActiveServicesCount: number | null;
  verifiedOpenOverdueTickets: number | null;
  verifiedDaysSinceLastTouchpoint: number | null;
  verifiedRenewalOnTimeRate: number | null; // 0..1
}

export interface CustomerHealthEvaluation {
  status: 'COMPUTED' | 'INSUFFICIENT_DATA';
  score: number | null;
  tier: 'HEALTHY' | 'WATCH' | 'AT_RISK' | 'UNKNOWN';
  factors: string[];
}

export function evaluateCustomerHealthScore(input: CustomerHealthInput): CustomerHealthEvaluation {
  if (
    input.verifiedActiveServicesCount === null ||
    input.verifiedOpenOverdueTickets === null ||
    input.verifiedDaysSinceLastTouchpoint === null ||
    input.verifiedRenewalOnTimeRate === null
  ) {
    return {
      status: 'INSUFFICIENT_DATA',
      score: null,
      tier: 'UNKNOWN',
      factors: ['Missing verified telemetry or customer usage metrics; refusing to fabricate score.'],
    };
  }

  let score = 70;
  const factors: string[] = [];

  if (input.verifiedActiveServicesCount >= 2) {
    score += 10;
    factors.push('Multiple active verified services (+10)');
  }
  if (input.verifiedOpenOverdueTickets > 0) {
    const penalty = Math.min(30, input.verifiedOpenOverdueTickets * 10);
    score -= penalty;
    factors.push(`Overdue support tickets: ${input.verifiedOpenOverdueTickets} (-${penalty})`);
  }
  if (input.verifiedDaysSinceLastTouchpoint > 45) {
    score -= 15;
    factors.push(`Last touchpoint > 45 days (-15)`);
  } else if (input.verifiedDaysSinceLastTouchpoint <= 14) {
    score += 10;
    factors.push('Recent engagement within 14 days (+10)');
  }
  if (input.verifiedRenewalOnTimeRate >= 0.9) {
    score += 10;
    factors.push('On-time renewal rate >= 90% (+10)');
  } else if (input.verifiedRenewalOnTimeRate < 0.6) {
    score -= 15;
    factors.push('Low on-time renewal rate < 60% (-15)');
  }

  const bounded = Math.max(0, Math.min(100, score));
  const tier = bounded >= 75 ? 'HEALTHY' : bounded >= 50 ? 'WATCH' : 'AT_RISK';
  return { status: 'COMPUTED', score: bounded, tier, factors };
}

// Work Order Milestone Evidence Gate
export interface WorkOrderMilestoneCheck {
  milestoneId: string;
  requiresEvidence: boolean;
  evidenceUrls: string[];
  targetState: 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
}

export function canCompleteWorkOrderMilestone(check: WorkOrderMilestoneCheck): { allowed: boolean; reason?: string } {
  if (check.targetState === 'COMPLETED' && check.requiresEvidence && check.evidenceUrls.filter((u) => u.trim().length > 0).length === 0) {
    return {
      allowed: false,
      reason: 'Evidence attachment is required before marking this Work Order milestone as COMPLETED.',
    };
  }
  return { allowed: true };
}

// Owner Setup Readiness Classification (ZERO secret values exposed)
export type EnvRequirementTier = 'REQUIRED_NOW' | 'OPTIONAL_NOW' | 'COMMERCIAL_ONLY';

export interface OwnerEnvRequirement {
  key: string;
  tier: EnvRequirementTier;
  purpose: string;
}

export const OWNER_ENV_REQUIREMENTS_V35: OwnerEnvRequirement[] = [
  { key: 'APP_ENV', tier: 'REQUIRED_NOW', purpose: 'Environment lock (production)' },
  { key: 'BUSINESS_MODE', tier: 'REQUIRED_NOW', purpose: 'Commercial lock (precommercial)' },
  { key: 'OFFICIAL_SITE_URL', tier: 'REQUIRED_NOW', purpose: 'Official domain (https://nexoone.asia)' },
  { key: 'FIREBASE_SERVICE_ACCOUNT_KEY', tier: 'REQUIRED_NOW', purpose: 'Server-side Firebase Admin verification' },
  { key: 'ORDER_RECEIPT_SECRET', tier: 'REQUIRED_NOW', purpose: 'HMAC signing for order receipt tokens' },
  { key: 'SMTP_HOST', tier: 'OPTIONAL_NOW', purpose: 'Transactional email notifications' },
  { key: 'SENTRY_DSN', tier: 'OPTIONAL_NOW', purpose: 'Error monitoring & observability' },
  { key: 'VNPAY_TMN_CODE', tier: 'COMMERCIAL_ONLY', purpose: 'Live VNPay payment gateway (disabled)' },
  { key: 'PAYOS_CLIENT_ID', tier: 'COMMERCIAL_ONLY', purpose: 'Live PayOS QR gateway (disabled)' },
  { key: 'REGISTRAR_API_KEY', tier: 'COMMERCIAL_ONLY', purpose: 'Automated domain registration (disabled)' },
  { key: 'E_INVOICE_PROVIDER_KEY', tier: 'COMMERCIAL_ONLY', purpose: 'Electronic VAT invoicing (disabled)' },
  { key: 'REAL_PAYOUT_ENABLED', tier: 'COMMERCIAL_ONLY', purpose: 'Partner payout execution (locked false)' },
];

// Idempotent Dry-Run Migration Plan V3.1 -> V3.5
export function runDryRunMigrationV31ToV35(existingIds: string[], targetIds: string[]): IdempotentSeedResult {
  const existingSet = new Set(existingIds);
  let created = 0;
  let skipped = 0;
  for (const id of targetIds) {
    if (existingSet.has(id)) skipped += 1;
    else created += 1;
  }
  return {
    dryRun: true,
    entityType: 'master_data_v35',
    scanned: targetIds.length,
    created,
    updated: 0,
    skipped,
    planVersion: 'V3.1->V3.5',
  };
}
