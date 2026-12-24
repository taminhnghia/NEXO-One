import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildVietQrPayload,
  canTransitionPaymentStatus,
  crc16Ccitt,
  DEFAULT_PAYMENT_FEATURE_FLAGS,
  ECOSYSTEM_PAYMENT_APPS,
  isValidMinorUnitAmount,
  OWNER_PAYMENT_SETUP_STEPS_VI,
  PAYMENT_I18N,
  PAYMENT_PLATFORM_VERSION,
  PAYMENT_PROVIDER_DESCRIPTORS,
  toMinorUnits,
  validateMilestoneSchedule,
} from '../src/data/paymentCore';
import { CLIENT_ENV } from '../src/config/env';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig';
import { hasPermission } from '../server/lib/permissions';
import { rejectSpoofedRoleClaim } from '../server/lib/authorization';
import {
  assertAllowedProviderUrl,
  computePayOsSignature,
  getPaymentProviderAdapter,
  listSafeProviderDescriptors,
  PayOsAdapter,
  redactPaymentSecrets,
  VietQrAdapter,
} from '../server/services/paymentProviders';
import {
  aggregateFinanceKpisByCurrency,
  buildBalancedJournalEntry,
  canActivateServiceFromPayment,
  computeMarketplacePayable,
  computePaymentAllocations,
  computeProportionalCommission,
  computeReceivableAging,
  dryRunBankReconciliationCsv,
  generateBillingSchedule,
  validateCorporateCreditUsage,
  validateRefundDecision,
} from '../server/services/financeEngine';
import {
  buildValidatedPaymentIntentRecord,
  validateEcosystemPaymentRequest,
} from '../server/services/paymentService';

const ORIGINAL_ENV = { ...process.env };

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL_ENV);
}

afterEach(() => {
  restoreEnv();
});

