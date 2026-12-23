import {
  isValidMinorUnitAmount,
  type JournalEntryType,
  type PaymentProviderId,
  type PaymentStatus,
  type ReconciliationStatus,
  type RefundStatus,
} from '../../src/data/paymentCore.js';

/**
 * Pure Operational Finance & Accounting Engines (V3.9.5 Mega Prompt 18)
 *
 * Strictly integer minor-unit arithmetic (VND = integer VND).
 * Never mixes currencies without an approved conversion policy.
 * Never deletes financial history — all adjustments/reversals are append-only.
 */

export interface BalancedJournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  currency: string;
}

export interface JournalEntryRecord {
  journalId: string;
  entryType: JournalEntryType;
  organizationId: string | null;
  referenceId: string;
  currency: string;
  description: string;
  lines: BalancedJournalLine[];
  totalDebit: number;
  totalCredit: number;
  balanced: boolean;
  isPilot?: boolean;
  createdBy: string;
  createdAt: string;
}

export function buildBalancedJournalEntry(params: {
  journalId: string;
  entryType: JournalEntryType;
  organizationId?: string | null;
  referenceId: string;
  currency: string;
  description: string;
  lines: BalancedJournalLine[];
  isPilot?: boolean;
  createdBy: string;
  createdAtIso?: string;
}): JournalEntryRecord {
  const cur = (params.currency || '').trim().toUpperCase();
  if (!params.lines || params.lines.length < 2) {
    throw new Error('JOURNAL_INVALID: A balanced journal entry requires at least 2 lines.');
  }
  let totalDebit = 0;
  let totalCredit = 0;
  for (const line of params.lines) {
    if (line.currency.toUpperCase() !== cur) {
      throw new Error('MIXED_CURRENCY_FORBIDDEN: All journal lines must share one currency.');
    }
    if (!isValidMinorUnitAmount(line.debit, cur, true) || !isValidMinorUnitAmount(line.credit, cur, true)) {
      throw new Error('JOURNAL_INVALID_AMOUNT: Debit and credit must be non-negative minor-unit integers.');
    }
    totalDebit += line.debit;
    totalCredit += line.credit;
  }
  if (totalDebit !== totalCredit || totalDebit <= 0) {
    throw new Error(`JOURNAL_UNBALANCED: Total debit (${totalDebit}) must equal total credit (${totalCredit}) and be > 0.`);
  }
  return {
    journalId: params.journalId,
    entryType: params.entryType,
    organizationId: params.organizationId ?? null,
    referenceId: params.referenceId,
    currency: cur,
    description: params.description.slice(0, 300),
    lines: params.lines.map((l) => ({ ...l, currency: cur })),
    totalDebit,
    totalCredit,
    balanced: true,
    isPilot: Boolean(params.isPilot),
    createdBy: params.createdBy,
    createdAt: params.createdAtIso || new Date().toISOString(),
  };
}

export interface AllocationTargetInvoice {
  invoiceId: string;
  currency: string;
  outstandingAmount: number;
}

export interface AllocationRequestLine {
  invoiceId: string;
  amount: number;
}

export interface AllocationResult {
  paymentIntentId: string;
  currency: string;
  verifiedAvailable: number;
  allocatedTotal: number;
  unallocatedRemainder: number;
  overpaymentCredit: number;
  allocations: { invoiceId: string; allocatedAmount: number; remainingOnInvoice: number }[];
}

/**
 * Atomic payment allocation planner supporting 1->1, N->1, 1->N, deposit,
 * partial payment, unallocated remainder, and overpayment credit balance.
 */
