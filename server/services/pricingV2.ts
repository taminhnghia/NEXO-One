/**
 * NEXO ONE V1.5 Pricing Engine V2 — precedence resolver, cost/gross margin warnings,
 * and billing-cycle normalization. Complements pricingService.ts.
 */
export type PriceListTier =
  | 'contract'
  | 'promotional'
  | 'enterprise'
  | 'partner'
  | 'reseller'
  | 'business'
  | 'retail';

const TIER_PRECEDENCE: Record<PriceListTier, number> = {
  contract: 1,
  promotional: 2,
  enterprise: 3,
  partner: 4,
  reseller: 5,
  business: 6,
  retail: 7,
};

const VALID_CURRENCIES = new Set(['VND', 'USD', 'EUR', 'JPY', 'CNY', 'SGD']);
const VALID_BILLING_CYCLES = new Set([
  'one_time',
  'monthly',
  'quarterly',
  'semi_annually',
  'annually',
  'biennially',
  'triennially',
  'project',
  'retainer',
]);
const PUBLIC_ANONYMOUS_SEGMENTS = new Set(['', 'all', 'public', 'retail']);
const PUBLIC_ANONYMOUS_TIERS = new Set<PriceListTier>(['retail', 'promotional']);

export interface PriceListRuleCandidate {
  id: string;
  tier: PriceListTier;
  currency: string;
  unitPrice: number;
  renewalPrice?: number;
  setupFee?: number;
  approvalStatus: 'draft' | 'pending_approval' | 'approved' | 'expired' | 'archived';
  ruleVersion?: number | string;
  productId?: string;
  planId?: string;
  variantId?: string;
  billingCycle?: string;
  effectiveFrom?: string;
  expiresAt?: string;
  customerSegment?: string;
  customerId?: string;
  organizationId?: string;
  contractId?: string;
  publicDisplayEligible?: boolean;
}

export interface PricingResolutionParams {
  segment?: string;
  nowMs?: number;
  currency?: string;
  productId?: string;
  planId?: string;
  variantId?: string;
  billingCycle?: string;
  requirePlanLevelMatch?: boolean;
  publicDisplayOnly?: boolean;
  /** Trusted server-resolved customer identity context (NEVER accept from raw client request body). */
  isAuthenticated?: boolean;
  customerId?: string | null;
  organizationId?: string | null;
  activeAuthorizedPartner?: boolean;
  contractIds?: string[];
}

export interface ImmutablePricingSnapshot {
  readonly ruleId: string | null;
  readonly ruleVersion: number | string | null;
  readonly tier: PriceListTier | null;
  readonly productId: string | null;
  readonly planId: string | null;
  readonly variantId: string | null;
  readonly unitPrice: number;
  readonly setupFee: number;
  readonly currency: string;
  readonly billingCycle: string;
  readonly quantity: number;
  readonly discountAmount: number;
  readonly taxRate: number;
  readonly lineSubtotal: number;
  readonly resolvedAt: string;
}

export function createImmutablePricingSnapshot(input: {
  ruleId: string | null;
  ruleVersion: number | string | null;
  tier: PriceListTier | null;
  productId: string | null;
  planId: string | null;
  variantId?: string | null;
  unitPrice: number;
  setupFee: number;
  currency: string;
  billingCycle: string;
  quantity: number;
  discountAmount?: number;
  taxRate: number;
  lineSubtotal: number;
  resolvedAtMs?: number;
}): ImmutablePricingSnapshot {
  return Object.freeze({
    ruleId: input.ruleId,
    ruleVersion: input.ruleVersion,
    tier: input.tier,
    productId: input.productId,
    planId: input.planId,
    variantId: input.variantId ?? null,
    unitPrice: input.unitPrice,
    setupFee: input.setupFee,
    currency: input.currency,
    billingCycle: input.billingCycle,
    quantity: input.quantity,
    discountAmount: input.discountAmount ?? 0,
    taxRate: input.taxRate,
    lineSubtotal: input.lineSubtotal,
    resolvedAt: new Date(input.resolvedAtMs ?? Date.now()).toISOString(),
  });
}

