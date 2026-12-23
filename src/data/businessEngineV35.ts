/**
 * NEXO ONE V3.3–V3.9 — Business Engine, Ecosystem Governance & Readiness Modules
 *
 * Truthfulness & Safety Locks:
 * - Zero paid AI calls, zero fake KPIs, zero real payouts.
 * - Multilingual rule-based cross-sell/upsell (VI có dấu/không dấu, EN, ZH, JA) with priority & dedup.
 * - Ecosystem Lead Handoff requires a verified server-side ConsentRecord (never trusts raw client boolean)
 *   and defaults to MANUAL_HANDOFF when no live API is verified.
 * - Customer Health Score validates finite/non-negative/range/freshness and returns INSUFFICIENT_DATA otherwise.
 * - Work Order milestone completion requires verified structured WorkOrderEvidenceRecord[] (never raw URL strings).
 * - Commission payout transition reads trusted server locks (REAL_PAYOUT_ENABLED=false).
 * - Dry-run migration framework detects schema errors, duplicates, broken references, and conflicts without mutating DB.
 */

import { normalizeVietnamese } from '../utils/vietnameseSearch';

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
  priority: number;
  intentTag: string;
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
    priority: 100,
    intentTag: 'web_presence',
    triggerKeywords: [
      'website', 'web', 'landing', 'ecommerce', 'trang web', 'thiet ke web',
      'ban hang online', 'thuong mai dien tu', 'shop', '网站', '建站', '电商', 'ウェブサイト', 'ホームページ', 'ecサイト',
    ],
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
    priority: 95,
    intentTag: 'operations_erp',
    triggerKeywords: [
      'erp', 'crm', 'hrm', 'operations', 'quan tri doanh nghiep', 'quan ly kho',
      'ke toan', 'van hanh', 'cong no', '企业管理', '库存', '会计', '業務管理', '在庫', '会計',
    ],
    recommendedTargets: [
      { slugOrId: 'vinaoffice', label: 'VinaOffice', type: 'ecosystem', rationale: 'Văn phòng số và phê duyệt nội bộ.' },
      { slugOrId: 'ai-automation', label: 'Workflow Automation (n8n)', type: 'service', rationale: 'Tự động hóa đồng bộ chứng từ.' },
      { slugOrId: 'data-bi', label: 'Báo cáo quản trị BI', type: 'service', rationale: 'Tổng hợp dữ liệu điều hành thực tế.' },
    ],
  },
  {
    ruleId: 'CS-HOSP-03',
    priority: 90,
    intentTag: 'hospitality_property',
    triggerKeywords: [
      'hotel', 'hospitality', 'resort', 'travel', 'property', 'khach san',
      'homestay', 'du lich', 'luu tru', 'can ho', 'bat dong san', '酒店', '民宿', '旅游', '房产', 'ホテル', '宿泊', '不動産',
    ],
    recommendedTargets: [
      { slugOrId: 'ntrip', label: 'NTrip', type: 'ecosystem', rationale: 'Vận hành đặt chỗ & trải nghiệm du lịch.' },
      { slugOrId: 'nestra', label: 'NESTRA', type: 'ecosystem', rationale: 'Quản lý bất động sản & lưu trú.' },
    ],
  },
  {
    ruleId: 'CS-HR-04',
    priority: 85,
    intentTag: 'recruitment_hr',
    triggerKeywords: [
      'hiring', 'recruitment', 'hr', 'talent', 'tuyen dung', 'nhan su',
      'viec lam', 'ung vien', '招聘', '人事', '人才', '採用', '人材', '求人',
    ],
    recommendedTargets: [
      { slugOrId: 'viecai', label: 'ViecAI', type: 'ecosystem', rationale: 'Hỗ trợ sàng lọc & kết nối ứng viên.' },
      { slugOrId: 'vinaoffice', label: 'VinaOffice', type: 'ecosystem', rationale: 'Quản lý onboarding và quy trình nhân sự.' },
    ],
  },
  {
    ruleId: 'CS-OFFICE-05',
    priority: 80,
    intentTag: 'office_procurement',
    triggerKeywords: [
      'office', 'workspace', 'stationery', 'supplies', 'van phong',
      'van phong pham', 'mua sam doanh nghiep', '办公', '文具', '采购', 'オフィス', '文房具', '購買',
    ],
    recommendedTargets: [
      { slugOrId: 'bizbox', label: 'BIZBOX', type: 'ecosystem', rationale: 'Bộ giải pháp quản trị SME & cung ứng văn phòng tập trung.' },
    ],
  },
  {
    ruleId: 'CS-SOURCE-06',
    priority: 80,
    intentTag: 'sourcing_manufacturing',
    triggerKeywords: [
      'sourcing', 'export', 'import', 'manufacturing', 'supply-chain',
      'nguon hang', 'nha cung cap', 'xuat nhap khau', 'san xuat', '供应链', '制造', '采购源', '仕入', '製造', '輸出入',
    ],
    recommendedTargets: [
      { slugOrId: 'vietsource', label: 'VietSource', type: 'ecosystem', rationale: 'Kết nối nguồn hàng & đối tác sản xuất.' },
    ],
  },
];

