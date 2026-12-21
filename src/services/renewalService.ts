import { addMonthsIso, daysUntil } from '../utils/format';

export const RENEWAL_REMINDER_DAYS = [90, 60, 30, 15, 7, 3, 1] as const;

export const RENEWAL_CYCLES: { key: string; label: string; months: number; discountPct: number }[] = [
  { key: 'monthly', label: '1 tháng (Monthly)', months: 1, discountPct: 0 },
  { key: 'quarterly', label: '3 tháng (Quarterly)', months: 3, discountPct: 3 },
  { key: 'semi_annual', label: '6 tháng (Semi-annually)', months: 6, discountPct: 5 },
  { key: 'annually', label: '1 năm (Annually)', months: 12, discountPct: 10 },
  { key: 'two_years', label: '2 năm (Two Years)', months: 24, discountPct: 14 },
  { key: 'three_years', label: '3 năm (Three Years)', months: 36, discountPct: 18 },
  { key: 'five_years', label: '5 năm (Five Years)', months: 60, discountPct: 22 },
];

export function calculateRenewalExpiry(
  currentEndDateIso: string,
  nowIso: string,
  months: number,
  policy: 'extend_from_expiry' | 'from_payment_date' = 'extend_from_expiry',
  graceDays = 7
): string {
  const currentMs = new Date(currentEndDateIso).getTime();
  const nowMs = new Date(nowIso).getTime();
  const withinGrace = currentMs + graceDays * 86400000 >= nowMs;
  const baseIso =
    policy === 'extend_from_expiry' && (currentMs > nowMs || withinGrace)
      ? currentEndDateIso
      : nowIso;
  return addMonthsIso(baseIso, months);
}

export function getRenewalReminderMilestone(endDateIso: string): number | null {
  const d = daysUntil(endDateIso);
  if (d < 0) return null;
  for (let i = RENEWAL_REMINDER_DAYS.length - 1; i >= 0; i--) {
    if (d <= RENEWAL_REMINDER_DAYS[i]) return RENEWAL_REMINDER_DAYS[i];
  }
  return null;
}

export function calculateRenewalQuote(params: {
  monthlyUnitPrice: number;
  monthlySupplierCost: number;
  months: number;
  discountPct?: number;
  couponDiscount?: number;
  vatRate?: number;
  commissionRatePct?: number;
}): {
  grossPrice: number;
  cycleDiscount: number;
  couponDiscount: number;
  netBeforeTax: number;
  taxAmount: number;
  totalPayable: number;
  supplierCost: number;
  grossProfit: number;
  commissionAmount: number;
} {
  const grossPrice = Math.round(params.monthlyUnitPrice * params.months);
  const cycleDiscount = Math.round((grossPrice * (params.discountPct || 0)) / 100);
  const afterCycle = Math.max(0, grossPrice - cycleDiscount);
  const couponDiscount = Math.min(afterCycle, Math.max(0, Math.round(params.couponDiscount || 0)));
  const netBeforeTax = Math.max(0, afterCycle - couponDiscount);
  const taxAmount = Math.round((netBeforeTax * (params.vatRate || 0)) / 100);
  const totalPayable = netBeforeTax + taxAmount;
  const supplierCost = Math.round(params.monthlySupplierCost * params.months);
  const grossProfit = netBeforeTax - supplierCost;
  const commissionAmount = Math.max(0, Math.round((netBeforeTax * (params.commissionRatePct || 0)) / 100));
  return {
    grossPrice,
    cycleDiscount,
    couponDiscount,
    netBeforeTax,
    taxAmount,
    totalPayable,
    supplierCost,
    grossProfit,
    commissionAmount,
  };
}
