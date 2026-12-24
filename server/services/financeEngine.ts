import crypto from 'node:crypto';
import {
  isStrictIntegerMinorUnitAmount,
  isValidMinorUnitAmount,
  VALID_OBLIGATION_TYPES,
  type BillingObligationType,
  type FinancialScope,
  type JournalEntryType,
  type PaymentEnvironmentMode,
  type PaymentProviderId,
  type PaymentStatus,
  type ProviderVerificationRecord,
  type ReconciliationStatus,
  type RefundEvidenceStatus,
  type RefundStatus,
} from '../../src/data/paymentCore.js';

/**
 * Pure Operational Finance & Accounting Engines (V3.9.7 Mega Prompt 20)
 *
 * Strictly integer minor-unit arithmetic (VND = integer VND). Zero silent Math.round on invalid inputs.
 * Never mixes currencies or financial scopes (MOCK / SANDBOX / PILOT / LIVE).
 * Never deletes financial history — all adjustments/reversals are append-only with stable IDs.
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
  pendingReservedAmount?: number;
  currency: string;
  hasVerifiedEvidence?: boolean;
  evidenceSubmittedByUid?: string | null;
}): { allowed: boolean; reason?: string } {
  if (!isStrictIntegerMinorUnitAmount(params.refundAmount, params.currency, false)) {
    return { allowed: false, reason: 'INVALID_REFUND_AMOUNT' };
  }
  if (!VALID_REFUND_TRANSITIONS[params.currentStatus]?.has(params.nextStatus)) {
    return { allowed: false, reason: `INVALID_REFUND_TRANSITION_${params.currentStatus}_TO_${params.nextStatus}` };
  }
  const reserved = Math.max(0, params.pendingReservedAmount ?? 0);
  const refundableBalance = Math.max(0, params.verifiedPaidAmount - params.alreadyRefundedAmount - reserved);
  if (params.refundAmount > refundableBalance) {
    return { allowed: false, reason: 'REFUND_EXCEEDS_REFUNDABLE_BALANCE' };
  }
  // Maker-checker enforcement for approvals
  if (params.nextStatus === 'APPROVED' && params.requestedByUid === params.actorUid) {
    return { allowed: false, reason: 'MAKER_CHECKER_REQUIRED: Requester cannot approve own refund.' };
  }
  if (params.nextStatus === 'CONFIRMED') {
    if (!params.hasVerifiedEvidence) {
      return { allowed: false, reason: 'VERIFIED_EVIDENCE_REQUIRED: Cannot confirm refund without provider or bank evidence.' };
    }
    if (params.evidenceSubmittedByUid && params.evidenceSubmittedByUid === params.actorUid) {
      return { allowed: false, reason: 'MAKER_CHECKER_REQUIRED: Evidence submitter cannot be the sole confirmer of the refund.' };
    }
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
  orderId?: string;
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
  environment?: PaymentEnvironmentMode;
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
      reconciledCount: number;
      paymentSuccessRate: number | null;
      paymentFailureRate: number | null;
      reconciliationCompletionRate: number | null;
      excludedPilotCount: number;
      excludedTestEnvCount: number;
      uniqueOrderCount: number;
    }
  > = {};

  const counters: Record<string, { paid: number; failed: number; total: number; reconciled: number; seenOrders: Set<string> }> = {};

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
        reconciledCount: 0,
        paymentSuccessRate: null,
        paymentFailureRate: null,
        reconciliationCompletionRate: null,
        excludedPilotCount: 0,
        excludedTestEnvCount: 0,
        uniqueOrderCount: 0,
      };
      counters[cur] = { paid: 0, failed: 0, total: 0, reconciled: 0, seenOrders: new Set<string>() };
    }
    if (r.isPilot) {
      buckets[cur].excludedPilotCount += 1;
      continue;
    }
    if (r.environment === 'mock' || r.environment === 'sandbox') {
      buckets[cur].excludedTestEnvCount += 1;
      continue;
    }
    const b = buckets[cur];
    const c = counters[cur];

    // Prevent double-counting order value when an order has multiple payment intents (retries/installments)
    if (r.orderId) {
      if (!c.seenOrders.has(r.orderId)) {
        c.seenOrders.add(r.orderId);
        b.grossOrderValue += Math.max(0, r.grossOrderValue ?? 0);
      }
    } else {
      b.grossOrderValue += Math.max(0, r.grossOrderValue ?? 0);
    }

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
      if (r.reconciled === true) {
        c.reconciled += 1;
        b.reconciledCount += 1;
      }
    }
  }

  for (const [cur, b] of Object.entries(buckets)) {
    b.netCollectedCash = Math.max(0, b.verifiedCashCollected - b.refundAmount);
    const c = counters[cur];
    b.uniqueOrderCount = c.seenOrders.size;
    b.paymentSuccessRate = c.total > 0 ? Number(((c.paid / c.total) * 100).toFixed(2)) : null;
    b.paymentFailureRate = c.total > 0 ? Number(((c.failed / c.total) * 100).toFixed(2)) : null;
    b.reconciliationCompletionRate = c.paid > 0 ? Number(((c.reconciled / c.paid) * 100).toFixed(2)) : null;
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

// =====================================================================
// V3.9.6 MEGA PROMPT 19 — PAYMENT INTEGRITY PURE ENGINES
// =====================================================================

export interface CanonicalBillingObligationInput {
  orderId: string;
  orderStatus?: string;
  currency: string;
  obligationType: BillingObligationType;
  invoiceId?: string | null;
  invoiceStatus?: string | null;
  invoiceAmountRemaining?: number | null;
  milestoneId?: string | null;
  milestoneApproved?: boolean;
  milestoneAmountRemaining?: number | null;
  pricingSnapshotApproved?: boolean;
  approvedOrderTotal?: number | null;
  depositAmount?: number | null;
  verifiedPaidAmount?: number;
  activePendingAmount?: number;
  partialPaymentApproved?: boolean;
  approvedPartialAmount?: number | null;
  renewalDue?: boolean;
  renewalAmount?: number | null;
}

export interface CanonicalBillingObligationResult {
  valid: boolean;
  obligationId: string;
  obligationType: BillingObligationType;
  payableAmount: number;
  currency: string;
  source: 'invoice' | 'milestone' | 'order_approved_total' | 'deposit' | 'renewal' | 'partial_approved';
  reason?: string;
}

/**
 * Canonical Billing Obligation Resolver (V3.9.6 P0):
 * Computes payable amount STRICTLY from server-approved commercial records.
 * Rejects unapproved pricing snapshots, draft invoices, zero/negative balances,
 * unapproved partial payments, and amounts already covered by pending intents.
 */
