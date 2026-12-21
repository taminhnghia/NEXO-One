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

export interface PriceListRuleCandidate {
  id: string;
  tier: PriceListTier;
  currency: 'VND';
  unitPrice: number;
  renewalPrice?: number;
  setupFee?: number;
  approvalStatus: 'draft' | 'pending_approval' | 'approved' | 'expired' | 'archived';
  effectiveFrom?: string;
  expiresAt?: string;
  customerSegment?: string;
}

export function resolveWinningPriceRule(
  candidates: PriceListRuleCandidate[],
  params: { segment?: string; nowMs?: number } = {}
): { rule: PriceListRuleCandidate | null; rejectedReasons: string[] } {
  const now = params.nowMs ?? Date.now();
  const rejectedReasons: string[] = [];

  const valid = candidates.filter((c) => {
    if (c.approvalStatus !== 'approved') {
      rejectedReasons.push(`${c.id}: chưa phê duyệt (${c.approvalStatus})`);
      return false;
    }
    if (c.effectiveFrom && Date.parse(c.effectiveFrom) > now) {
      rejectedReasons.push(`${c.id}: chưa đến ngày hiệu lực`);
      return false;
    }
    if (c.expiresAt && Date.parse(c.expiresAt) < now) {
      rejectedReasons.push(`${c.id}: đã hết hạn`);
      return false;
    }
    if (c.customerSegment && params.segment && c.customerSegment !== params.segment && c.customerSegment !== 'all') {
      return false;
    }
    return true;
  });

  if (!valid.length) {
    return { rule: null, rejectedReasons };
  }

  valid.sort((a, b) => TIER_PRECEDENCE[a.tier] - TIER_PRECEDENCE[b.tier]);
  return { rule: valid[0], rejectedReasons };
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