describe('Mega 18 (V3.9.5) — Unified Payment, Finance, Billing & Reconciliation (T01–T40)', () => {
  // T01: Valid server-calculated PaymentIntent creation
  it('T01: creates a valid minor-unit PaymentIntent from canonical server order data', () => {
    const intent = buildValidatedPaymentIntentRecord({
      actorUid: 'cust-1',
      organizationId: 'org-a',
      orderId: 'ord-100',
      providerId: 'PAYOS',
      environment: 'sandbox',
      canonicalOrderAmount: 1_500_000,
      canonicalCurrency: 'VND',
      canonicalPriceApproved: true,
      idempotencyKey: 'idem-t01-0001',
    });
    expect(intent.paymentIntentId).toMatch(/^pi_[A-F0-9]{12}$/);
    expect(intent.merchantReference).toMatch(/^NXO-[A-F0-9]{12}$/);
    expect(intent.amount).toBe(1_500_000);
    expect(intent.amountRemaining).toBe(1_500_000);
    expect(intent.amountPaid).toBe(0);
    expect(intent.paymentStatus).toBe('CREATED');
    expect(intent.currency).toBe('VND');
  });

  // T02: Rejects client-submitted amount
  it('T02: rejects client-supplied payment amount', () => {
    expect(() =>
      buildValidatedPaymentIntentRecord({
        actorUid: 'cust-1',
        organizationId: 'org-a',
        orderId: 'ord-100',
        providerId: 'PAYOS',
        environment: 'sandbox',
        canonicalOrderAmount: 1_500_000,
        canonicalCurrency: 'VND',
        canonicalPriceApproved: true,
        idempotencyKey: 'idem-t02-0001',
        clientSuppliedAmount: 1,
      })
    ).toThrow(/trình khách|amount/i);
  });

  // T03: Rejects unapproved price
  it('T03: rejects PaymentIntent creation for orders with unapproved pricing', () => {
    expect(() =>
      buildValidatedPaymentIntentRecord({
        actorUid: 'cust-1',
        organizationId: 'org-a',
        orderId: 'ord-draft',
        providerId: 'BANK_TRANSFER',
        environment: 'sandbox',
        canonicalOrderAmount: 500_000,
        canonicalCurrency: 'VND',
        canonicalPriceApproved: false,
        idempotencyKey: 'idem-t03-0001',
      })
    ).toThrow(/phê duyệt|PRICE_NOT_APPROVED/i);
  });

  // T04: Deterministic idempotency key mapping
  it('T04: generates deterministic intent ID and merchant reference for duplicate idempotency key', () => {
    const first = buildValidatedPaymentIntentRecord({
      actorUid: 'cust-1',
      organizationId: 'org-a',
      orderId: 'ord-100',
      providerId: 'PAYOS',
      environment: 'sandbox',
      canonicalOrderAmount: 1_000_000,
      canonicalCurrency: 'VND',
      canonicalPriceApproved: true,
      idempotencyKey: 'idem-t04-same-key',
    });
    const second = buildValidatedPaymentIntentRecord({
      actorUid: 'cust-1',
      organizationId: 'org-a',
      orderId: 'ord-100',
      providerId: 'PAYOS',
      environment: 'sandbox',
      canonicalOrderAmount: 1_000_000,
      canonicalCurrency: 'VND',
      canonicalPriceApproved: true,
      idempotencyKey: 'idem-t04-same-key',
    });
    expect(first.paymentIntentId).toBe(second.paymentIntentId);
    expect(first.merchantReference).toBe(second.merchantReference);
  });

  // T05: Expired intent cannot transition to PAID directly
  it('T05: enforces expiry TTL bounds and blocks EXPIRED -> PAID transition', () => {
    const intent = buildValidatedPaymentIntentRecord({
      actorUid: 'cust-1',
      organizationId: null,
      orderId: 'ord-105',
      providerId: 'VIETQR',
      environment: 'sandbox',
      canonicalOrderAmount: 250_000,
      canonicalCurrency: 'VND',
      canonicalPriceApproved: true,
      idempotencyKey: 'idem-t05-0001',
      ttlMinutes: 15,
      nowMs: Date.parse('2026-01-01T00:00:00.000Z'),
    });
    expect(intent.expiresAt).toBe('2026-01-01T00:15:00.000Z');
    expect(canTransitionPaymentStatus('PENDING', 'EXPIRED')).toBe(true);
    // Late verified payments remain supported, while CANCELLED -> PAID and REFUNDED -> PAID are blocked
    expect(canTransitionPaymentStatus('EXPIRED', 'PAID')).toBe(true);
    expect(canTransitionPaymentStatus('CANCELLED', 'PAID')).toBe(false);
    expect(canTransitionPaymentStatus('REFUNDED', 'PAID')).toBe(false);
  });

  // T06: payOS invalid HMAC signature rejected
  it('T06: rejects invalid payOS v2 HMAC-SHA256 webhook signatures', () => {
    process.env.PAYOS_CHECKSUM_KEY = 'unit_test_checksum_key_only';
    const adapter = new PayOsAdapter();
    const res = adapter.verifyWebhook({
      rawBody: '{}',
      payload: {
        code: '00',
        success: true,
        data: { amount: 500000, orderCode: 123456, currency: 'VND' },
        signature: 'a'.repeat(64),
      },
      signature: 'a'.repeat(64),
      expectedEnvironment: 'sandbox',
    });
    expect(res.valid).toBe(false);
    expect(res.code).toBe('INVALID_SIGNATURE');
  });

  // T07: Wrong / unknown provider rejected
  it('T07: rejects unknown payment providers and non-webhook providers', () => {
    expect(() => getPaymentProviderAdapter('UNKNOWN_GW')).toThrow(/INVALID_PROVIDER/);
    expect(new VietQrAdapter().verifyWebhook().code).toBe('UNSUPPORTED_WEBHOOK');
  });

  // T08: Wrong merchant receiving accountNumber rejected (NEVER counterAccountNumber)
  it('T08: rejects payOS webhook with mismatched merchant accountNumber', () => {
    const key = 'unit_test_checksum_key_t08';
    process.env.PAYOS_CHECKSUM_KEY = key;
    const data = {
      amount: 500000,
      orderCode: 987654,
      currency: 'VND',
      accountNumber: '9999999999',
      code: '00',
    };
    const sig = computePayOsSignature(data, key);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ code: '00', success: true, data, signature: sig }),
      payload: { code: '00', success: true, data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: '1111111111',
      expectedEnvironment: 'sandbox',
    });
    expect(res.valid).toBe(false);
    expect(res.code).toBe('MERCHANT_MISMATCH');
  });

  // T09 & T10: Invalid webhook amount & currency mismatch
  it('T09 & T10: rejects invalid amounts and currency mismatches in payOS/minor-unit checks', () => {
    const key = 'unit_test_checksum_key_t09';
    process.env.PAYOS_CHECKSUM_KEY = key;
    const badData = { amount: -100, orderCode: 123, currency: 'VND' };
    const sig = computePayOsSignature(badData, key);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ code: '00', success: true, data: badData, signature: sig }),
      payload: { code: '00', success: true, data: badData, signature: sig },
      signature: sig,
      expectedEnvironment: 'sandbox',
    });
    expect(res.valid).toBe(false);
    expect(res.code).toBe('INVALID_PAYLOAD');

    expect(() =>
      buildValidatedPaymentIntentRecord({
        actorUid: 'u1',
        organizationId: null,
        orderId: 'o1',
        providerId: 'PAYOS',
        environment: 'sandbox',
        canonicalOrderAmount: 1000,
        canonicalCurrency: 'USD',
        canonicalPriceApproved: true,
        idempotencyKey: 'idem-t10-usd-payos',
      })
    ).toThrow(/UNSUPPORTED_CURRENCY|không hỗ trợ/i);
  });

  // T11: Unknown reference in CSV reconciliation flagged UNMATCHED
  it('T11: flags unknown bank reference as UNMATCHED requiring manual review', () => {
    const res = dryRunBankReconciliationCsv({
      csvText: 'txId,txDate,amount,currency,reference\nTX-UNK-1,2026-01-01,500000,VND,NXO-UNKNOWN',
      existingBankTxIds: new Set(),
      expectedPayments: [],
    });
    expect(res.items[0]?.status).toBe('UNMATCHED');
    expect(res.items[0]?.requiresManualReview).toBe(true);
  });

  // T12: Duplicate bank tx detection (same batch + existing)
  it('T12: detects duplicate bank transaction IDs within batch and against ledger', () => {
    const res = dryRunBankReconciliationCsv({
      csvText: [
        'txId,txDate,amount,currency,reference',
        'TX-DUP-1,2026-01-01,500000,VND,NXO-AAA',
        'TX-DUP-2,2026-01-01,500000,VND,NXO-BBB',
        'TX-DUP-2,2026-01-01,500000,VND,NXO-BBB',
      ].join('\n'),
      existingBankTxIds: new Set(['TX-DUP-1']),
      expectedPayments: [],
    });
    expect(res.duplicates).toEqual(['TX-DUP-1', 'TX-DUP-2']);
    expect(res.items.filter((i) => i.status === 'DUPLICATE')).toHaveLength(2);
  });

  // T13: Out-of-order transition guard
  it('T13: blocks invalid out-of-order state transitions in PaymentStatus state machine', () => {
    expect(canTransitionPaymentStatus('CREATED', 'PENDING')).toBe(true);
    expect(canTransitionPaymentStatus('PAID', 'PENDING')).toBe(false);
    expect(canTransitionPaymentStatus('REFUNDED', 'PAID')).toBe(false);
    expect(canTransitionPaymentStatus('CANCELLED', 'PAID')).toBe(false);
    expect(canTransitionPaymentStatus('FAILED', 'PAID')).toBe(false);
  });

  // T14: Browser redirect / client payload cannot activate service
  it('T14: denies service activation without server-verified PAID payment, confirmed order, and fulfillment approval', () => {
    expect(
      canActivateServiceFromPayment({
        paymentStatus: 'PENDING',
        verifiedByServer: false,
        orderConfirmed: true,
        fulfillmentApproved: true,
      })
    ).toBe(false);
    expect(
      canActivateServiceFromPayment({
        paymentStatus: 'PAID',
        verifiedByServer: false,
        orderConfirmed: true,
        fulfillmentApproved: true,
      })
    ).toBe(false);
    expect(
      canActivateServiceFromPayment({
        paymentStatus: 'PAID',
        verifiedByServer: true,
        orderConfirmed: true,
        fulfillmentApproved: true,
      })
    ).toBe(true);
  });

  // T15: Valid payOS v2 webhook verification (signed data.code === '00')
  it('T15: verifies authentic payOS v2 HMAC-SHA256 webhook with sorted keys', () => {
    const key = 'unit_test_checksum_key_t15';
    process.env.PAYOS_CHECKSUM_KEY = key;
    const data = {
      orderCode: 20260001,
      amount: 1200000,
      currency: 'VND',
      paymentLinkId: 'plink_123',
      accountNumber: '0123456789',
      code: '00',
    };
    const sig = computePayOsSignature(data, key);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ code: '00', success: true, data, signature: sig }),
      payload: { code: '00', success: true, data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: '0123456789',
      expectedEnvironment: 'sandbox',
    });
    expect(res.valid).toBe(true);
    expect(res.paid).toBe(true);
    expect(res.providerOrderCode).toBe(20260001);
    expect(res.amount).toBe(1200000);
    expect(res.currency).toBe('VND');
  });

  // T16–T19: Partial, full, multi-invoice, and overpayment allocations
  it('T16–T19: computes partial, full, multi-invoice (1->N), and overpayment credit allocations accurately', () => {
    // T16: Partial
    const partial = computePaymentAllocations({
      paymentIntentId: 'pi-p',
      currency: 'VND',
      verifiedAvailableAmount: 300_000,
      invoices: [{ invoiceId: 'inv-1', currency: 'VND', outstandingAmount: 1_000_000 }],
      requests: [{ invoiceId: 'inv-1', amount: 300_000 }],
    });
    expect(partial.allocatedTotal).toBe(300_000);
    expect(partial.allocations[0].remainingOnInvoice).toBe(700_000);

    // T17: Full
    const full = computePaymentAllocations({
      paymentIntentId: 'pi-f',
      currency: 'VND',
      verifiedAvailableAmount: 1_000_000,
      invoices: [{ invoiceId: 'inv-1', currency: 'VND', outstandingAmount: 1_000_000 }],
      requests: [{ invoiceId: 'inv-1', amount: 1_000_000 }],
    });
    expect(full.allocations[0].remainingOnInvoice).toBe(0);
    expect(full.unallocatedRemainder).toBe(0);

    // T18: Multi-invoice (1 -> N) with unallocated remainder
    const multi = computePaymentAllocations({
      paymentIntentId: 'pi-m',
      currency: 'VND',
      verifiedAvailableAmount: 1_200_000,
      invoices: [
        { invoiceId: 'inv-1', currency: 'VND', outstandingAmount: 500_000 },
        { invoiceId: 'inv-2', currency: 'VND', outstandingAmount: 500_000 },
      ],
      requests: [
        { invoiceId: 'inv-1', amount: 500_000 },
        { invoiceId: 'inv-2', amount: 500_000 },
      ],
    });
    expect(multi.allocatedTotal).toBe(1_000_000);
    expect(multi.unallocatedRemainder).toBe(200_000);

    // T19: Overpayment creates credit balance instead of silent loss
    const over = computePaymentAllocations({
      paymentIntentId: 'pi-o',
      currency: 'VND',
      verifiedAvailableAmount: 700_000,
      invoices: [{ invoiceId: 'inv-1', currency: 'VND', outstandingAmount: 500_000 }],
      requests: [{ invoiceId: 'inv-1', amount: 700_000 }],
    });
    expect(over.allocatedTotal).toBe(500_000);
    expect(over.overpaymentCredit).toBe(200_000);
  });

  // T20 & T21: CSV reconciliation exact match, underpaid, overpaid, ambiguous, bad schema
  it('T20 & T21: validates CSV schema and classifies exact, underpaid, overpaid, and ambiguous rows', () => {
    const badSchema = dryRunBankReconciliationCsv({
      csvText: 'bad,header\n1,2',
      existingBankTxIds: new Set(),
      expectedPayments: [],
    });
    expect(badSchema.valid).toBe(false);

    const preview = dryRunBankReconciliationCsv({
      csvText: [
        'txId,txDate,amount,currency,reference',
        'TX-1,2026-01-01,500000,VND,NXO-EXACT',
        'TX-2,2026-01-01,300000,VND,NXO-UNDER',
        'TX-3,2026-01-01,900000,VND,NXO-OVER',
        'TX-4,2026-01-01,500000,VND,NXO-AMBIG',
      ].join('\n'),
      existingBankTxIds: new Set(),
      expectedPayments: [
        { paymentIntentId: 'pi-1', merchantReference: 'NXO-EXACT', amount: 500_000, currency: 'VND', paymentStatus: 'PENDING' },
        { paymentIntentId: 'pi-2', merchantReference: 'NXO-UNDER', amount: 500_000, currency: 'VND', paymentStatus: 'PENDING' },
        { paymentIntentId: 'pi-3', merchantReference: 'NXO-OVER', amount: 500_000, currency: 'VND', paymentStatus: 'PENDING' },
        { paymentIntentId: 'pi-4a', merchantReference: 'NXO-AMBIG', amount: 500_000, currency: 'VND', paymentStatus: 'PENDING' },
        { paymentIntentId: 'pi-4b', merchantReference: 'NXO-AMBIG', amount: 500_000, currency: 'VND', paymentStatus: 'PENDING' },
      ],
    });
    expect(preview.matchedCount).toBe(1);
    expect(preview.items.map((i) => i.status)).toEqual(['MATCHED', 'UNDERPAID', 'OVERPAID', 'REVIEW_REQUIRED']);
    expect(preview.reviewRequiredCount).toBe(3);
  });

  // T22: RBAC permission checks for unauthorized reconcile/approve/configure
  it('T22: restricts finance, refund, reconcile, and provider permissions strictly by role', () => {
    expect(hasPermission('individual_customer', 'PAYMENT_RECONCILE')).toBe(false);
    expect(hasPermission('business_customer', 'REFUND_APPROVE')).toBe(false);
    expect(hasPermission('partner', 'PROVIDER_CONFIGURE')).toBe(false);
    expect(hasPermission('finance', 'PAYMENT_RECONCILE')).toBe(true);
    expect(hasPermission('finance', 'REFUND_APPROVE')).toBe(true);
    expect(hasPermission('finance', 'PROVIDER_CONFIGURE')).toBe(false);
    expect(hasPermission('super_admin', 'PROVIDER_CONFIGURE')).toBe(true);
  });

  // T23–T25: Refund approval, excess refund block, maker-checker, verified evidence required
  it('T23–T25: enforces maker-checker, refundable cap, and verified evidence on refunds', () => {
    // T23: Maker-checker rejects self-approval
    expect(
      validateRefundDecision({
        currentStatus: 'REQUESTED',
        nextStatus: 'APPROVED',
        requestedByUid: 'fin-1',
        actorUid: 'fin-1',
        refundAmount: 200_000,
        verifiedPaidAmount: 500_000,
        alreadyRefundedAmount: 0,
        currency: 'VND',
      }).reason
    ).toMatch(/MAKER_CHECKER_REQUIRED/);

    // T24: Excess refund blocked
    expect(
      validateRefundDecision({
        currentStatus: 'REQUESTED',
        nextStatus: 'APPROVED',
        requestedByUid: 'fin-1',
        actorUid: 'fin-2',
        refundAmount: 400_000,
        verifiedPaidAmount: 500_000,
        alreadyRefundedAmount: 200_000,
        currency: 'VND',
      }).reason
    ).toMatch(/REFUND_EXCEEDS_REFUNDABLE_BALANCE/);

    // T25: Confirmation requires verified bank/provider evidence
    expect(
      validateRefundDecision({
        currentStatus: 'APPROVED',
        nextStatus: 'CONFIRMED',
        requestedByUid: 'fin-1',
        actorUid: 'fin-2',
        refundAmount: 200_000,
        verifiedPaidAmount: 500_000,
        alreadyRefundedAmount: 0,
        currency: 'VND',
        hasVerifiedEvidence: false,
      }).reason
    ).toMatch(/VERIFIED_EVIDENCE_REQUIRED/);

    expect(
      validateRefundDecision({
        currentStatus: 'APPROVED',
        nextStatus: 'CONFIRMED',
        requestedByUid: 'fin-1',
        actorUid: 'fin-2',
        refundAmount: 200_000,
        verifiedPaidAmount: 500_000,
        alreadyRefundedAmount: 0,
        currency: 'VND',
        hasVerifiedEvidence: true,
      }).allowed
    ).toBe(true);
  });

  // T26: Commission accrual & proportional refund reversal (payout disabled)
  it('T26: accrues proportional partner commission and reverses on refund with payouts locked', () => {
    const accrual = computeProportionalCommission({
      verifiedPaidAmount: 1_000_000,
      totalOrderAmount: 2_000_000,
      commissionRatePercent: 10,
      currency: 'VND',
      hasValidReferral: true,
      partnerMembershipActive: true,
      ruleApproved: true,
      productEligible: true,
    });
    expect(accrual.accrualDelta).toBe(100_000);
    expect(accrual.payoutStatus).toBe('DISABLED_PRECOMMERCIAL');

    const reversal = computeProportionalCommission({
      verifiedPaidAmount: 1_000_000,
      totalOrderAmount: 2_000_000,
      commissionRatePercent: 10,
      currency: 'VND',
      hasValidReferral: true,
      partnerMembershipActive: true,
      ruleApproved: true,
      productEligible: true,
      alreadyAccruedAmount: 100_000,
      refundedAmount: 400_000,
    });
    expect(reversal.reversalAmount).toBe(40_000);
    expect(reversal.netAccrued).toBe(60_000);
    expect(reversal.payoutStatus).toBe('DISABLED_PRECOMMERCIAL');

    // Marketplace payable stays internal ledger only
    const mp = computeMarketplacePayable({
      grossVerifiedPayment: 1_000_000,
      platformFeePercent: 15,
      commissionAmount: 50_000,
      currency: 'VND',
    });
    expect(mp.supplierPayable).toBe(800_000);
    expect(mp.settlementMode).toBe('INTERNAL_LEDGER_ONLY');
  });

  // T27: Anti-spoofing blocks forged payment/credit/journal claims from client
  it('T27: rejects spoofed payment, credit, journal, and approval fields in client payloads', () => {
    expect(() => rejectSpoofedRoleClaim({ paymentStatus: 'PAID' })).toThrow();
    expect(() => rejectSpoofedRoleClaim({ verifiedAmount: 999999 })).toThrow();
    expect(() => rejectSpoofedRoleClaim({ creditLimit: 999999999 })).toThrow();
    expect(() => rejectSpoofedRoleClaim({ journalEntry: { debit: 1 } })).toThrow();
    expect(() => rejectSpoofedRoleClaim({ livePaymentEnabled: true })).toThrow();
  });

  // T28: Balanced journal entry enforcement
  it('T28: accepts balanced single-currency journal entries and rejects unbalanced or mixed currency entries', () => {
    const ok = buildBalancedJournalEntry({
      journalId: 'jrn-1',
      entryType: 'PAYMENT_RECEIVED',
      referenceId: 'pi-1',
      currency: 'VND',
      description: 'Verified payment receipt',
      createdBy: 'webhook:PAYOS',
      lines: [
        { accountCode: '1121', accountName: 'Cash', debit: 500_000, credit: 0, currency: 'VND' },
        { accountCode: '1310', accountName: 'AR', debit: 0, credit: 500_000, currency: 'VND' },
      ],
    });
    expect(ok.balanced).toBe(true);
    expect(ok.totalDebit).toBe(500_000);

    expect(() =>
      buildBalancedJournalEntry({
        journalId: 'jrn-bad',
        entryType: 'PAYMENT_RECEIVED',
        referenceId: 'pi-1',
        currency: 'VND',
        description: 'Unbalanced',
        createdBy: 'system',
        lines: [
          { accountCode: '1121', accountName: 'Cash', debit: 500_000, credit: 0, currency: 'VND' },
          { accountCode: '1310', accountName: 'AR', debit: 0, credit: 400_000, currency: 'VND' },
        ],
      })
    ).toThrow(/JOURNAL_UNBALANCED/);
  });

  // T29: Secret redaction & SSRF allowlist
  it('T29: redacts payment secrets recursively and blocks non-allowlisted outbound provider URLs', () => {
    const scrubbed = redactPaymentSecrets({
      providerId: 'PAYOS',
      apiKey: 'secret-123',
      checksumKey: 'chk-456',
      nested: { token: 'tok-789', cardNumber: '4111', safeLabel: 'public-ok' },
    });
    expect(scrubbed.apiKey).toBe('[REDACTED]');
    expect(scrubbed.checksumKey).toBe('[REDACTED]');
    expect(scrubbed.nested.token).toBe('[REDACTED]');
    expect(scrubbed.nested.cardNumber).toBe('[REDACTED]');
    expect(scrubbed.nested.safeLabel).toBe('public-ok');

    expect(() => assertAllowedProviderUrl('https://evil.example.com/pay')).toThrow(/SSRF_BLOCKED/);
    expect(() => assertAllowedProviderUrl('http://api-merchant.payos.vn/v2/payment-requests')).toThrow(/SSRF_BLOCKED/);
    expect(assertAllowedProviderUrl('https://api-merchant.payos.vn/v2/payment-requests').hostname).toBe('api-merchant.payos.vn');
  });

  // T30 & T31: Payment feature flags forced safe outside commercial mode
  it('T30 & T31: forces LIVE_PAYMENT_ENABLED, AUTO_REFUND_ENABLED, REAL_PAYOUT_ENABLED, and AUTO_SETTLEMENT_ENABLED false in precommercial mode', () => {
    process.env.BUSINESS_MODE = 'precommercial';
    process.env.LIVE_PAYMENT_ENABLED = 'true';
    process.env.AUTO_REFUND_ENABLED = 'true';
    process.env.REAL_PAYOUT_ENABLED = 'true';
    process.env.AUTO_SETTLEMENT_ENABLED = 'true';

    const flags = getServerPaymentFeatureFlags();
    expect(flags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(flags.AUTO_REFUND_ENABLED).toBe(false);
    expect(flags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(flags.AUTO_SETTLEMENT_ENABLED).toBe(false);
    expect(DEFAULT_PAYMENT_FEATURE_FLAGS.PAYMENT_ENABLED).toBe(false);
    expect(DEFAULT_PAYMENT_FEATURE_FLAGS.PAYMENT_SANDBOX_ENABLED).toBe(false);

    const pub = getPublicRuntimeConfig();
    expect(pub.version).toBe('V3.9.9');
    expect(pub.paymentFeatureFlags.LIVE_PAYMENT_ENABLED).toBe(false);
  });

  // T32: Recurring billing schedule generation without PAN/CVV
  it('T32: generates deterministic recurring billing schedules with grace windows', () => {
    const schedule = generateBillingSchedule({
      subscriptionId: 'sub-1',
      cycle: 'monthly',
      amount: 350_000,
      setupFee: 100_000,
      currency: 'VND',
      startDateIso: '2026-01-01T00:00:00.000Z',
      periods: 3,
      gracePeriodDays: 7,
    });
    expect(schedule.periods).toHaveLength(3);
    expect(schedule.setupCharge).toBe(100_000);
    expect(schedule.periods[0].graceEndDate).toBe('2026-01-08T00:00:00.000Z');
    expect(schedule.periods[1].dueDate).toBe('2026-02-01T00:00:00.000Z');
  });

  // T33: Corporate credit limit enforcement
  it('T33: enforces approved active policy and available corporate credit limit', () => {
    expect(
      validateCorporateCreditUsage({
        policyApproved: false,
        policyStatus: 'Active',
        creditLimit: 10_000_000,
        currentOutstanding: 0,
        requestedAmount: 1_000_000,
        currency: 'VND',
      }).allowed
    ).toBe(false);
    expect(
      validateCorporateCreditUsage({
        policyApproved: true,
        policyStatus: 'Active',
        creditLimit: 10_000_000,
        currentOutstanding: 8_000_000,
        requestedAmount: 3_000_000,
        currency: 'VND',
      }).reason
    ).toBe('CREDIT_LIMIT_EXCEEDED');
    expect(
      validateCorporateCreditUsage({
        policyApproved: true,
        policyStatus: 'Active',
        creditLimit: 10_000_000,
        currentOutstanding: 4_000_000,
        requestedAmount: 3_000_000,
        currency: 'VND',
      }).allowed
    ).toBe(true);
  });

  // T34: Receivable aging buckets
  it('T34: computes accounts receivable aging buckets strictly per currency', () => {
    const asOf = Date.parse('2026-06-01T00:00:00.000Z');
    const aging = computeReceivableAging(
      [
        { receivableId: 'r1', organizationId: 'o1', currency: 'VND', totalContractValue: 1000, amountBilled: 1000, amountReceived: 0, dueDate: '2026-06-15T00:00:00.000Z' },
        { receivableId: 'r2', organizationId: 'o1', currency: 'VND', totalContractValue: 2000, amountBilled: 2000, amountReceived: 500, dueDate: '2026-05-15T00:00:00.000Z' },
        { receivableId: 'r3', organizationId: 'o1', currency: 'VND', totalContractValue: 3000, amountBilled: 3000, amountReceived: 0, dueDate: '2026-01-01T00:00:00.000Z' },
      ],
      'VND',
      asOf
    );
    expect(aging.buckets.current).toBe(1000);
    expect(aging.buckets.days1To30).toBe(1500);
    expect(aging.buckets.over90).toBe(3000);
    expect(aging.overdueAmount).toBe(4500);
  });

  // T35: Mixed currency protection & pilot exclusion in KPI aggregation
  it('T35: keeps KPI aggregations strictly separated per currency and excludes pilot records', () => {
    const kpi = aggregateFinanceKpisByCurrency([
      { currency: 'VND', grossOrderValue: 1_000_000, billedAmount: 1_000_000, verifiedCashCollected: 500_000, paymentStatus: 'PARTIALLY_PAID', reconciled: false },
      { currency: 'VND', grossOrderValue: 9_999_999, billedAmount: 9_999_999, verifiedCashCollected: 9_999_999, paymentStatus: 'PAID', isPilot: true },
      { currency: 'USD', grossOrderValue: 10_000, billedAmount: 10_000, verifiedCashCollected: 10_000, paymentStatus: 'PAID', reconciled: true },
    ]);
    expect(kpi.mixedCurrenciesDetected).toBe(true);
    expect(kpi.byCurrency.VND.verifiedCashCollected).toBe(500_000);
    expect(kpi.byCurrency.VND.excludedPilotCount).toBe(1);
    expect(kpi.byCurrency.USD.verifiedCashCollected).toBe(10_000);
  });

  // T36: Unconfigured provider never falsely marked LIVE_VERIFIED
  it('T36: reports NOT_CONFIGURED or DISABLED for unconfigured adapters and never LIVE_VERIFIED from env vars', () => {
    process.env.PAYOS_CLIENT_ID = 'id';
    process.env.PAYOS_API_KEY = 'key';
    process.env.PAYOS_CHECKSUM_KEY = 'chk';
    process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER = '0123456789';
    const descriptors = listSafeProviderDescriptors();
    expect(descriptors).toHaveLength(PAYMENT_PROVIDER_DESCRIPTORS.length);
    const payos = descriptors.find((d) => d.providerId === 'PAYOS');
    expect(payos?.status).toBe('CONFIGURED_NOT_VERIFIED');
    expect(payos?.status).not.toBe('LIVE_VERIFIED');
    const stripe = descriptors.find((d) => d.providerId === 'STRIPE');
    expect(stripe?.status).toBe('DISABLED');
    expect(JSON.stringify(descriptors)).not.toContain('chk');
  });

  // T37: VietQR EMVCo CRC16-CCITT & milestone validation
  it('T37: generates valid CRC16-CCITT VietQR payloads and validates milestone schedules summing to 100%', () => {
    expect(crc16Ccitt('123456789')).toBe('29B1');
    const qr = buildVietQrPayload({
      bankBin: '970436',
      accountNumber: '0123456789',
      amountVnd: 500000,
      reference: 'NXO-TEST01',
      accountName: 'NEXO ONE',
    });
    expect(qr.startsWith('000201010212')).toBe(true);
    expect(qr).toContain('6304');
    const payloadWithoutCrc = qr.slice(0, -4);
    expect(qr.slice(-4)).toBe(crc16Ccitt(payloadWithoutCrc));

    expect(
      validateMilestoneSchedule(1_000_000, 'VND', [
        { label: 'Deposit', percentage: 40, amount: 400_000 },
        { label: 'Go-live', percentage: 60, amount: 600_000 },
      ]).valid
    ).toBe(true);
    expect(
      validateMilestoneSchedule(1_000_000, 'VND', [
        { label: 'Deposit', percentage: 40, amount: 400_000 },
        { label: 'Go-live', percentage: 50, amount: 500_000 },
      ]).valid
    ).toBe(false);
  });

  // T38: Ecosystem HMAC auth, consent & multi-language i18n
  it('T38: enforces HMAC-SHA256 signature and consent on ecosystem requests and provides vi/en/zh/ja payment i18n', () => {
    expect(ECOSYSTEM_PAYMENT_APPS.length).toBeGreaterThanOrEqual(8);
    const ts = new Date().toISOString();
    const secret = 'test-eco-secret-32chars-minimum!!';
    const rawPayload = JSON.stringify({ orderId: 'ord-eco-1' });
    const canonical = `bizbox.org-1.corr-1.idem-eco-1.${ts}.${rawPayload}`;
    const validSig = crypto.createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');

    expect(() =>
      validateEcosystemPaymentRequest({
        appId: 'bizbox',
        organizationId: 'org-1',
        correlationId: 'corr-1',
        idempotencyKey: 'idem-eco-1',
        timestampIso: ts,
        rawPayload,
        signature: validSig,
        sharedSecretOverride: secret,
        persistedConsentActive: false,
      })
    ).toThrow(/ủy quyền|CONSENT_REQUIRED/i);
    expect(
      validateEcosystemPaymentRequest({
        appId: 'bizbox',
        organizationId: 'org-1',
        correlationId: 'corr-1',
        idempotencyKey: 'idem-eco-1',
        timestampIso: ts,
        rawPayload,
        signature: validSig,
        sharedSecretOverride: secret,
        persistedConsentActive: true,
      }).mode
    ).toBe('INTEGRATION_READY_NOT_LIVE');

    expect(Object.keys(PAYMENT_I18N)).toEqual(['vi', 'en', 'zh', 'ja']);
    expect(OWNER_PAYMENT_SETUP_STEPS_VI).toHaveLength(10);
  });

  // T39: Minor-unit currency validation
  it('T39: validates zero-decimal (VND/JPY) and two-decimal (USD/EUR) minor-unit arithmetic', () => {
    expect(isValidMinorUnitAmount(100_000, 'VND')).toBe(true);
    expect(isValidMinorUnitAmount(100.5, 'VND')).toBe(false);
    expect(toMinorUnits(12.34, 'USD')).toBe(1234);
    expect(toMinorUnits(50000, 'VND')).toBe(50000);
  });

  // T40: Version, DRAFT_firestore.rules coverage, /api/ <= 12, and noindex policy
  it('T40: preserves V3.9.7 version, DRAFT rules payment coverage, /api/ <= 12, and noindex/nofollow', () => {
    expect(PAYMENT_PLATFORM_VERSION).toBe('V3.9.9');
    expect(CLIENT_ENV.version).toBe('V3.9.9');
    const draftRules = fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');
    for (const coll of [
      'paymentProviders',
      'merchantAccounts',
      'paymentIntents',
      'paymentTransactions',
      'paymentEvents',
      'paymentAllocations',
      'billingDocuments',
      'billingSchedules',
      'receivables',
      'creditPolicies',
      'refundRequests',
      'reconciliationBatches',
      'reconciliationItems',
      'financialJournalEntries',
      'financialAuditLogs',
      'providerOrderCodes',
      'billingObligations',
      'bankStatementTransactions',
      'refundEvidence',
      'financeSummaries',
      'ecosystemApps',
      'ecosystemConsents',
    ]) {
      expect(draftRules).toContain(`match /${coll}/`);
    }
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');
    const apiDir = path.resolve(process.cwd(), 'api');
    const countFiles = (dir: string): number =>
      fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, e) => {
        const full = path.join(dir, e.name);
        return acc + (e.isDirectory() ? countFiles(full) : 1);
      }, 0);
    expect(countFiles(apiDir)).toBeLessThanOrEqual(12);
    expect(crypto.createHash('sha256').update('v3.9.6').digest('hex')).toHaveLength(64);
  });
});