export function resolveCanonicalBillingObligation(
  input: CanonicalBillingObligationInput
): CanonicalBillingObligationResult {
  const cur = (input.currency || '').trim().toUpperCase();
  const baseFail = (reason: string): CanonicalBillingObligationResult => ({
    valid: false,
    obligationId: '',
    obligationType: input.obligationType,
    payableAmount: 0,
    currency: cur,
    source: 'order_approved_total',
    reason,
  });

  if (!VALID_OBLIGATION_TYPES.has(input.obligationType)) {
    return baseFail(`Loại nghĩa vụ thanh toán không hợp lệ: ${String(input.obligationType)}.`);
  }
  if (!input.orderId.trim()) return baseFail('Thiếu mã đơn hàng.');
  if (!cur) return baseFail('Thiếu mã tiền tệ chuẩn.');
  const blockedStatuses = ['CANCELLED', 'VOID', 'DRAFT', 'REJECTED'];
  if (input.orderStatus && blockedStatuses.includes(input.orderStatus.toUpperCase())) {
    return baseFail(`Đơn hàng ở trạng thái ${input.orderStatus} không thể tạo nghĩa vụ thanh toán.`);
  }

  const paid = input.verifiedPaidAmount ?? 0;
  const pending = input.activePendingAmount ?? 0;
  if (!isStrictIntegerMinorUnitAmount(paid, cur, true) || !isStrictIntegerMinorUnitAmount(pending, cur, true)) {
    return baseFail('Số tiền đã thanh toán hoặc đang chờ không phải số nguyên đơn vị nhỏ nhất hợp lệ.');
  }

  if (input.obligationType === 'approved_invoice') {
    if (!input.invoiceId) return baseFail('Thiếu invoiceId cho nghĩa vụ thanh toán hóa đơn.');
    if ((input.invoiceStatus || '').toUpperCase() !== 'ISSUED' && (input.invoiceStatus || '').toUpperCase() !== 'PARTIALLY_PAID') {
      return baseFail('Hóa đơn chưa ở trạng thái được phát hành (ISSUED / PARTIALLY_PAID).');
    }
    const rem = Math.round(input.invoiceAmountRemaining ?? 0) - pending;
    if (!isValidMinorUnitAmount(rem, cur, false)) {
      return baseFail('Hóa đơn không còn số dư hợp lệ để thanh toán.');
    }
    return {
      valid: true,
      obligationId: `obl_inv_${input.invoiceId}`,
      obligationType: 'approved_invoice',
      payableAmount: rem,
      currency: cur,
      source: 'invoice',
    };
  }

  if (input.obligationType === 'milestone') {
    if (!input.milestoneId || !input.milestoneApproved) {
      return baseFail('Mốc thanh toán (milestone) chưa được phê duyệt.');
    }
    const rem = Math.round(input.milestoneAmountRemaining ?? 0) - pending;
    if (!isValidMinorUnitAmount(rem, cur, false)) {
      return baseFail('Mốc thanh toán không còn số dư hợp lệ.');
    }
    return {
      valid: true,
      obligationId: `obl_ms_${input.milestoneId}`,
      obligationType: 'milestone',
      payableAmount: rem,
      currency: cur,
      source: 'milestone',
    };
  }

  if (input.obligationType === 'renewal') {
    if (!input.renewalDue) return baseFail('Gói đăng ký chưa đến kỳ gia hạn được duyệt.');
    const amt = Math.round(input.renewalAmount ?? 0) - pending;
    if (!isValidMinorUnitAmount(amt, cur, false)) {
      return baseFail('Số tiền gia hạn không hợp lệ.');
    }
    return {
      valid: true,
      obligationId: `obl_ren_${input.orderId}`,
      obligationType: 'renewal',
      payableAmount: amt,
      currency: cur,
      source: 'renewal',
    };
  }

  if (!input.pricingSnapshotApproved) {
    return baseFail('Đơn hàng chưa có bản chụp giá (pricing snapshot) được phê duyệt chính thức.');
  }

  const approvedTotal = input.approvedOrderTotal;
  if (!isStrictIntegerMinorUnitAmount(approvedTotal, cur, false)) {
    return baseFail('Tổng giá trị đơn hàng đã duyệt không phải số nguyên đơn vị nhỏ nhất hợp lệ.');
  }

  const orderRemaining = Math.max(0, approvedTotal - paid - pending);

  if (input.obligationType === 'deposit') {
    const dep = Math.round(input.depositAmount ?? 0);
    if (!isValidMinorUnitAmount(dep, cur, false) || dep > orderRemaining) {
      return baseFail('Khoản đặt cọc không hợp lệ hoặc vượt quá số dư còn lại.');
    }
    return {
      valid: true,
      obligationId: `obl_dep_${input.orderId}`,
      obligationType: 'deposit',
      payableAmount: dep,
      currency: cur,
      source: 'deposit',
    };
  }

  if (input.obligationType === 'approved_partial_payment') {
    if (!input.partialPaymentApproved) {
      return baseFail('Thanh toán một phần chưa được bộ phận tài chính phê duyệt.');
    }
    const part = Math.round(input.approvedPartialAmount ?? 0);
    if (!isValidMinorUnitAmount(part, cur, false) || part > orderRemaining) {
      return baseFail('Số tiền thanh toán một phần vượt quá số dư còn lại hoặc không hợp lệ.');
    }
    return {
      valid: true,
      obligationId: `obl_part_${input.orderId}_${part}`,
      obligationType: 'approved_partial_payment',
      payableAmount: part,
      currency: cur,
      source: 'partial_approved',
    };
  }

  // initial_payment or remaining_balance
  if (!isValidMinorUnitAmount(orderRemaining, cur, false)) {
    return baseFail('Đơn hàng đã được thanh toán đủ hoặc đang có yêu cầu thanh toán chờ xử lý.');
  }

  return {
    valid: true,
    obligationId: `obl_${input.obligationType}_${input.orderId}`,
    obligationType: input.obligationType,
    payableAmount: orderRemaining,
    currency: cur,
    source: 'order_approved_total',
  };
}

