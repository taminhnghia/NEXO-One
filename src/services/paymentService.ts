import { addDaysIso, genId } from '../utils/format';
import type { PaymentMilestoneItem, ProjectCostItem } from '../types/v11';

export function buildInstallmentSchedule(
  orderId: string,
  totalAmountVnd: number,
  splits: { label: string; percentage: number; offsetDays: number }[] = [
    { label: 'Đặt cọc khởi động', percentage: 40, offsetDays: 0 },
    { label: 'Duyệt giao diện UI/UX', percentage: 30, offsetDays: 14 },
    { label: 'Hoàn thành phát triển', percentage: 20, offsetDays: 30 },
    { label: 'Nghiệm thu & bàn giao', percentage: 10, offsetDays: 45 },
  ],
  startIso: string = new Date().toISOString()
): PaymentMilestoneItem[] {
  const safeTotal = Math.max(0, Math.round(totalAmountVnd));
  let allocated = 0;
  return splits.map((sp, idx) => {
    const isLast = idx === splits.length - 1;
    const expected = isLast ? safeTotal - allocated : Math.round((safeTotal * sp.percentage) / 100);
    allocated += expected;
    return {
      id: genId('PM'),
      orderId,
      label: sp.label,
      percentage: sp.percentage,
      dueDate: addDaysIso(startIso, sp.offsetDays),
      expectedAmount: expected,
      receivedAmount: 0,
      outstandingAmount: expected,
      paymentMethod: 'Demo Payment',
      paymentStatus: 'unpaid',
    };
  });
}

export function deriveOrderPaymentStatus(milestones: PaymentMilestoneItem[]): 'unpaid' | 'partial' | 'paid' | 'refunded' {
  if (!milestones.length) return 'unpaid';
  const totalExpected = milestones.reduce((s, m) => s + m.expectedAmount, 0);
  const totalReceived = milestones.reduce((s, m) => s + m.receivedAmount, 0);
  if (milestones.every((m) => m.paymentStatus === 'refunded')) return 'refunded';
  if (totalReceived <= 0) return 'unpaid';
  if (totalReceived >= totalExpected) return 'paid';
  return 'partial';
}

export function canStartDelivery(params: {
  policy: 'full_paid' | 'deposit_paid' | 'credit_approved' | 'admin_exception';
  totalExpected: number;
  totalReceived: number;
  depositThresholdPct?: number;
  creditApproved?: boolean;
  adminExceptionApproved?: boolean;
}): boolean {
  if (params.policy === 'admin_exception') return Boolean(params.adminExceptionApproved);
  if (params.policy === 'credit_approved') return Boolean(params.creditApproved);
  if (params.policy === 'deposit_paid') {
    const required = Math.round((params.totalExpected * (params.depositThresholdPct || 30)) / 100);
    return params.totalReceived >= required;
  }
  return params.totalReceived >= params.totalExpected && params.totalExpected > 0;
}

export interface ProfitabilitySummary {
  contractValueExclTax: number;
  estimatedCostTotal: number;
  actualCostTotal: number;
  salesCommission: number;
  grossProfitAccounting: number;
  contributionAfterCommission: number;
  contributionMarginPct: number;
  costOverrun: number;
  alerts: string[];
}

export function calculateProjectProfitability(
  contractValueExclTax: number,
  costItems: ProjectCostItem[],
  minMarginPct = 20
): ProfitabilitySummary {
  const value = Math.max(0, Math.round(contractValueExclTax));
  const estimatedCostTotal = costItems.reduce((s, c) => s + Math.round(c.estimatedCost), 0);
  const actualCostTotal = costItems.reduce((s, c) => s + Math.round(c.actualCost), 0);
  const salesCommission = costItems
    .filter((c) => c.category === 'Sales Commission')
    .reduce((s, c) => s + Math.round(c.actualCost || c.estimatedCost), 0);
  const costExclCommission = actualCostTotal - salesCommission;
  const grossProfitAccounting = value - costExclCommission;
  const contributionAfterCommission = value - actualCostTotal;
  const contributionMarginPct = value > 0 ? Number(((contributionAfterCommission / value) * 100).toFixed(2)) : 0;
  const costOverrun = Math.max(0, actualCostTotal - estimatedCostTotal);

  const alerts: string[] = [];
  if (contributionAfterCommission < 0) alerts.push('Dự án đang có nguy cơ âm lợi nhuận.');
  else if (contributionMarginPct < minMarginPct) alerts.push(`Biên đóng góp (${contributionMarginPct}%) dưới ngưỡng ${minMarginPct}%.`);
  if (costOverrun > 0) alerts.push(`Chi phí thực tế vượt dự toán ${costOverrun.toLocaleString('vi-VN')} ₫.`);

  return {
    contractValueExclTax: value,
    estimatedCostTotal,
    actualCostTotal,
    salesCommission,
    grossProfitAccounting,
    contributionAfterCommission,
    contributionMarginPct,
    costOverrun,
    alerts,
  };
}