function tokenizeNormalized(text: string): { normalized: string; tokens: Set<string> } {
  const normalized = normalizeVietnamese(text);
  const tokens = new Set(
    normalized
      .split(/[\s,.;:!?/\\|()\[\]{}"'`~@#$%^&*+=<>]+/)
      .filter((t) => t.length > 0)
  );
  return { normalized, tokens };
}

function matchesKeywordToken(normalized: string, tokens: Set<string>, kw: string): boolean {
  const normKw = normalizeVietnamese(kw);
  if (!normKw) return false;
  if (normKw.includes(' ') || /[\u3040-\u30ff\u4e00-\u9faf]/.test(normKw)) {
    return normalized.includes(normKw);
  }
  return tokens.has(normKw) || (normKw.length >= 4 && normalized.includes(normKw));
}

export function evaluateCrossSellRecommendations(contextText: string): CrossSellRule['recommendedTargets'] {
  const { normalized, tokens } = tokenizeNormalized(contextText);
  if (!normalized) return [];

  const matchedRules = CROSS_SELL_RULES
    .filter((rule) => rule.triggerKeywords.some((kw) => matchesKeywordToken(normalized, tokens, kw)))
    .sort((a, b) => b.priority - a.priority);

  const seen = new Set<string>();
  const results: CrossSellRule['recommendedTargets'] = [];
  for (const rule of matchedRules) {
    for (const target of rule.recommendedTargets) {
      if (!seen.has(target.slugOrId)) {
        seen.add(target.slugOrId);
        results.push(target);
      }
    }
  }
  return results;
}

// Consent-based Ecosystem Lead Handoff (V3.7 — Server-side ConsentRecord verification)
export type LeadHandoffMode = 'API_LIVE' | 'MANUAL_HANDOFF';
export type LeadHandoffState =
  | 'DRAFT'
  | 'CONSENT_REQUIRED'
  | 'READY_TO_HANDOFF'
  | 'ASSIGNED'
  | 'HANDED_OFF'
  | 'ACKNOWLEDGED'
  | 'CONVERTED'
  | 'CLOSED'
  | 'CANCELLED';

export interface VerifiedConsentRecord {
  consentId: string;
  customerIdentity: string;
  targetEcosystemSlug: string;
  purpose: string;
  dataScope: string[];
  consentTimestamp: string;
  consentVersion: string;
  revokedAt?: string | null;
}

export interface LeadHandoffRequest {
  leadId: string;
  targetEcosystemSlug: string;
  consentRecord?: VerifiedConsentRecord | null;
  customerConsentGiven?: boolean;
  consentTimestamp?: string | null;
  existingHandoffKeys?: string[];
  apiEndpointVerifiedLive?: boolean;
  apiEndpointConfigured?: boolean;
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
  idempotencyKey?: string;
  reason?: string;
  projectedPayload?: {
    leadId: string;
    targetEcosystemSlug: string;
    displayName: string;
    organizationName: string | null;
    needSummary: string;
    consentId: string | null;
    consentTimestamp: string;
    consentVersion: string | null;
  };
}

export function prepareEcosystemLeadHandoff(req: LeadHandoffRequest): LeadHandoffResult {
  // Never mark API_LIVE unless endpoint is explicitly verified live
  const mode: LeadHandoffMode = req.apiEndpointVerifiedLive === true ? 'API_LIVE' : 'MANUAL_HANDOFF';
  const idempotencyKey = `${req.leadId}::${req.targetEcosystemSlug}`;

  if (req.existingHandoffKeys && req.existingHandoffKeys.includes(idempotencyKey)) {
    return {
      allowed: false,
      state: 'HANDED_OFF',
      mode,
      idempotencyKey,
      reason: 'Duplicate lead handoff detected for this lead and target ecosystem.',
    };
  }

  // Strictly validate ConsentRecord if supplied; reject revoked/mismatched consent
  if (req.consentRecord) {
    const cr = req.consentRecord;
    if (cr.revokedAt) {
      return {
        allowed: false,
        state: 'CONSENT_REQUIRED',
        mode,
        idempotencyKey,
        reason: 'Customer consent record has been revoked.',
      };
    }
    if (cr.targetEcosystemSlug !== req.targetEcosystemSlug) {
      return {
        allowed: false,
        state: 'CONSENT_REQUIRED',
        mode,
        idempotencyKey,
        reason: 'Consent record target ecosystem does not match requested destination.',
      };
    }
    if (!cr.consentId.trim() || !cr.consentTimestamp || !cr.consentVersion.trim() || cr.dataScope.length === 0) {
      return {
        allowed: false,
        state: 'CONSENT_REQUIRED',
        mode,
        idempotencyKey,
        reason: 'Consent record is missing mandatory metadata (consentId, timestamp, version, dataScope).',
      };
    }
    return {
      allowed: true,
      state: 'READY_TO_HANDOFF',
      mode,
      idempotencyKey,
      projectedPayload: {
        leadId: req.leadId,
        targetEcosystemSlug: req.targetEcosystemSlug,
        displayName: req.minimalContact.displayName.trim(),
        organizationName: req.minimalContact.organizationName?.trim() || null,
        needSummary: req.minimalContact.needSummary.trim().slice(0, 500),
        consentId: cr.consentId,
        consentTimestamp: cr.consentTimestamp,
        consentVersion: cr.consentVersion,
      },
    };
  }

  // Without a verified server-side ConsentRecord, fail closed!
  return {
    allowed: false,
    state: 'CONSENT_REQUIRED',
    mode,
    idempotencyKey,
    reason: 'Verified server-side ConsentRecord is required before transferring lead data (client boolean alone is rejected).',
  };
}

// Integration Foundation Contracts & Webhook Security (V3.7)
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
  correlationId: 'X-Nexo-Correlation-Id',
  eventType: 'X-Nexo-Event-Type',
  deliveryAttempt: 'X-Nexo-Attempt',
} as const;

export function validateWebhookDeliveryEnvelope(params: {
  timestampHeader: string | null | undefined;
  idempotencyKey: string | null | undefined;
  signatureHeader: string | null | undefined;
  seenIdempotencyKeys?: ReadonlySet<string>;
  maxSkewSeconds?: number;
  nowMs?: number;
}): { valid: boolean; reason?: string } {
  if (!params.signatureHeader || !params.signatureHeader.startsWith('sha256=')) {
    return { valid: false, reason: 'Missing or malformed HMAC signature header.' };
  }
  if (!params.idempotencyKey || params.idempotencyKey.trim().length < 8) {
    return { valid: false, reason: 'Missing or invalid idempotency key.' };
  }
  if (params.seenIdempotencyKeys && params.seenIdempotencyKeys.has(params.idempotencyKey)) {
    return { valid: false, reason: 'Replay detected: idempotency key already processed.' };
  }
  const tsMs = Date.parse(params.timestampHeader || '');
  if (!Number.isFinite(tsMs)) {
    return { valid: false, reason: 'Invalid webhook timestamp header.' };
  }
  const maxSkewMs = (params.maxSkewSeconds ?? 300) * 1000;
  const now = params.nowMs ?? Date.now();
  if (Math.abs(now - tsMs) > maxSkewMs) {
    return { valid: false, reason: 'Webhook timestamp outside allowed replay window.' };
  }
  return { valid: true };
}

// Commission Governance State Machine (zero auto-payout; reads trusted server lock)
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

export function readServerCommercialLocks(): { realPayoutEnabled: boolean; autoSettlementEnabled: boolean } {
  // Always fail-closed in browser / pre-commercial environments
  const procEnv = typeof process !== 'undefined' ? process.env : undefined;
  return {
    realPayoutEnabled: procEnv?.REAL_PAYOUT_ENABLED === 'true' && procEnv?.BUSINESS_MODE === 'commercial',
    autoSettlementEnabled: procEnv?.AUTO_SETTLEMENT_ENABLED === 'true' && procEnv?.BUSINESS_MODE === 'commercial',
  };
}

export function canTransitionCommission(
  from: CommissionLifecycleState,
  to: CommissionLifecycleState,
  options?: { trustedServerLock?: { realPayoutEnabled: boolean } }
): { allowed: boolean; reason?: string } {
  if (!COMMISSION_TRANSITIONS[from].includes(to)) {
    return { allowed: false, reason: `Invalid commission transition: ${from} -> ${to}` };
  }
  if (to === 'PAID') {
    const serverLock = options?.trustedServerLock ?? readServerCommercialLocks();
    if (serverLock.realPayoutEnabled !== true) {
      return {
        allowed: false,
        reason: 'REAL_PAYOUT_ENABLED=false — real payouts are locked by trusted server configuration.',
      };
    }
  }
  return { allowed: true };
}

// Explainable Customer Health Score (validates finite, range, non-negative, freshness)
export interface CustomerHealthInput {
  verifiedActiveServicesCount: number | null;
  verifiedOpenOverdueTickets: number | null;
  verifiedDaysSinceLastTouchpoint: number | null;
  verifiedRenewalOnTimeRate: number | null; // 0..1
  lastCalculatedAt?: string | null;
  maxDataAgeDays?: number;
  nowMs?: number;
}

export interface CustomerHealthEvaluation {
  status: 'COMPUTED' | 'INSUFFICIENT_DATA';
  score: number | null;
  tier: 'HEALTHY' | 'WATCH' | 'AT_RISK' | 'UNKNOWN';
  factors: string[];
}

export function evaluateCustomerHealthScore(input: CustomerHealthInput): CustomerHealthEvaluation {
  const numsValid =
    typeof input.verifiedActiveServicesCount === 'number' &&
    Number.isFinite(input.verifiedActiveServicesCount) &&
    input.verifiedActiveServicesCount >= 0 &&
    typeof input.verifiedOpenOverdueTickets === 'number' &&
    Number.isFinite(input.verifiedOpenOverdueTickets) &&
    input.verifiedOpenOverdueTickets >= 0 &&
    typeof input.verifiedDaysSinceLastTouchpoint === 'number' &&
    Number.isFinite(input.verifiedDaysSinceLastTouchpoint) &&
    input.verifiedDaysSinceLastTouchpoint >= 0 &&
    typeof input.verifiedRenewalOnTimeRate === 'number' &&
    Number.isFinite(input.verifiedRenewalOnTimeRate) &&
    input.verifiedRenewalOnTimeRate >= 0 &&
    input.verifiedRenewalOnTimeRate <= 1;

  if (!numsValid) {
    return {
      status: 'INSUFFICIENT_DATA',
      score: null,
      tier: 'UNKNOWN',
      factors: ['Missing or invalid verified metrics (must be finite, non-negative, renewal rate in 0..1).'],
    };
  }

  if (input.lastCalculatedAt) {
    const calcMs = Date.parse(input.lastCalculatedAt);
    const maxAgeMs = (input.maxDataAgeDays ?? 30) * 86_400_000;
    const now = input.nowMs ?? Date.now();
    if (!Number.isFinite(calcMs) || now - calcMs > maxAgeMs) {
      return {
        status: 'INSUFFICIENT_DATA',
        score: null,
        tier: 'UNKNOWN',
        factors: ['Verified customer metrics are stale or timestamp is invalid.'],
      };
    }
  }

  let score = 70;
  const factors: string[] = [];

  if (input.verifiedActiveServicesCount! >= 2) {
    score += 10;
    factors.push('Multiple active verified services (+10)');
  }
  if (input.verifiedOpenOverdueTickets! > 0) {
    const penalty = Math.min(30, input.verifiedOpenOverdueTickets! * 10);
    score -= penalty;
    factors.push(`Overdue support tickets: ${input.verifiedOpenOverdueTickets} (-${penalty})`);
  }
  if (input.verifiedDaysSinceLastTouchpoint! > 45) {
    score -= 15;
    factors.push('Last touchpoint > 45 days (-15)');
  } else if (input.verifiedDaysSinceLastTouchpoint! <= 14) {
    score += 10;
    factors.push('Recent engagement within 14 days (+10)');
  }
  if (input.verifiedRenewalOnTimeRate! >= 0.9) {
    score += 10;
    factors.push('On-time renewal rate >= 90% (+10)');
  } else if (input.verifiedRenewalOnTimeRate! < 0.6) {
    score -= 15;
    factors.push('Low on-time renewal rate < 60% (-15)');
  }

  const bounded = Math.max(0, Math.min(100, score));
  const tier = bounded >= 75 ? 'HEALTHY' : bounded >= 50 ? 'WATCH' : 'AT_RISK';
  return { status: 'COMPUTED', score: bounded, tier, factors };
}

// Work Order Milestone Evidence Verification (V3.7 — structured verified records only)
export interface WorkOrderEvidenceRecord {
  attachmentId: string;
  workOrderId: string;
  organizationId: string;
  uploadedBy: string;
  uploadedAt: string;
  fileType: string;
  storageRef: string;
  reviewStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface WorkOrderMilestoneCheck {
  workOrderId: string;
  organizationId: string;
  milestoneId: string;
  requiresEvidence: boolean;
  evidenceRecords?: WorkOrderEvidenceRecord[];
  evidenceUrls?: string[]; // Legacy field — rejected as sole proof
  targetState: 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
  internalCompleted?: boolean;
  customerAccepted?: boolean;
}

export function canCompleteWorkOrderMilestone(check: WorkOrderMilestoneCheck): { allowed: boolean; reason?: string } {
  if (check.targetState !== 'COMPLETED') return { allowed: true };
  if (!check.requiresEvidence) return { allowed: true };

  const records = Array.isArray(check.evidenceRecords) ? check.evidenceRecords : [];
  const validApproved = records.filter(
    (rec) =>
      rec.attachmentId.trim().length > 0 &&
      rec.workOrderId === check.workOrderId &&
      rec.organizationId === check.organizationId &&
      rec.uploadedBy.trim().length > 0 &&
      rec.storageRef.trim().length > 0 &&
      !rec.storageRef.startsWith('javascript:') &&
      rec.reviewStatus === 'APPROVED'
  );

  if (validApproved.length === 0) {
    return {
      allowed: false,
      reason:
        'At least one APPROVED WorkOrderEvidenceRecord matching this workOrderId and organizationId is required (arbitrary URLs are not accepted).',
    };
  }
  return { allowed: true };
}

// Canonical Owner Setup Readiness Classification (V3.9 — aligned with server/envConfig.ts, ZERO secrets)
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
  { key: 'VERCEL_FALLBACK_URL', tier: 'REQUIRED_NOW', purpose: 'Fallback URL (https://nexo-one-drab.vercel.app)' },
  { key: 'FIREBASE_SERVICE_ACCOUNT_JSON', tier: 'REQUIRED_NOW', purpose: 'Server-side Firebase Admin verification' },
  { key: 'SESSION_SECRET', tier: 'REQUIRED_NOW', purpose: 'Session & HMAC signing secret' },
  { key: 'ORDER_RECEIPT_SECRET', tier: 'REQUIRED_NOW', purpose: 'HMAC signing for order receipt tokens' },
  { key: 'EMAIL_PROVIDER_API_KEY', tier: 'OPTIONAL_NOW', purpose: 'Transactional email notifications' },
  { key: 'SENTRY_DSN', tier: 'OPTIONAL_NOW', purpose: 'Error monitoring & observability' },
  { key: 'UPSTASH_REDIS_REST_URL', tier: 'OPTIONAL_NOW', purpose: 'Distributed rate limiting (fallback in-memory)' },
  { key: 'VNPAY_TMN_CODE', tier: 'COMMERCIAL_ONLY', purpose: 'Live VNPay payment gateway (disabled)' },
  { key: 'PAYOS_CLIENT_ID', tier: 'COMMERCIAL_ONLY', purpose: 'Live PayOS QR gateway (disabled)' },
  { key: 'DOMAIN_REGISTRAR_API_KEY', tier: 'COMMERCIAL_ONLY', purpose: 'Automated domain registration (disabled)' },
  { key: 'EINVOICE_PROVIDER_API_KEY', tier: 'COMMERCIAL_ONLY', purpose: 'Electronic VAT invoicing (disabled)' },
  { key: 'REAL_PAYOUT_ENABLED', tier: 'COMMERCIAL_ONLY', purpose: 'Partner payout execution (locked false)' },
  { key: 'AUTO_SETTLEMENT_ENABLED', tier: 'COMMERCIAL_ONLY', purpose: 'Automated settlement (locked false)' },
];

export const OWNER_ENV_REQUIREMENTS_V39 = OWNER_ENV_REQUIREMENTS_V35;

// Real Dry-Run Migration Framework (V3.7 — schema, reference, duplicate, conflict & rollback plan)
export interface MigrationCandidateRecord {
  id: string;
  version?: string;
  name?: string;
  categoryId?: string;
  modifiedByAdmin?: boolean;
}

export interface MigrationIssue {
  recordId: string;
  code: 'INVALID_SCHEMA' | 'DUPLICATE_ID' | 'MISSING_REFERENCE' | 'CONFLICT_MODIFIED';
  message: string;
}

export interface MigrationDryRunReport extends IdempotentSeedResult {
  duplicates: string[];
  issues: MigrationIssue[];
  previewCreateIds: string[];
  previewSkipIds: string[];
  rollbackPlan: string;
  canApplySafely: boolean;
}

export function runDryRunMigrationV36ToV39(params: {
  entityType: string;
  existingRecords: MigrationCandidateRecord[];
  targetRecords: MigrationCandidateRecord[];
  validCategoryIds?: ReadonlySet<string>;
  planVersion?: string;
}): MigrationDryRunReport {
  const existingMap = new Map<string, MigrationCandidateRecord>();
  for (const r of params.existingRecords) {
    existingMap.set(r.id, r);
  }

  const seenTarget = new Set<string>();
  const duplicates: string[] = [];
  const issues: MigrationIssue[] = [];
  const previewCreateIds: string[] = [];
  const previewSkipIds: string[] = [];

  for (const rec of params.targetRecords) {
    if (!rec.id || !rec.id.trim()) {
      issues.push({ recordId: '(empty)', code: 'INVALID_SCHEMA', message: 'Record missing stable ID.' });
      continue;
    }
    if (seenTarget.has(rec.id)) {
      duplicates.push(rec.id);
      issues.push({ recordId: rec.id, code: 'DUPLICATE_ID', message: 'Duplicate ID found in migration batch.' });
      continue;
    }
    seenTarget.add(rec.id);

    if (params.validCategoryIds && rec.categoryId && !params.validCategoryIds.has(rec.categoryId)) {
      issues.push({
        recordId: rec.id,
        code: 'MISSING_REFERENCE',
        message: `Referenced categoryId "${rec.categoryId}" does not exist.`,
      });
      continue;
    }

    const existing = existingMap.get(rec.id);
    if (existing) {
      if (existing.modifiedByAdmin) {
        issues.push({
          recordId: rec.id,
          code: 'CONFLICT_MODIFIED',
          message: 'Existing record was modified by admin; dry-run refuses overwrite.',
        });
      }
      previewSkipIds.push(rec.id);
    } else {
      previewCreateIds.push(rec.id);
    }
  }

  const blockingIssues = issues.filter((i) => i.code === 'INVALID_SCHEMA' || i.code === 'DUPLICATE_ID' || i.code === 'MISSING_REFERENCE');

  return {
    dryRun: true,
    entityType: params.entityType,
    scanned: params.targetRecords.length,
    created: previewCreateIds.length,
    updated: 0,
    skipped: previewSkipIds.length,
    planVersion: params.planVersion || 'V3.6->V3.9',
    duplicates,
    issues,
    previewCreateIds,
    previewSkipIds,
    rollbackPlan: `Delete only newly inserted IDs (${previewCreateIds.length}) recorded in migration checkpoint; preserve all existing records.`,
    canApplySafely: blockingIssues.length === 0,
  };
}

// Legacy alias kept for backwards compatibility
export function runDryRunMigrationV31ToV35(existingIds: string[], targetIds: string[]): IdempotentSeedResult {
  const report = runDryRunMigrationV36ToV39({
    entityType: 'master_data_v35',
    existingRecords: existingIds.map((id) => ({ id })),
    targetRecords: targetIds.map((id) => ({ id })),
    planVersion: 'V3.1->V3.5',
  });
  return {
    dryRun: true,
    entityType: report.entityType,
    scanned: report.scanned,
    created: report.created,
    updated: report.updated,
    skipped: report.skipped,
    planVersion: report.planVersion,
  };
}

// Pilot Operations Governance (V3.9.2 §16 — strict isolation of pilot records from commercial KPIs)
export interface PilotTaggedRecord {
  isPilot?: boolean;
  dataScope?: 'pilot' | 'test' | 'demo' | 'commercial' | string;
  amount?: number;
  currency?: string;
  excludeFromCommercialRevenue?: boolean;
}

export function isCommercialRevenueEligible(rec: PilotTaggedRecord): boolean {
  if (!rec || typeof rec !== 'object') return false;
  if (rec.isPilot === true) return false;
  if (rec.excludeFromCommercialRevenue === true) return false;
  const scope = typeof rec.dataScope === 'string' ? rec.dataScope.trim().toLowerCase() : '';
  if (scope === 'pilot' || scope === 'test' || scope === 'demo') return false;
  if (typeof rec.amount !== 'number' || !Number.isFinite(rec.amount) || rec.amount < 0) return false;
  return true;
}

export function aggregateCommercialRevenue(
  records: PilotTaggedRecord[],
  targetCurrency: string = 'VND'
): { total: number; includedCount: number; excludedPilotOrInvalidCount: number; currency: string } {
  const normCurr = targetCurrency.trim().toUpperCase();
  let total = 0;
  let includedCount = 0;
  let excludedPilotOrInvalidCount = 0;

  for (const r of records) {
    const recCurr = typeof r.currency === 'string' ? r.currency.trim().toUpperCase() : 'VND';
    if (!isCommercialRevenueEligible(r) || recCurr !== normCurr) {
      excludedPilotOrInvalidCount += 1;
      continue;
    }
    total += r.amount!;
    includedCount += 1;
  }

  return { total, includedCount, excludedPilotOrInvalidCount, currency: normCurr };
}