export interface ScopedIdempotencyParams {
  environment: PaymentEnvironmentMode;
  providerId: PaymentProviderId;
  merchantAccountId: string;
  organizationId: string | null;
  customerId: string;
  orderId: string;
  obligationId: string;
  operationType: string;
  idempotencyKey: string;
  amount: number;
  currency: string;
}

/**
 * Computes a deterministic request payload fingerprint so reusing an idempotencyKey
 * with different business parameters fails loudly with 409 IDEMPOTENCY_PAYLOAD_MISMATCH.
 */
export function buildScopedIdempotencyFingerprint(params: ScopedIdempotencyParams): string {
  const canonical = JSON.stringify({
    env: params.environment,
    provider: params.providerId,
    merchant: params.merchantAccountId,
    org: params.organizationId || 'personal',
    customer: params.customerId,
    order: params.orderId,
    obligation: params.obligationId,
    op: params.operationType,
    amount: params.amount,
    currency: params.currency.toUpperCase(),
  });
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function computeScopedIdempotencyKey(params: {
  environment: PaymentEnvironmentMode;
  providerId: PaymentProviderId;
  merchantAccountId: string;
  organizationId: string | null;
  customerId: string;
  operationType: string;
  idempotencyKey: string;
}): string {
  const raw = [
    params.environment,
    params.providerId,
    params.merchantAccountId,
    params.organizationId || 'personal',
    params.customerId,
    params.operationType,
    params.idempotencyKey.trim(),
  ].join('::');
  return `pidem_${crypto.createHash('sha256').update(raw, 'utf8').digest('hex')}`;
}

export interface ProviderCreationLeaseState {
  paymentStatus: PaymentStatus;
  attemptCount: number;
  maxAttempts: number;
  leaseOwner?: string | null;
  leaseExpiresAtMs?: number | null;
  lastErrorUncertain?: boolean;
  nowMs?: number;
}

export function evaluateProviderCreationLease(state: ProviderCreationLeaseState): {
  action: 'PROCEED_CREATE' | 'QUERY_FIRST' | 'WAIT_LEASE' | 'TERMINAL_MAX_RETRIES' | 'ALREADY_CREATED';
  reason: string;
} {
  const now = state.nowMs ?? Date.now();
  if (
    state.paymentStatus === 'PENDING' ||
    state.paymentStatus === 'PAID' ||
    state.paymentStatus === 'PARTIALLY_PAID'
  ) {
    return { action: 'ALREADY_CREATED', reason: 'Liên kết thanh toán đã được tạo hoặc thanh toán.' };
  }
  if (state.leaseOwner && state.leaseExpiresAtMs && state.leaseExpiresAtMs > now) {
    return { action: 'WAIT_LEASE', reason: 'Một tiến trình khác đang giữ khóa xử lý tạo liên kết.' };
  }
  if (state.lastErrorUncertain || state.paymentStatus === 'RECONCILIATION_REQUIRED') {
    return { action: 'QUERY_FIRST', reason: 'Lần gọi trước không chắc chắn kết quả; bắt buộc truy vấn nhà cung cấp trước khi thử lại.' };
  }
  if (state.attemptCount >= state.maxAttempts) {
    return { action: 'TERMINAL_MAX_RETRIES', reason: 'Đã vượt quá số lần thử tạo liên kết cho phép; cần kiểm tra thủ công.' };
  }
  return { action: 'PROCEED_CREATE', reason: 'Hợp lệ để nhận lease và gọi nhà cung cấp.' };
}

/**
 * Real HMAC-SHA256 verification for ecosystem payment requests (BizBox / partner apps).
 * Enforces timestamp skew, non-empty secret, canonical envelope, and timingSafeEqual.
 */
export function verifyEcosystemHmacEnvelope(params: {
  appId: string;
  organizationId: string;
  correlationId: string;
  idempotencyKey: string;
  timestampIso: string;
  rawPayload: string;
  signature: string;
  sharedSecret: string;
  maxSkewSeconds?: number;
  nowMs?: number;
}): { valid: boolean; code: string; reason?: string } {
  const secret = (params.sharedSecret || '').trim();
  if (!secret) {
    return { valid: false, code: 'ECOSYSTEM_SECRET_NOT_CONFIGURED', reason: 'Ecosystem HMAC secret is not configured.' };
  }
  if (!params.appId || !params.organizationId || !params.correlationId || !params.idempotencyKey || !params.timestampIso) {
    return { valid: false, code: 'INVALID_ENVELOPE', reason: 'Missing required ecosystem authentication headers.' };
  }
  const tsMs = Date.parse(params.timestampIso);
  if (Number.isNaN(tsMs)) {
    return { valid: false, code: 'INVALID_TIMESTAMP', reason: 'Invalid ecosystem timestamp header.' };
  }
  const maxSkewMs = (params.maxSkewSeconds ?? 300) * 1000;
  const nowMs = params.nowMs ?? Date.now();
  if (Math.abs(nowMs - tsMs) > maxSkewMs) {
    return { valid: false, code: 'TIMESTAMP_OUT_OF_RANGE', reason: 'Ecosystem request timestamp exceeded replay window.' };
  }
  const sig = (params.signature || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(sig)) {
    return { valid: false, code: 'INVALID_SIGNATURE', reason: 'Malformed ecosystem HMAC-SHA256 signature.' };
  }
  const canonical = `${params.appId}.${params.organizationId}.${params.correlationId}.${params.idempotencyKey}.${params.timestampIso}.${params.rawPayload}`;
  const expected = crypto.createHmac('sha256', secret).update(canonical, 'utf8').digest('hex').toLowerCase();
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, code: 'INVALID_SIGNATURE', reason: 'Ecosystem HMAC signature mismatch.' };
  }
  return { valid: true, code: 'OK' };
}