export function computePaymentAllocations(params: {
  paymentIntentId: string;
  currency: string;
  verifiedAvailableAmount: number;
  invoices: AllocationTargetInvoice[];
  requests: AllocationRequestLine[];
}): AllocationResult {
  const cur = (params.currency || '').trim().toUpperCase();
  if (!isValidMinorUnitAmount(params.verifiedAvailableAmount, cur, false)) {
    throw new Error('INVALID_FUNDS: Verified available amount must be a positive integer.');
  }
  const invMap = new Map<string, AllocationTargetInvoice>();
  for (const inv of params.invoices) {
    if (inv.currency.toUpperCase() !== cur) {
      throw new Error(`MIXED_CURRENCY_FORBIDDEN: Invoice ${inv.invoiceId} currency does not match ${cur}.`);
    }
    invMap.set(inv.invoiceId, { ...inv });
  }

  let allocatedTotal = 0;
  let overpaymentCredit = 0;
  const allocations: AllocationResult['allocations'] = [];

  for (const req of params.requests) {
    if (!isValidMinorUnitAmount(req.amount, cur, false)) {
      throw new Error(`INVALID_ALLOCATION_AMOUNT: Invalid amount for invoice ${req.invoiceId}.`);
    }
    const inv = invMap.get(req.invoiceId);
    if (!inv) {
      throw new Error(`INVOICE_NOT_FOUND: ${req.invoiceId}`);
    }
    if (allocatedTotal + req.amount > params.verifiedAvailableAmount) {
      throw new Error('ALLOCATION_EXCEEDS_VERIFIED_FUNDS: Cannot allocate more than verified funds.');
    }
    if (req.amount > inv.outstandingAmount) {
      const apply = Math.max(0, inv.outstandingAmount);
      overpaymentCredit += req.amount - apply;
      inv.outstandingAmount = 0;
      allocatedTotal += apply;
      allocations.push({
        invoiceId: req.invoiceId,
        allocatedAmount: apply,
        remainingOnInvoice: 0,
      });
    } else {
      inv.outstandingAmount -= req.amount;
      allocatedTotal += req.amount;
      allocations.push({
        invoiceId: req.invoiceId,
        allocatedAmount: req.amount,
        remainingOnInvoice: inv.outstandingAmount,
      });
    }
  }

  const unallocatedRemainder = params.verifiedAvailableAmount - allocatedTotal - overpaymentCredit;
  return {
    paymentIntentId: params.paymentIntentId,
    currency: cur,
    verifiedAvailable: params.verifiedAvailableAmount,
    allocatedTotal,
    unallocatedRemainder: Math.max(0, unallocatedRemainder),
    overpaymentCredit,
    allocations,
  };
}

export interface ReceivableItem {
  receivableId: string;
  organizationId: string;
  currency: string;
  totalContractValue: number;
  amountBilled: number;
  amountReceived: number;
  dueDate: string;
}

export interface ReceivableAgingSummary {
  currency: string;
  totalContractValue: number;
  amountBilled: number;
  amountReceived: number;
  outstandingAmount: number;
  overdueAmount: number;
  buckets: {
    current: number;
    days1To30: number;
    days31To60: number;
    days61To90: number;
    over90: number;
  };
}

export function computeReceivableAging(
  items: readonly ReceivableItem[],
  currency: string,
  asOfMs: number = Date.now()
): ReceivableAgingSummary {
  const targetCur = (currency || '').trim().toUpperCase();
  const summary: ReceivableAgingSummary = {
    currency: targetCur,
    totalContractValue: 0,
    amountBilled: 0,
    amountReceived: 0,
    outstandingAmount: 0,
    overdueAmount: 0,
    buckets: { current: 0, days1To30: 0, days31To60: 0, days61To90: 0, over90: 0 },
  };
  for (const r of items) {
    if ((r.currency || '').trim().toUpperCase() !== targetCur) {
      throw new Error(`MIXED_CURRENCY_FORBIDDEN: Expected ${targetCur} but found ${r.currency}.`);
    }
    const outstanding = Math.max(0, r.amountBilled - r.amountReceived);
    summary.totalContractValue += Math.max(0, r.totalContractValue);
    summary.amountBilled += Math.max(0, r.amountBilled);
    summary.amountReceived += Math.max(0, r.amountReceived);
    summary.outstandingAmount += outstanding;

    if (outstanding <= 0) continue;
    const dueMs = Date.parse(r.dueDate);
    if (!Number.isFinite(dueMs) || dueMs >= asOfMs) {
      summary.buckets.current += outstanding;
    } else {
      const daysOverdue = Math.floor((asOfMs - dueMs) / 86_400_000);
      summary.overdueAmount += outstanding;
      if (daysOverdue <= 30) summary.buckets.days1To30 += outstanding;
      else if (daysOverdue <= 60) summary.buckets.days31To60 += outstanding;
      else if (daysOverdue <= 90) summary.buckets.days61To90 += outstanding;
      else summary.buckets.over90 += outstanding;
    }
  }
  return summary;
}

