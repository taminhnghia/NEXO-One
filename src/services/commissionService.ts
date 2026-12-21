import type { CommissionRule } from '../types/v11';

export interface CommissionCalcInput {
  netRevenueExclTax: number;
  directCost: number;
  adBudgetExcluded?: number;
  isRenewal: boolean;
  rule: CommissionRule;
}

export interface CommissionCalcResult {
  baseAmount: number;
  rateApplied: number;
  commissionAmount: number;
  grossMarginPercent: number;
  eligible: boolean;
  reason?: string;
}

export function calculateCommissionByRule(input: CommissionCalcInput): CommissionCalcResult {
  const netRevenue = Math.max(0, Math.round(input.netRevenueExclTax - (input.adBudgetExcluded || 0)));
  const cost = Math.max(0, Math.round(input.directCost));
  const grossProfit = netRevenue - cost;
  const grossMarginPercent = netRevenue > 0 ? Number(((grossProfit / netRevenue) * 100).toFixed(2)) : 0;

  if (!input.rule.active) {
    return { baseAmount: 0, rateApplied: 0, commissionAmount: 0, grossMarginPercent, eligible: false, reason: 'Chính sách hoa hồng đang tạm dừng.' };
  }

  if (grossMarginPercent < input.rule.minGrossMarginPercent) {
    return {
      baseAmount: input.rule.baseType === 'gross_profit' ? grossProfit : netRevenue,
      rateApplied: 0,
      commissionAmount: 0,
      grossMarginPercent,
      eligible: false,
      reason: `Biên lợi nhuận (${grossMarginPercent}%) thấp hơn ngưỡng tối thiểu (${input.rule.minGrossMarginPercent}%).`,
    };
  }

  const rate = input.isRenewal ? input.rule.renewalRate : input.rule.newRate;
  let baseAmount = netRevenue;
  let amount = 0;

  if (input.rule.baseType === 'fixed') {
    baseAmount = netRevenue;
    amount = Math.round(rate);
  } else if (input.rule.baseType === 'gross_profit') {
    baseAmount = Math.max(0, grossProfit);
    amount = Math.round((baseAmount * rate) / 100);
  } else {
    baseAmount = netRevenue;
    amount = Math.round((netRevenue * rate) / 100);
  }

  if (input.rule.maxAmount && input.rule.maxAmount > 0) {
    amount = Math.min(amount, Math.round(input.rule.maxAmount));
  }

  return {
    baseAmount,
    rateApplied: rate,
    commissionAmount: Math.max(0, amount),
    grossMarginPercent,
    eligible: true,
  };
}

export function calculatePartialRefundReversal(
  originalOrderNet: number,
  refundNetAmount: number,
  originalCommission: number
): number {
  if (originalOrderNet <= 0 || originalCommission <= 0 || refundNetAmount <= 0) return 0;
  const ratio = Math.min(1, refundNetAmount / originalOrderNet);
  return Math.round(originalCommission * ratio);
}

export function validateSplitCommission(allocations: number[], budgetLimit: number): { ok: boolean; total: number } {
  const total = allocations.reduce((s, a) => s + Math.max(0, Math.round(a)), 0);
  return { ok: total <= Math.round(budgetLimit), total };
}

export function buildCommissionIdempotencyKey(
  paymentEventId: string,
  partnerId: string,
  commissionType: string
): string {
  return `${paymentEventId}:${partnerId}:${commissionType}`;
}