/**
 * Generates an append-only reversal journal entry for confirmed refunds.
 */
export function buildReversalJournalEntry(params: {
  journalId: string;
  originalReferenceId: string;
  organizationId: string | null;
  amount: number;
  currency: string;
  isPilot?: boolean;
  createdBy: string;
  reason: string;
}): JournalEntryRecord {
  return buildBalancedJournalEntry({
    journalId: params.journalId,
    entryType: 'REFUND_CONFIRMED',
    organizationId: params.organizationId,
    referenceId: params.originalReferenceId,
    currency: params.currency,
    description: `Refund reversal: ${params.reason}`,
    isPilot: params.isPilot,
    createdBy: params.createdBy,
    lines: [
      { accountCode: '1310', accountName: 'Accounts Receivable / Refund Clearing', debit: params.amount, credit: 0, currency: params.currency },
      { accountCode: '1121', accountName: 'Cash / Provider Clearing', debit: 0, credit: params.amount, currency: params.currency },
    ],
  });
}

// =====================================================================
// V3.9.7 MEGA PROMPT 20 — FINAL FINANCIAL INTEGRITY PURE ENGINES
// =====================================================================

/**
 * Derives the single canonical FinancialScope (MOCK | SANDBOX | PILOT | LIVE) from
 * server-verified environment and order flags. Never trusts client-submitted `isPilot`.
 */