export function validateCorporateCreditUsage(params: {
  policyApproved: boolean;
  policyStatus: string;
  creditLimit: number;
  currentOutstanding: number;
  requestedAmount: number;
  currency: string;
}): { allowed: boolean; availableCredit: number; reason?: string } {
  if (!params.policyApproved || params.policyStatus !== 'Active') {
    return { allowed: false, availableCredit: 0, reason: 'CREDIT_POLICY_NOT_APPROVED_OR_INACTIVE' };
  }
  if (!isValidMinorUnitAmount(params.requestedAmount, params.currency, false)) {
    return { allowed: false, availableCredit: 0, reason: 'INVALID_REQUESTED_AMOUNT' };
  }
  const availableCredit = Math.max(0, params.creditLimit - Math.max(0, params.currentOutstanding));
  if (params.requestedAmount > availableCredit) {
    return {
      allowed: false,
      availableCredit,
      reason: 'CREDIT_LIMIT_EXCEEDED',
    };
  }
  return { allowed: true, availableCredit };
}

export interface CsvBankRow {
  txId: string;
  txDate: string;
  amount: number;
  currency: string;
  reference: string;
  description?: string;
}

export interface ReconciliationLedgerRecord {
  paymentIntentId: string;
  merchantReference: string;
  amount: number;
  currency: string;
  paymentStatus: PaymentStatus;
}

export interface ReconciliationPreviewItem {
  bankTxId: string;
  reference: string;
  amount: number;
  currency: string;
  status: ReconciliationStatus;
  suggestedPaymentIntentId: string | null;
  requiresManualReview: boolean;
  reason: string;
}

/**
 * Schema-validates bank reconciliation CSV rows, detects duplicates, and suggests matches
 * WITHOUT auto-approving ambiguous or mismatched entries.
 */