function parseRuleVersion(v: number | string | undefined): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const parsed = Number(v.replace(/^v/i, '').trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

export function resolveWinningPriceRule(
  candidates: PriceListRuleCandidate[],
  params: PricingResolutionParams = {}
): { rule: PriceListRuleCandidate | null; rejectedReasons: string[]; conflictDetected?: boolean } {
  const now = params.nowMs ?? Date.now();
  const rejectedReasons: string[] = [];
  const requestedCurrency = params.currency ? params.currency.trim().toUpperCase() : '';
  const requestedSegment = params.segment ? params.segment.trim().toLowerCase() : '';
  const isAuth = params.isAuthenticated === true;
  const contractSet = new Set((params.contractIds || []).filter(Boolean));

  const valid = candidates.filter((c) => {
    if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id.trim()) {
      rejectedReasons.push('unknown: cấu trúc rule không hợp lệ');
      return false;
    }

    if (!(c.tier in TIER_PRECEDENCE)) {
      rejectedReasons.push(`${c.id}: tier không hợp lệ (${String(c.tier)})`);
      return false;
    }

    if (c.approvalStatus !== 'approved') {
      rejectedReasons.push(`${c.id}: chưa phê duyệt (${c.approvalStatus})`);
      return false;
    }

    const currency = typeof c.currency === 'string' ? c.currency.trim().toUpperCase() : '';
    if (!currency || !VALID_CURRENCIES.has(currency)) {
      rejectedReasons.push(`${c.id}: currency thiếu hoặc không hợp lệ (${currency || 'empty'})`);
      return false;
    }
    if (requestedCurrency && currency !== requestedCurrency) {
      rejectedReasons.push(`${c.id}: currency không khớp (${currency} != ${requestedCurrency})`);
      return false;
    }

    if (typeof c.unitPrice !== 'number' || !Number.isFinite(c.unitPrice) || c.unitPrice <= 0) {
      rejectedReasons.push(`${c.id}: unitPrice không hợp lệ (${String(c.unitPrice)})`);
      return false;
    }
    if (c.setupFee !== undefined && (typeof c.setupFee !== 'number' || !Number.isFinite(c.setupFee) || c.setupFee < 0)) {
      rejectedReasons.push(`${c.id}: setupFee không hợp lệ`);
      return false;
    }
    if (
      c.renewalPrice !== undefined &&
      (typeof c.renewalPrice !== 'number' || !Number.isFinite(c.renewalPrice) || c.renewalPrice < 0)
    ) {
      rejectedReasons.push(`${c.id}: renewalPrice không hợp lệ`);
      return false;
    }

    if (c.effectiveFrom !== undefined) {
      const fromMs = Date.parse(c.effectiveFrom);
      if (!Number.isFinite(fromMs)) {
        rejectedReasons.push(`${c.id}: effectiveFrom không hợp lệ`);
        return false;
      }
      if (fromMs > now) {
        rejectedReasons.push(`${c.id}: chưa đến ngày hiệu lực`);
        return false;
      }
    }
    if (c.expiresAt !== undefined) {
      const expMs = Date.parse(c.expiresAt);
      if (!Number.isFinite(expMs)) {
        rejectedReasons.push(`${c.id}: expiresAt không hợp lệ`);
        return false;
      }
      if (expMs < now) {
        rejectedReasons.push(`${c.id}: đã hết hạn`);
        return false;
      }
    }

    if (c.billingCycle !== undefined) {
      const normalizedCycle = c.billingCycle.trim().toLowerCase();
      if (!VALID_BILLING_CYCLES.has(normalizedCycle)) {
        rejectedReasons.push(`${c.id}: billingCycle không hợp lệ (${c.billingCycle})`);
        return false;
      }
      if (params.billingCycle && normalizedCycle !== params.billingCycle.trim().toLowerCase()) {
        rejectedReasons.push(`${c.id}: billingCycle không khớp`);
        return false;
      }
    }

    // Scope checks: productId, planId, variantId
    if (c.productId && params.productId && c.productId !== params.productId) {
      rejectedReasons.push(`${c.id}: productId không khớp`);
      return false;
    }
    if (params.planId) {
      if (c.planId && c.planId !== params.planId) {
        rejectedReasons.push(`${c.id}: planId không khớp`);
        return false;
      }
      if (params.requirePlanLevelMatch && c.planId !== params.planId) {
        rejectedReasons.push(`${c.id}: thiếu phê duyệt giá cấp planId`);
        return false;
      }
    } else if (c.planId) {
      rejectedReasons.push(`${c.id}: rule giới hạn cho plan ${c.planId}`);
      return false;
    }
    if (c.variantId && c.variantId !== params.variantId) {
      rejectedReasons.push(`${c.id}: variantId không khớp`);
      return false;
    }

    // Strict public display eligibility check
    if (params.publicDisplayOnly) {
      if (c.publicDisplayEligible !== true) {
        rejectedReasons.push(`${c.id}: không đủ điều kiện hiển thị công khai`);
        return false;
      }
      if (!PUBLIC_ANONYMOUS_TIERS.has(c.tier)) {
        rejectedReasons.push(`${c.id}: tier ${c.tier} không được hiển thị công khai`);
        return false;
      }
    }

    const ruleSeg = typeof c.customerSegment === 'string' ? c.customerSegment.trim().toLowerCase() : '';

    // Strict tier & identity authorization (FAIL CLOSED)
    if (c.tier === 'contract') {
      if (!isAuth) {
        rejectedReasons.push(`${c.id}: giá hợp đồng yêu cầu đăng nhập`);
        return false;
      }
      const matchesCustomer = Boolean(c.customerId && params.customerId && c.customerId === params.customerId);
      const matchesOrg = Boolean(c.organizationId && params.organizationId && c.organizationId === params.organizationId);
      const matchesContract = Boolean(c.contractId && contractSet.has(c.contractId));
      if (!matchesCustomer && !matchesOrg && !matchesContract) {
        rejectedReasons.push(`${c.id}: không thuộc đối tượng hợp đồng`);
        return false;
      }
    } else if (c.tier === 'partner' || c.tier === 'reseller') {
      if (!isAuth || params.activeAuthorizedPartner !== true) {
        rejectedReasons.push(`${c.id}: giá đối tác yêu cầu đối tác đang hoạt động`);
        return false;
      }
    } else if (c.tier === 'enterprise' || c.tier === 'business') {
      if (!isAuth) {
        rejectedReasons.push(`${c.id}: tier ${c.tier} yêu cầu định danh hợp lệ`);
        return false;
      }
      if (c.organizationId && c.organizationId !== params.organizationId) {
        rejectedReasons.push(`${c.id}: organizationId không khớp`);
        return false;
      }
      if (ruleSeg && ruleSeg !== 'all' && ruleSeg !== requestedSegment) {
        rejectedReasons.push(`${c.id}: customerSegment không khớp (${ruleSeg})`);
        return false;
      }
    } else {
      // retail / promotional
      if (params.publicDisplayOnly && c.publicDisplayEligible !== true) {
        rejectedReasons.push(`${c.id}: chưa đánh dấu publicDisplayEligible`);
        return false;
      }
      if (c.publicDisplayEligible === false && !isAuth) {
        rejectedReasons.push(`${c.id}: không dành cho khách ẩn danh`);
        return false;
      }
      if (!isAuth) {
        if (!PUBLIC_ANONYMOUS_SEGMENTS.has(ruleSeg)) {
          rejectedReasons.push(`${c.id}: segment ${ruleSeg} không dành cho khách ẩn danh`);
          return false;
        }
      } else if (ruleSeg && ruleSeg !== 'all' && ruleSeg !== 'public' && ruleSeg !== requestedSegment) {
        rejectedReasons.push(`${c.id}: customerSegment không khớp (${ruleSeg})`);
        return false;
      }
    }

    return true;
  });

  if (!valid.length) {
    return { rule: null, rejectedReasons };
  }

  // Deterministic tie-breaking: tier precedence -> higher ruleVersion -> latest effectiveFrom -> lexical id
  valid.sort((a, b) => {
    const tierDiff = TIER_PRECEDENCE[a.tier] - TIER_PRECEDENCE[b.tier];
    if (tierDiff !== 0) return tierDiff;
    const verDiff = parseRuleVersion(b.ruleVersion) - parseRuleVersion(a.ruleVersion);
    if (verDiff !== 0) return verDiff;
    const fromA = a.effectiveFrom ? Date.parse(a.effectiveFrom) : 0;
    const fromB = b.effectiveFrom ? Date.parse(b.effectiveFrom) : 0;
    if (fromB !== fromA) return fromB - fromA;
    return a.id.localeCompare(b.id);
  });

  // Detect conflicting top-priority rules (same tier, version, effectiveFrom, scope, but different unitPrice)
  const top = valid[0];
  const conflicting = valid.slice(1).find(
    (c) =>
      c.tier === top.tier &&
      parseRuleVersion(c.ruleVersion) === parseRuleVersion(top.ruleVersion) &&
      (c.effectiveFrom || '') === (top.effectiveFrom || '') &&
      (c.planId || '') === (top.planId || '') &&
      (c.variantId || '') === (top.variantId || '') &&
      (c.billingCycle || '') === (top.billingCycle || '') &&
      (c.customerSegment || '') === (top.customerSegment || '') &&
      c.unitPrice !== top.unitPrice
  );
  if (conflicting) {
    rejectedReasons.push(`${top.id}/${conflicting.id}: xung đột đơn giá cùng độ ưu tiên`);
    return { rule: null, rejectedReasons, conflictDetected: true };
  }

  return { rule: top, rejectedReasons };
}