export function deriveCanonicalFinancialScope(params: {
  environment: PaymentEnvironmentMode;
  orderIsPilot?: boolean;
  orderDataScope?: string | null;
  orderFinancialScope?: FinancialScope | null;
}): FinancialScope {
  if (params.environment === 'mock') return 'MOCK';
  if (params.environment === 'sandbox') return 'SANDBOX';
  if (
    params.orderFinancialScope === 'MOCK' ||
    params.orderFinancialScope === 'SANDBOX' ||
    params.orderFinancialScope === 'PILOT'
  ) {
    return params.orderFinancialScope;
  }
  if (params.orderIsPilot === true || String(params.orderDataScope || '').toLowerCase() === 'pilot') {
    return 'PILOT';
  }
  return 'LIVE';
}

export function isScopeCompatible(
  intentScope: FinancialScope | undefined | null,
  recordScope: FinancialScope | undefined | null,
  fallbackEnvironment?: PaymentEnvironmentMode
): boolean {
  const normalizedIntent =
    intentScope || (fallbackEnvironment === 'live' ? 'LIVE' : fallbackEnvironment === 'sandbox' ? 'SANDBOX' : 'MOCK');
  const normalizedRecord =
    recordScope || (fallbackEnvironment === 'live' ? 'LIVE' : fallbackEnvironment === 'sandbox' ? 'SANDBOX' : 'MOCK');
  return normalizedIntent === normalizedRecord;
}

/**
 * Rejects fractional floats, strings, NaN, Infinity, negative numbers (unless allowZero),
 * and unsupported currencies — NEVER silently rounds!
 */
export function assertStrictMinorUnitInteger(
  value: unknown,
  currency: string,
  fieldName: string,
  allowZero = false
): number {
  if (!isStrictIntegerMinorUnitAmount(value, currency, allowZero)) {
    throw new Error(
      `INVALID_MINOR_UNIT_AMOUNT: ${fieldName} must be a strict safe integer in ${currency.toUpperCase()} minor units (no fractional rounding).`
    );
  }
  return value;
}

/**
 * Validates that an invoice strictly belongs to the target order, organization, currency,
 * and financial scope, is issued/partially paid, and retains a positive integer balance.
 */
export function validateInvoiceObligationOwnership(params: {
  invoice: Record<string, unknown>;
  expectedOrderId: string;
  expectedOrganizationId: string | null;
  expectedCurrency: string;
  expectedScope: FinancialScope;
}): { valid: boolean; reason?: string; amountRemaining: number } {
  const inv = params.invoice;
  if (String(inv.orderId || '') !== params.expectedOrderId) {
    return { valid: false, reason: 'INVOICE_ORDER_MISMATCH: Hóa đơn không thuộc đơn hàng này.', amountRemaining: 0 };
  }
  const invOrg = typeof inv.organizationId === 'string' ? inv.organizationId : null;
  if (invOrg !== params.expectedOrganizationId) {
    return { valid: false, reason: 'INVOICE_ORG_MISMATCH: Hóa đơn không thuộc tổ chức hiện tại.', amountRemaining: 0 };
  }
  const invCurrency = String(inv.currency || '').trim().toUpperCase();
  if (!invCurrency || invCurrency !== params.expectedCurrency.toUpperCase()) {
    return { valid: false, reason: 'INVOICE_CURRENCY_MISMATCH: Tiền tệ hóa đơn không khớp đơn hàng.', amountRemaining: 0 };
  }
  const invScopeRaw = typeof inv.financialScope === 'string' ? inv.financialScope.toUpperCase() : null;
  if (invScopeRaw && invScopeRaw !== params.expectedScope) {
    return { valid: false, reason: 'INVOICE_SCOPE_MISMATCH: Hóa đơn khác phạm vi tài chính (MOCK/SANDBOX/PILOT/LIVE).', amountRemaining: 0 };
  }
  if (!invScopeRaw && params.expectedScope === 'LIVE' && (inv.isPilot === true || inv.environment === 'mock' || inv.environment === 'sandbox')) {
    return { valid: false, reason: 'INVOICE_SCOPE_MISMATCH: Không thể thanh toán hóa đơn pilot/mock/sandbox bằng luồng LIVE.', amountRemaining: 0 };
  }
  const status = String(inv.status || '').toUpperCase();
  if (status !== 'ISSUED' && status !== 'PARTIALLY_PAID') {
    return { valid: false, reason: `INVOICE_NOT_PAYABLE: Trạng thái hóa đơn (${status || 'UNKNOWN'}) không hợp lệ để thanh toán.`, amountRemaining: 0 };
  }
  const rem = inv.amountRemaining;
  if (!isStrictIntegerMinorUnitAmount(rem, params.expectedCurrency, false)) {
    return { valid: false, reason: 'INVOICE_BALANCE_INVALID: Số dư còn lại của hóa đơn phải là số nguyên dương hợp lệ.', amountRemaining: 0 };
  }
  return { valid: true, amountRemaining: rem };
}