export function dryRunBankReconciliationCsv(params: {
  csvText: string;
  existingBankTxIds: ReadonlySet<string>;
  expectedPayments: readonly ReconciliationLedgerRecord[];
}): {
  valid: boolean;
  schemaErrors: string[];
  rowsParsed: number;
  duplicates: string[];
  items: ReconciliationPreviewItem[];
  matchedCount: number;
  reviewRequiredCount: number;
} {
  const lines = (params.csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      valid: false,
      schemaErrors: ['CSV must contain a header row and at least one data row.'],
      rowsParsed: 0,
      duplicates: [],
      items: [],
      matchedCount: 0,
      reviewRequiredCount: 0,
    };
  }
  const header = lines[0].toLowerCase().split(',').map((h) => h.trim());
  const requiredCols = ['txid', 'txdate', 'amount', 'currency', 'reference'];
  const missingCols = requiredCols.filter((c) => !header.includes(c));
  if (missingCols.length > 0) {
    return {
      valid: false,
      schemaErrors: [`Missing required CSV columns: ${missingCols.join(', ')}`],
      rowsParsed: 0,
      duplicates: [],
      items: [],
      matchedCount: 0,
      reviewRequiredCount: 0,
    };
  }
  const idx = Object.fromEntries(header.map((h, i) => [h, i]));
  const seenBatch = new Set<string>();
  const duplicates: string[] = [];
  const schemaErrors: string[] = [];
  const items: ReconciliationPreviewItem[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const txId = cols[idx.txid] || '';
    const amount = Number(cols[idx.amount]);
    const currency = (cols[idx.currency] || '').toUpperCase();
    const reference = cols[idx.reference] || '';
    if (!txId || !Number.isSafeInteger(amount) || amount <= 0 || !currency) {
      schemaErrors.push(`Row ${i + 1}: invalid txId, amount, or currency.`);
      continue;
    }
    if (params.existingBankTxIds.has(txId) || seenBatch.has(txId)) {
      duplicates.push(txId);
      items.push({
        bankTxId: txId,
        reference,
        amount,
        currency,
        status: 'DUPLICATE',
        suggestedPaymentIntentId: null,
        requiresManualReview: true,
        reason: 'Duplicate bank transaction ID detected.',
      });
      continue;
    }
    seenBatch.add(txId);
    if (!reference) {
      items.push({
        bankTxId: txId,
        reference: '',
        amount,
        currency,
        status: 'MISSING_REFERENCE',
        suggestedPaymentIntentId: null,
        requiresManualReview: true,
        reason: 'Missing payment reference on bank statement.',
      });
      continue;
    }
    const candidates = params.expectedPayments.filter(
      (p) => p.merchantReference.toUpperCase() === reference.toUpperCase()
    );
    if (candidates.length === 0) {
      items.push({
        bankTxId: txId,
        reference,
        amount,
        currency,
        status: 'UNMATCHED',
        suggestedPaymentIntentId: null,
        requiresManualReview: true,
        reason: 'No matching PaymentIntent reference found.',
      });
      continue;
    }
    if (candidates.length > 1) {
      items.push({
        bankTxId: txId,
        reference,
        amount,
        currency,
        status: 'REVIEW_REQUIRED',
        suggestedPaymentIntentId: null,
        requiresManualReview: true,
        reason: 'Ambiguous match: multiple PaymentIntents share reference.',
      });
      continue;
    }
    const target = candidates[0];
    if (target.currency.toUpperCase() !== currency) {
      items.push({
        bankTxId: txId,
        reference,
        amount,
        currency,
        status: 'AMOUNT_MISMATCH',
        suggestedPaymentIntentId: target.paymentIntentId,
        requiresManualReview: true,
        reason: `Currency mismatch: bank ${currency} vs intent ${target.currency}.`,
      });
    } else if (amount === target.amount) {
      items.push({
        bankTxId: txId,
        reference,
        amount,
        currency,
        status: 'MATCHED',
        suggestedPaymentIntentId: target.paymentIntentId,
        requiresManualReview: false,
        reason: 'Exact reference, amount, and currency match (pending authorized approval).',
      });
    } else if (amount < target.amount) {
      items.push({
        bankTxId: txId,
        reference,
        amount,
        currency,
        status: 'UNDERPAID',
        suggestedPaymentIntentId: target.paymentIntentId,
        requiresManualReview: true,
        reason: `Bank amount (${amount}) is less than expected (${target.amount}).`,
      });
    } else {
      items.push({
        bankTxId: txId,
        reference,
        amount,
        currency,
        status: 'OVERPAID',
        suggestedPaymentIntentId: target.paymentIntentId,
        requiresManualReview: true,
        reason: `Bank amount (${amount}) exceeds expected (${target.amount}).`,
      });
    }
  }

  return {
    valid: schemaErrors.length === 0,
    schemaErrors,
    rowsParsed: items.length,
    duplicates,
    items,
    matchedCount: items.filter((i) => i.status === 'MATCHED').length,
    reviewRequiredCount: items.filter((i) => i.requiresManualReview).length,
  };
}

export const VALID_REFUND_TRANSITIONS: Record<RefundStatus, ReadonlySet<RefundStatus>> = {
  REQUESTED: new Set<RefundStatus>(['UNDER_REVIEW', 'APPROVED', 'REJECTED']),
  UNDER_REVIEW: new Set<RefundStatus>(['APPROVED', 'REJECTED']),
  APPROVED: new Set<RefundStatus>(['PROCESSING', 'CONFIRMED', 'FAILED']),
  REJECTED: new Set<RefundStatus>([]),
  PROCESSING: new Set<RefundStatus>(['CONFIRMED', 'FAILED']),
  CONFIRMED: new Set<RefundStatus>([]),
  FAILED: new Set<RefundStatus>(['UNDER_REVIEW']),
};