export interface DirectCostBreakdown {
  supplierCost: number;
  infrastructureCost: number;
  licenseCost: number;
  implementationCost: number;
  supportCost: number;
  commissionCost: number;
  otherCost: number;
}

export interface GrossMarginSnapshot {
  sellingPrice: number;
  totalDirectCost: number;
  grossProfit: number;
  grossMarginPct: number | null;
  warnings: string[];
  requiresExceptionApproval: boolean;
}

export function computeGrossMarginSnapshot(
  sellingPrice: number,
  costs: Partial<DirectCostBreakdown>,
  policy?: { minMarginPct?: number; maxDiscountPct?: number; appliedDiscountPct?: number; priceListExpired?: boolean }
): GrossMarginSnapshot {
  const totalDirectCost =
    Math.max(0, Math.round(costs.supplierCost || 0)) +
    Math.max(0, Math.round(costs.infrastructureCost || 0)) +
    Math.max(0, Math.round(costs.licenseCost || 0)) +
    Math.max(0, Math.round(costs.implementationCost || 0)) +
    Math.max(0, Math.round(costs.supportCost || 0)) +
    Math.max(0, Math.round(costs.commissionCost || 0)) +
    Math.max(0, Math.round(costs.otherCost || 0));

  const safePrice = Math.max(0, Math.round(sellingPrice));
  const grossProfit = safePrice - totalDirectCost;
  const grossMarginPct = safePrice > 0 ? Math.round((grossProfit / safePrice) * 1000) / 10 : null;

  const warnings: string[] = [];
  if (totalDirectCost === 0) {
    warnings.push('Chưa cập nhật giá vốn trực tiếp — không đủ cơ sở tính biên lợi nhuận.');
  }
  if (safePrice < totalDirectCost) {
    warnings.push('Giá bán thấp hơn tổng giá vốn trực tiếp.');
  }
  if (
    typeof policy?.minMarginPct === 'number' &&
    grossMarginPct !== null &&
    grossMarginPct < policy.minMarginPct
  ) {
    warnings.push(`Biên lợi nhuận (${grossMarginPct}%) thấp hơn mức tối thiểu chính sách (${policy.minMarginPct}%).`);
  }
  if (
    typeof policy?.maxDiscountPct === 'number' &&
    typeof policy?.appliedDiscountPct === 'number' &&
    policy.appliedDiscountPct > policy.maxDiscountPct
  ) {
    warnings.push(`Chiết khấu (${policy.appliedDiscountPct}%) vượt giới hạn quyền (${policy.maxDiscountPct}%).`);
  }
  if (policy?.priceListExpired) {
    warnings.push('Bảng giá tham chiếu đã hết hiệu lực.');
  }

  return {
    sellingPrice: safePrice,
    totalDirectCost,
    grossProfit,
    grossMarginPct,
    warnings,
    requiresExceptionApproval:
      safePrice < totalDirectCost ||
      (typeof policy?.minMarginPct === 'number' && grossMarginPct !== null && grossMarginPct < policy.minMarginPct) ||
      (typeof policy?.maxDiscountPct === 'number' &&
        typeof policy?.appliedDiscountPct === 'number' &&
        policy.appliedDiscountPct > policy.maxDiscountPct),
  };
}