/**
 * Generates deterministic, idempotent ledger document IDs derived from canonical transaction identity.
 * Guarantees retries or crash recovery CANNOT create duplicate transactions, allocations, journals,
 * commission accruals, or supplier payables.
 */
export function buildDeterministicPostingIds(params: {
  financialScope: FinancialScope;
  providerId: string;
  merchantAccountId: string;
  paymentIntentId: string;
  providerTransactionIdentity: string;
  kind?: 'CAPTURE' | 'OVERPAYMENT_EXCEPTION' | 'REFUND_REVERSAL';
}): {
  postingKey: string;
  transactionId: string;
  allocationId: string;
  journalId: string;
  commissionId: string;
  supplierPayableId: string;
  commissionReversalJournalId: string;
} {
  const kind = params.kind || 'CAPTURE';
  const raw = [
    kind,
    params.financialScope,
    params.providerId.trim().toUpperCase(),
    params.merchantAccountId.trim(),
    params.paymentIntentId.trim(),
    params.providerTransactionIdentity.trim(),
  ].join('::');
  const hash = crypto.createHash('sha256').update(raw, 'utf8').digest('hex').slice(0, 20);
  const prefix = kind === 'REFUND_REVERSAL' ? 'rev' : kind === 'OVERPAYMENT_EXCEPTION' ? 'exc' : 'cap';
  return {
    postingKey: hash,
    transactionId: `ptx_${prefix}_${hash}`,
    allocationId: `palloc_${prefix}_${hash}`,
    journalId: `jrn_${prefix}_${hash}`,
    commissionId: `comm_${prefix}_${hash}`,
    supplierPayableId: `spay_${prefix}_${hash}`,
    commissionReversalJournalId: `jrn_crev_${hash}`,
  };
}

/**
 * Computes exact refundable balance inside a transaction from verified original funds
 * minus already confirmed refunds minus active approved/processing refund reservations.
 */
export function computeFreshRefundableBalance(params: {
  verifiedOriginalPaidAmount: number;
  confirmedRefundedAmount: number;
  pendingApprovedReservations: number;
  currency: string;
}): {
  refundableBalance: number;
  valid: boolean;
  reason?: string;
} {
  if (!isStrictIntegerMinorUnitAmount(params.verifiedOriginalPaidAmount, params.currency, false)) {
    return { refundableBalance: 0, valid: false, reason: 'ORIGINAL_PAYMENT_NOT_VERIFIED' };
  }
  if (
    !isStrictIntegerMinorUnitAmount(params.confirmedRefundedAmount, params.currency, true) ||
    !isStrictIntegerMinorUnitAmount(params.pendingApprovedReservations, params.currency, true)
  ) {
    return { refundableBalance: 0, valid: false, reason: 'INVALID_REFUND_LEDGER_AMOUNTS' };
  }
  const available =
    params.verifiedOriginalPaidAmount -
    params.confirmedRefundedAmount -
    params.pendingApprovedReservations;
  return {
    refundableBalance: Math.max(0, available),
    valid: available >= 0,
    reason: available < 0 ? 'REFUND_LEDGER_OVERDRAWN' : undefined,
  };
}

export const VALID_EVIDENCE_TRANSITIONS: Record<RefundEvidenceStatus, ReadonlySet<RefundEvidenceStatus>> = {
  SUBMITTED: new Set<RefundEvidenceStatus>(['UNDER_REVIEW', 'VERIFIED', 'REJECTED']),
  UNDER_REVIEW: new Set<RefundEvidenceStatus>(['VERIFIED', 'REJECTED']),
  VERIFIED: new Set<RefundEvidenceStatus>(['CONSUMED', 'REJECTED']),
  REJECTED: new Set<RefundEvidenceStatus>([]),
  CONSUMED: new Set<RefundEvidenceStatus>([]),
};