export function validateRefundDecision(params: {
  currentStatus: RefundStatus;
  nextStatus: RefundStatus;
  requestedByUid: string;
  actorUid: string;
  refundAmount: number;
  verifiedPaidAmount: number;
  alreadyRefundedAmount: number;
  currency: string;
  hasVerifiedEvidence?: boolean;
}): { allowed: boolean; reason?: string } {
  if (!isValidMinorUnitAmount(params.refundAmount, params.currency, false)) {
    return { allowed: false, reason: 'INVALID_REFUND_AMOUNT' };
  }
  if (!VALID_REFUND_TRANSITIONS[params.currentStatus]?.has(params.nextStatus)) {
    return { allowed: false, reason: `INVALID_REFUND_TRANSITION_${params.currentStatus}_TO_${params.nextStatus}` };
  }
  const refundableBalance = Math.max(0, params.verifiedPaidAmount - params.alreadyRefundedAmount);
  if (params.refundAmount > refundableBalance) {
    return { allowed: false, reason: 'REFUND_EXCEEDS_REFUNDABLE_BALANCE' };
  }
  // Maker-checker enforcement for approvals
  if (params.nextStatus === 'APPROVED' && params.requestedByUid === params.actorUid) {
    return { allowed: false, reason: 'MAKER_CHECKER_REQUIRED: Requester cannot approve own refund.' };
  }
  if (params.nextStatus === 'CONFIRMED' && !params.hasVerifiedEvidence) {
    return { allowed: false, reason: 'VERIFIED_EVIDENCE_REQUIRED: Cannot confirm refund without provider or bank evidence.' };
  }
  return { allowed: true };
}

/**
 * Generates persistent recurring billing schedules without storing card PAN/CVV.
 */
export function generateBillingSchedule(params: {
  subscriptionId: string;
  cycle: 'monthly' | 'quarterly' | 'annually';
  amount: number;
  setupFee?: number;
  currency: string;
  startDateIso: string;
  periods: number;
  gracePeriodDays?: number;
}): {
  subscriptionId: string;
  currency: string;
  setupCharge: number;
  periods: { sequence: number; dueDate: string; graceEndDate: string; amount: number; status: 'SCHEDULED' }[];
} {
  if (!isValidMinorUnitAmount(params.amount, params.currency, false)) {
    throw new Error('INVALID_BILLING_AMOUNT');
  }
  const startMs = Date.parse(params.startDateIso);
  if (!Number.isFinite(startMs)) throw new Error('INVALID_START_DATE');
  const count = Math.max(1, Math.min(36, Math.floor(params.periods)));
  const monthsPerCycle = params.cycle === 'annually' ? 12 : params.cycle === 'quarterly' ? 3 : 1;
  const graceMs = Math.max(0, params.gracePeriodDays ?? 7) * 86_400_000;

  const periods = [];
  for (let i = 0; i < count; i += 1) {
    const dt = new Date(startMs);
    dt.setUTCMonth(dt.getUTCMonth() + i * monthsPerCycle);
    const dueDate = dt.toISOString();
    const graceEndDate = new Date(dt.getTime() + graceMs).toISOString();
    periods.push({
      sequence: i + 1,
      dueDate,
      graceEndDate,
      amount: params.amount,
      status: 'SCHEDULED' as const,
    });
  }
  return {
    subscriptionId: params.subscriptionId,
    currency: params.currency.toUpperCase(),
    setupCharge: Math.max(0, params.setupFee ?? 0),
    periods,
  };
}

/**
 * Proportional partner commission accrual & refund reversal calculator.
 * Keeps real payouts disabled — internal accrual ledger ONLY.
 */