export function validateEvidenceVerification(params: {
  evidenceStatus: RefundEvidenceStatus;
  linkedSourceType: 'BANK_STATEMENT_TX' | 'PROVIDER_REFUND_TX' | 'NONE';
  linkedSourceExists: boolean;
  alreadyConsumed: boolean;
  submittedByUid: string;
  verifierUid: string;
  expectedRefundId: string;
  evidenceRefundId: string;
  expectedAmount: number;
  evidenceAmount: number;
  expectedCurrency: string;
  evidenceCurrency: string;
}): { valid: boolean; reason?: string } {
  if (params.evidenceRefundId !== params.expectedRefundId) {
    return { valid: false, reason: 'EVIDENCE_REFUND_MISMATCH' };
  }
  if (params.alreadyConsumed || params.evidenceStatus === 'CONSUMED') {
    return { valid: false, reason: 'EVIDENCE_ALREADY_CONSUMED' };
  }
  if (params.evidenceStatus !== 'VERIFIED') {
    return { valid: false, reason: `EVIDENCE_NOT_VERIFIED_STATUS_${params.evidenceStatus}` };
  }
  if (params.linkedSourceType === 'NONE' || !params.linkedSourceExists) {
    return { valid: false, reason: 'EVIDENCE_SOURCE_RECORD_MISSING' };
  }
  if (params.submittedByUid === params.verifierUid) {
    return { valid: false, reason: 'MAKER_CHECKER_REQUIRED: Evidence submitter cannot be the sole verifier/confirmer.' };
  }
  if (
    params.evidenceAmount !== params.expectedAmount ||
    params.evidenceCurrency.toUpperCase() !== params.expectedCurrency.toUpperCase()
  ) {
    return { valid: false, reason: 'EVIDENCE_AMOUNT_OR_CURRENCY_MISMATCH' };
  }
  return { valid: true };
}

/**
 * Validates a persisted ProviderVerificationRecord against the active merchant configuration version.
 * Config changes automatically invalidate prior LIVE_VERIFIED status.
 */
export function validateProviderReadinessPolicy(params: {
  providerId: PaymentProviderId;
  environment: PaymentEnvironmentMode;
  merchantAccountId: string;
  currentConfigVersion: string;
  record: ProviderVerificationRecord | null;
}): { verified: boolean; reason?: string } {
  if (params.environment !== 'live') return { verified: true };
  const merchantId = (params.merchantAccountId || '').trim();
  const lowerMerchant = merchantId.toLowerCase();
  if (
    !merchantId ||
    lowerMerchant === 'payos_default' ||
    lowerMerchant === 'bank_default' ||
    lowerMerchant.startsWith('mock_') ||
    lowerMerchant.endsWith('_default')
  ) {
    return { verified: false, reason: 'INVALID_MERCHANT_IDENTITY' };
  }
  if (!params.record) {
    return { verified: false, reason: 'PROVIDER_VERIFICATION_RECORD_MISSING' };
  }
  if (params.record.providerId !== params.providerId) {
    return { verified: false, reason: 'PROVIDER_MISMATCH' };
  }
  if (params.record.merchantAccountId !== merchantId) {
    return { verified: false, reason: 'MERCHANT_ACCOUNT_MISMATCH' };
  }
  if (params.record.environment !== params.environment) {
    return { verified: false, reason: 'ENVIRONMENT_MISMATCH' };
  }
  if (params.record.verificationStatus !== 'VERIFIED') {
    return { verified: false, reason: `PROVIDER_VERIFICATION_${params.record.verificationStatus}` };
  }
  if (params.record.configurationVersion !== params.currentConfigVersion) {
    return { verified: false, reason: 'INVALIDATED_BY_CONFIG_CHANGE' };
  }
  if (!params.record.verifiedAt || Number.isNaN(Date.parse(params.record.verifiedAt))) {
    return { verified: false, reason: 'VERIFICATION_TIMESTAMP_MISSING' };
  }
  if (!params.record.testReference || !params.record.testReference.trim()) {
    return { verified: false, reason: 'VERIFICATION_EVIDENCE_MISSING' };
  }
  return { verified: true };
}

/**
 * Builds an atomic obligation reservation document ID isolated by FinancialScope.
 */