export function computeProportionalCommission(params: {
  verifiedPaidAmount: number;
  totalOrderAmount: number;
  commissionRatePercent: number;
  currency: string;
  hasValidReferral: boolean;
  partnerMembershipActive: boolean;
  ruleApproved: boolean;
  productEligible: boolean;
  alreadyAccruedAmount?: number;
  refundedAmount?: number;
}): {
  eligible: boolean;
  accrualDelta: number;
  reversalAmount: number;
  netAccrued: number;
  payoutStatus: 'DISABLED_PRECOMMERCIAL';
  reason?: string;
} {
  if (!params.hasValidReferral) return { eligible: false, accrualDelta: 0, reversalAmount: 0, netAccrued: 0, payoutStatus: 'DISABLED_PRECOMMERCIAL', reason: 'NO_VALID_REFERRAL' };
  if (!params.partnerMembershipActive) return { eligible: false, accrualDelta: 0, reversalAmount: 0, netAccrued: 0, payoutStatus: 'DISABLED_PRECOMMERCIAL', reason: 'PARTNER_INACTIVE' };
  if (!params.ruleApproved) return { eligible: false, accrualDelta: 0, reversalAmount: 0, netAccrued: 0, payoutStatus: 'DISABLED_PRECOMMERCIAL', reason: 'RULE_NOT_APPROVED' };
  if (!params.productEligible) return { eligible: false, accrualDelta: 0, reversalAmount: 0, netAccrued: 0, payoutStatus: 'DISABLED_PRECOMMERCIAL', reason: 'PRODUCT_INELIGIBLE' };
  if (params.totalOrderAmount <= 0 || params.commissionRatePercent <= 0) {
    return { eligible: false, accrualDelta: 0, reversalAmount: 0, netAccrued: 0, payoutStatus: 'DISABLED_PRECOMMERCIAL', reason: 'INVALID_RATE_OR_TOTAL' };
  }
  const effectivePaid = Math.max(0, Math.min(params.totalOrderAmount, params.verifiedPaidAmount));
  const netBasis = Math.max(0, effectivePaid - Math.max(0, params.refundedAmount ?? 0));
  const targetTotalCommission = Math.floor((netBasis * params.commissionRatePercent) / 100);
  const already = Math.max(0, params.alreadyAccruedAmount ?? 0);
  if (targetTotalCommission >= already) {
    return {
      eligible: true,
      accrualDelta: targetTotalCommission - already,
      reversalAmount: 0,
      netAccrued: targetTotalCommission,
      payoutStatus: 'DISABLED_PRECOMMERCIAL',
    };
  }
  return {
    eligible: true,
    accrualDelta: 0,
    reversalAmount: already - targetTotalCommission,
    netAccrued: targetTotalCommission,
    payoutStatus: 'DISABLED_PRECOMMERCIAL',
  };
}

/**
 * Internal Marketplace Supplier Payable calculation (NO third-party escrow or auto split payout).
 */
export function computeMarketplacePayable(params: {
  grossVerifiedPayment: number;
  platformFeePercent: number;
  commissionAmount: number;
  refundedAmount?: number;
  currency: string;
}): {
  gross: number;
  platformFee: number;
  commission: number;
  refundAdjustment: number;
  supplierPayable: number;
  settlementMode: 'INTERNAL_LEDGER_ONLY';
} {
  const gross = Math.max(0, params.grossVerifiedPayment);
  const refundAdjustment = Math.max(0, Math.min(gross, params.refundedAmount ?? 0));
  const netGross = gross - refundAdjustment;
  const platformFee = Math.floor((netGross * Math.max(0, params.platformFeePercent)) / 100);
  const commission = Math.max(0, params.commissionAmount);
  const supplierPayable = Math.max(0, netGross - platformFee - commission);
  return {
    gross,
    platformFee,
    commission,
    refundAdjustment,
    supplierPayable,
    settlementMode: 'INTERNAL_LEDGER_ONLY',
  };
}

export interface FinanceKpiRecord {
  currency: string;
  grossOrderValue?: number;
  billedAmount?: number;
  verifiedCashCollected?: number;
  outstandingReceivable?: number;
  overdueReceivable?: number;
  refundAmount?: number;
  providerFee?: number;
  commissionAccrual?: number;
  supplierPayable?: number;
  recurringBilled?: number;
  paymentStatus?: PaymentStatus;
  providerId?: PaymentProviderId;
  isPilot?: boolean;
  reconciled?: boolean;
}