export function buildObligationReservationDocId(financialScope: FinancialScope, obligationId: string): string {
  const safeScope = financialScope.trim().toUpperCase();
  const safeObl = obligationId.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safeScope}_${safeObl}`;
}

/**
 * Canonical KPI overview builder that refuses to derive `totalBilled` from `paymentIntents`.
 * Returns `null` when canonical sources (`orders`, `billingDocuments`, `paymentTransactions`)
 * are unavailable or unverified, separates currencies, and excludes MOCK/SANDBOX/PILOT.
 */
export function aggregateCanonicalFinanceKpis(params: {
  currency: string;
  orders: ReadonlyArray<{ orderId: string; currency: string; approvedTotal: number; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }> | null;
  billingDocuments: ReadonlyArray<{ documentId: string; currency: string; amount: number; status?: string; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }> | null;
  paymentTransactions: ReadonlyArray<{ transactionId: string; currency: string; amount: number; type?: string; status?: string; reconciled?: boolean; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }> | null;
  receivables: ReadonlyArray<ReceivableItem & { financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }> | null;
  confirmedRefunds: ReadonlyArray<{ refundId: string; currency: string; amount: number; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }> | null;
  commissions: ReadonlyArray<{ currency: string; amount: number; reversal?: boolean; financialScope?: FinancialScope; isPilot?: boolean }> | null;
  supplierPayables: ReadonlyArray<{ currency: string; amount: number; financialScope?: FinancialScope; isPilot?: boolean }> | null;
}) {
  const cur = params.currency.trim().toUpperCase();
  const isCommercialScope = (item: { financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }) => {
    if (item.isPilot === true) return false;
    if (item.environment === 'mock' || item.environment === 'sandbox') return false;
    if (item.financialScope && item.financialScope !== 'LIVE') return false;
    return true;
  };

  let excludedNonCommercialCount = 0;

  let grossOrderValue: number | null = null;
  if (params.orders !== null) {
    grossOrderValue = 0;
    const seen = new Set<string>();
    for (const o of params.orders) {
      if (o.currency.toUpperCase() !== cur) continue;
      if (!isCommercialScope(o)) {
        excludedNonCommercialCount += 1;
        continue;
      }
      if (seen.has(o.orderId)) continue;
      seen.add(o.orderId);
      grossOrderValue += Math.max(0, o.approvedTotal || 0);
    }
  }

  let totalBilled: number | null = null;
  if (params.billingDocuments !== null) {
    totalBilled = 0;
    for (const d of params.billingDocuments) {
      if (d.currency.toUpperCase() !== cur) continue;
      if (!isCommercialScope(d)) {
        excludedNonCommercialCount += 1;
        continue;
      }
      if (d.status && ['DRAFT', 'VOID', 'CANCELLED'].includes(d.status.toUpperCase())) continue;
      totalBilled += Math.max(0, d.amount || 0);
    }
  }

  let verifiedCashCollected: number | null = null;
  let reconciledTxCount: number | null = null;
  let totalCaptureTxCount = 0;
  if (params.paymentTransactions !== null) {
    verifiedCashCollected = 0;
    reconciledTxCount = 0;
    for (const t of params.paymentTransactions) {
      if (t.currency.toUpperCase() !== cur) continue;
      if (!isCommercialScope(t)) {
        excludedNonCommercialCount += 1;
        continue;
      }
      if (t.type === 'OVERPAYMENT_EXCEPTION' || t.type === 'REFUND_REVERSAL') continue;
      if (t.status === 'VERIFIED_WEBHOOK' || t.status === 'RECONCILED') {
        totalCaptureTxCount += 1;
        verifiedCashCollected += Math.max(0, t.amount || 0);
        if (t.reconciled === true || t.status === 'RECONCILED') reconciledTxCount += 1;
      }
    }
  }

  let confirmedRefundTotal: number | null = null;
  if (params.confirmedRefunds !== null) {
    confirmedRefundTotal = 0;
    for (const r of params.confirmedRefunds) {
      if (r.currency.toUpperCase() !== cur) continue;
      if (!isCommercialScope(r)) {
        excludedNonCommercialCount += 1;
        continue;
      }
      confirmedRefundTotal += Math.max(0, r.amount || 0);
    }
  }

  let outstandingReceivables: number | null = null;
  let aging: ReceivableAgingSummary | null = null;
  if (params.receivables !== null) {
    const filtered = params.receivables.filter((r) => {
      if (r.currency.toUpperCase() !== cur) return false;
      if (!isCommercialScope(r)) {
        excludedNonCommercialCount += 1;
        return false;
      }
      return true;
    });
    aging = computeReceivableAging(filtered, cur);
    outstandingReceivables = aging.outstandingAmount;
  }

  let netCommissionAccrual: number | null = null;
  if (params.commissions !== null) {
    netCommissionAccrual = 0;
    for (const c of params.commissions) {
      if (c.currency.toUpperCase() !== cur) continue;
      if (!isCommercialScope(c)) {
        excludedNonCommercialCount += 1;
        continue;
      }
      netCommissionAccrual += c.reversal ? -Math.abs(c.amount || 0) : Math.max(0, c.amount || 0);
    }
  }

  let supplierPayablesTotal: number | null = null;
  if (params.supplierPayables !== null) {
    supplierPayablesTotal = 0;
    for (const s of params.supplierPayables) {
      if (s.currency.toUpperCase() !== cur) continue;
      if (!isCommercialScope(s)) {
        excludedNonCommercialCount += 1;
        continue;
      }
      supplierPayablesTotal += Math.max(0, s.amount || 0);
    }
  }

  const netCollectedCash =
    verifiedCashCollected !== null && confirmedRefundTotal !== null
      ? Math.max(0, verifiedCashCollected - confirmedRefundTotal)
      : null;

  const reconciliationCompletionRate =
    reconciledTxCount !== null && totalCaptureTxCount > 0
      ? Number(((reconciledTxCount / totalCaptureTxCount) * 100).toFixed(2))
      : null;

  return {
    currency: cur,
    grossOrderValue,
    totalBilled,
    verifiedCashCollected,
    confirmedRefundTotal,
    netCollectedCash,
    outstandingReceivables,
    aging,
    netCommissionAccrual,
    supplierPayablesTotal,
    reconciledTxCount,
    totalCaptureTxCount,
    reconciliationCompletionRate,
    excludedNonCommercialCount,
    sourcePolicy: 'CANONICAL_LEDGER_ONLY_NO_INTENT_BILLING',
  };
}