export function aggregateFinanceKpisByCurrency(records: readonly FinanceKpiRecord[]) {
  const buckets: Record<
    string,
    {
      currency: string;
      grossOrderValue: number;
      totalBilled: number;
      verifiedCashCollected: number;
      outstandingReceivables: number;
      overdueReceivables: number;
      refundAmount: number;
      netCollectedCash: number;
      providerFees: number;
      commissionAccrual: number;
      supplierPayables: number;
      recurringBilledAmount: number;
      paymentSuccessRate: number | null;
      paymentFailureRate: number | null;
      reconciliationCompletionRate: number | null;
      excludedPilotCount: number;
    }
  > = {};

  const counters: Record<string, { paid: number; failed: number; total: number; reconciled: number }> = {};

  for (const r of records) {
    const cur = (r.currency || '').trim().toUpperCase();
    if (!cur) continue;
    if (!buckets[cur]) {
      buckets[cur] = {
        currency: cur,
        grossOrderValue: 0,
        totalBilled: 0,
        verifiedCashCollected: 0,
        outstandingReceivables: 0,
        overdueReceivables: 0,
        refundAmount: 0,
        netCollectedCash: 0,
        providerFees: 0,
        commissionAccrual: 0,
        supplierPayables: 0,
        recurringBilledAmount: 0,
        paymentSuccessRate: null,
        paymentFailureRate: null,
        reconciliationCompletionRate: null,
        excludedPilotCount: 0,
      };
      counters[cur] = { paid: 0, failed: 0, total: 0, reconciled: 0 };
    }
    if (r.isPilot) {
      buckets[cur].excludedPilotCount += 1;
      continue;
    }
    const b = buckets[cur];
    const c = counters[cur];
    b.grossOrderValue += Math.max(0, r.grossOrderValue ?? 0);
    b.totalBilled += Math.max(0, r.billedAmount ?? 0);
    b.verifiedCashCollected += Math.max(0, r.verifiedCashCollected ?? 0);
    b.outstandingReceivables += Math.max(0, r.outstandingReceivable ?? 0);
    b.overdueReceivables += Math.max(0, r.overdueReceivable ?? 0);
    b.refundAmount += Math.max(0, r.refundAmount ?? 0);
    b.providerFees += Math.max(0, r.providerFee ?? 0);
    b.commissionAccrual += Math.max(0, r.commissionAccrual ?? 0);
    b.supplierPayables += Math.max(0, r.supplierPayable ?? 0);
    b.recurringBilledAmount += Math.max(0, r.recurringBilled ?? 0);
    if (r.paymentStatus) {
      c.total += 1;
      if (r.paymentStatus === 'PAID' || r.paymentStatus === 'PARTIALLY_PAID') c.paid += 1;
      if (r.paymentStatus === 'FAILED' || r.paymentStatus === 'EXPIRED') c.failed += 1;
      if (r.reconciled) c.reconciled += 1;
    }
  }

  for (const [cur, b] of Object.entries(buckets)) {
    b.netCollectedCash = Math.max(0, b.verifiedCashCollected - b.refundAmount);
    const c = counters[cur];
    b.paymentSuccessRate = c.total > 0 ? Number(((c.paid / c.total) * 100).toFixed(2)) : null;
    b.paymentFailureRate = c.total > 0 ? Number(((c.failed / c.total) * 100).toFixed(2)) : null;
    b.reconciliationCompletionRate = c.total > 0 ? Number(((c.reconciled / c.total) * 100).toFixed(2)) : null;
  }

  return {
    currencies: Object.keys(buckets),
    mixedCurrenciesDetected: Object.keys(buckets).length > 1,
    byCurrency: buckets,
  };
}

/**
 * Pure guardrail preventing service activation from payment intent creation alone.
 */
export function canActivateServiceFromPayment(params: {
  paymentStatus: PaymentStatus;
  verifiedByServer: boolean;
  orderConfirmed: boolean;
  fulfillmentApproved: boolean;
}): boolean {
  return (
    params.verifiedByServer === true &&
    params.paymentStatus === 'PAID' &&
    params.orderConfirmed === true &&
    params.fulfillmentApproved === true
  );
}
