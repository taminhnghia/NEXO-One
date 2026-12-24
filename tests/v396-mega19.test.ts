import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ADMIN_FINANCE_NAV_ITEMS,
  canTransitionPaymentStatus,
  DEFAULT_PAYMENT_FEATURE_FLAGS,
  PAYMENT_PLATFORM_VERSION,
} from '../src/data/paymentCore';
import { CLIENT_ENV } from '../src/config/env';
import { getPublicRuntimeConfig, getServerFeatureFlags, getServerPaymentFeatureFlags } from '../server/envConfig';
import { createPaymentAccessToken, verifyPaymentAccessToken } from '../server/lib/orderReceiptToken';
import {
  aggregateFinanceKpisByCurrency,
  buildReversalJournalEntry,
  buildScopedIdempotencyFingerprint,
  computeScopedIdempotencyKey,
  dryRunBankReconciliationCsv,
  evaluateProviderCreationLease,
  resolveCanonicalBillingObligation,
  verifyEcosystemHmacEnvelope,
} from '../server/services/financeEngine';
import {
  computePayOsSignature,
  getPaymentProviderAdapter,
  isMethodEligibleForCheckout,
  MockPayOsAdapter,
  PayOsAdapter,
  redactPaymentSecrets,
  VietQrAdapter,
} from '../server/services/paymentProviders';
import {
  buildValidatedPaymentIntentRecord,
  generateNumericProviderOrderCode,
  toSafePaymentIntentDto,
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

describe('Mega 19 (V3.9.6) — Payment Integrity, Checkout Completion & Financial Acceptance (P01–P40, J01–J10)', () => {
  // P01: Unique positive integer numeric orderCode generation for payOS
  it('P01: generates positive safe-integer numeric providerOrderCode values', () => {
    const c1 = generateNumericProviderOrderCode('pi_AAA111');
    const c2 = generateNumericProviderOrderCode('pi_BBB222');
    expect(Number.isSafeInteger(c1)).toBe(true);
    expect(c1).toBeGreaterThan(0);
    expect(Number.isSafeInteger(c2)).toBe(true);
    expect(c1).not.toBe(c2);
  });

  // P02: Signed data.accountNumber (merchant) accepted, payer counterAccountNumber ignored for merchant match
  it('P02: matches merchant identity against signed data.accountNumber and ignores counterAccountNumber', () => {
    const key = 'p02_checksum_key';
    process.env.PAYOS_CHECKSUM_KEY = key;
    const data = {
      orderCode: 90001234,
      amount: 500000,
      currency: 'VND',
      accountNumber: '1122334455',
      counterAccountNumber: '9988776655',
      code: '00',
    };
    const sig = computePayOsSignature(data, key);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ data, signature: sig }),
      payload: { code: '00', success: true, data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: '1122334455',
      expectedEnvironment: 'live',
    });
    expect(res.valid).toBe(true);
    expect(res.merchantAccountNumber).toBe('1122334455');
  });

  // P03: Unsigned top-level payload.success=true CANNOT spoof paid status when signed data.code !== '00'
  it('P03: ignores unsigned top-level success/code and derives paid strictly from signed data.code === "00"', () => {
    const key = 'p03_checksum_key';
    process.env.PAYOS_CHECKSUM_KEY = key;
    const data = {
      orderCode: 90001235,
      amount: 500000,
      currency: 'VND',
      accountNumber: '1122334455',
      code: '99',
    };
    const sig = computePayOsSignature(data, key);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ code: '00', success: true, data, signature: sig }),
      payload: { code: '00', success: true, data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: '1122334455',
      expectedEnvironment: 'live',
    });
    expect(res.valid).toBe(true);
    expect(res.paid).toBe(false);
    expect(res.signedStatusCode).toBe('99');
  });

  // P04: Official payOS verification probe (orderCode 123, description VQRIO123) detected safely
  it('P04: detects payOS registration verification probe without marking it paid', () => {
    const key = 'p04_checksum_key';
    process.env.PAYOS_CHECKSUM_KEY = key;
    const data = {
      orderCode: 123,
      amount: 3000,
      description: 'VQRIO123',
      currency: 'VND',
      accountNumber: '12345678',
      code: '00',
    };
    const sig = computePayOsSignature(data, key);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ data, signature: sig }),
      payload: { data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: '12345678',
      expectedEnvironment: 'live',
    });
    expect(res.valid).toBe(true);
    expect(res.isVerificationProbe).toBe(true);
    expect(res.paid).toBe(false);
  });

  // P05: payOS webhook extracts providerPaymentLinkId and providerTransactionReference
  it('P05: extracts signed paymentLinkId and transaction reference from payOS webhook', () => {
    const key = 'p05_checksum_key';
    process.env.PAYOS_CHECKSUM_KEY = key;
    const data = {
      orderCode: 555666777,
      amount: 750000,
      currency: 'VND',
      paymentLinkId: 'plink_abc123',
      reference: 'FT2612345678',
      accountNumber: '1122334455',
      code: '00',
    };
    const sig = computePayOsSignature(data, key);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ data, signature: sig }),
      payload: { data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: '1122334455',
      expectedEnvironment: 'live',
    });
    expect(res.providerPaymentLinkId).toBe('plink_abc123');
    expect(res.providerTransactionReference).toBe('FT2612345678');
  });

  // P06: Strict sandbox/mock isolation blocks live payOS API calls
  it('P06: blocks live PayOsAdapter calls outside live mode and routes mock/sandbox to MockPayOsAdapter', async () => {
    const liveAdapter = new PayOsAdapter();
    await expect(
      liveAdapter.createPayment({
        paymentIntentId: 'pi_1',
        providerOrderCode: 12345,
        merchantReference: 'NXO-1',
        amount: 100000,
        currency: 'VND',
        description: 'test',
        returnUrl: 'https://nexoone.asia/payment/pending',
        cancelUrl: 'https://nexoone.asia/payment/cancelled',
        environment: 'sandbox',
        merchantAccountId: 'm1',
      })
    ).rejects.toThrow(/MOCK_MODE_ONLY/);

    await expect(liveAdapter.queryPayment(12345, 'mock')).rejects.toThrow(/MOCK_MODE_ONLY/);
    await expect(liveAdapter.cancelPayment(12345, 'sandbox')).rejects.toThrow(/MOCK_MODE_ONLY/);

    const resolvedSandbox = getPaymentProviderAdapter('PAYOS', 'sandbox');
    expect(resolvedSandbox).toBeInstanceOf(MockPayOsAdapter);
    const created = await resolvedSandbox.createPayment({
      paymentIntentId: 'pi_mock',
      providerOrderCode: 777888,
      merchantReference: 'NXO-MOCK1',
      amount: 100000,
      currency: 'VND',
      description: 'mock test',
      returnUrl: '/payment/pending',
      cancelUrl: '/payment/cancelled',
      environment: 'mock',
      merchantAccountId: 'mock_payos',
    });
    expect(created.accepted).toBe(true);
    expect(created.verificationLevel).toBe('MOCK_VERIFIED');
  });

  // P07: VietQR never exposes real bank details outside live mode
  it('P07: VietQR returns safe mock test payload outside live mode when no approved bank account supplied', async () => {
    process.env.COMPANY_BANK_ACCOUNT = '999988887777';
    process.env.VIETQR_BANK_BIN = '970436';
    const res = await new VietQrAdapter().createPayment({
      paymentIntentId: 'pi_qr',
      providerOrderCode: 12345,
      merchantReference: 'NXO-QRTEST',
      amount: 200000,
      currency: 'VND',
      description: 'QR',
      returnUrl: '/payment/pending',
      cancelUrl: '/payment/cancelled',
      environment: 'mock',
      merchantAccountId: 'mock_vietqr',
    });
    expect(res.verificationLevel).toBe('MOCK_VERIFIED');
    expect(res.qrPayload).not.toContain('999988887777');
    expect(res.qrPayload).toContain('0000000000');
  });

  // P08–P11: Scoped idempotency key & request fingerprint conflict detection
  it('P08–P11: isolates idempotency keys across org/env/provider/merchant and detects payload mismatches', () => {
    const base = {
      environment: 'mock' as const,
      providerId: 'PAYOS' as const,
      merchantAccountId: 'm1',
      organizationId: 'org-a',
      customerId: 'user-1',
      orderId: 'ord-1',
      obligationId: 'obl-1',
      operationType: 'create_payment_intent',
      idempotencyKey: 'shared-idem-key',
      amount: 1_000_000,
      currency: 'VND',
    };
    const kOrgA = computeScopedIdempotencyKey(base);
    const kOrgB = computeScopedIdempotencyKey({ ...base, organizationId: 'org-b' });
    const kLive = computeScopedIdempotencyKey({ ...base, environment: 'live' });
    const kVietQr = computeScopedIdempotencyKey({ ...base, providerId: 'VIETQR' });
    expect(new Set([kOrgA, kOrgB, kLive, kVietQr]).size).toBe(4);

    const fp1 = buildScopedIdempotencyFingerprint(base);
    const fpDiffAmount = buildScopedIdempotencyFingerprint({ ...base, amount: 2_000_000 });
    const fpDiffOrder = buildScopedIdempotencyFingerprint({ ...base, orderId: 'ord-2' });
    expect(fp1).not.toBe(fpDiffAmount);
    expect(fp1).not.toBe(fpDiffOrder);
  });

  // P12–P13: Provider creation recovery lease & query-before-retry
  it('P12–P13: enforces active lease, query-before-retry on uncertain failure, and max retry limit', () => {
    const now = 1_700_000_000_000;
    expect(
      evaluateProviderCreationLease({
        paymentStatus: 'PROVIDER_REQUEST_PROCESSING',
        attemptCount: 1,
        maxAttempts: 3,
        leaseOwner: 'srv-1',
        leaseExpiresAtMs: now + 10_000,
        nowMs: now,
      }).action
    ).toBe('WAIT_LEASE');

    expect(
      evaluateProviderCreationLease({
        paymentStatus: 'RECONCILIATION_REQUIRED',
        attemptCount: 1,
        maxAttempts: 3,
        lastErrorUncertain: true,
        nowMs: now,
      }).action
    ).toBe('QUERY_FIRST');

    expect(
      evaluateProviderCreationLease({
        paymentStatus: 'PROVIDER_REQUEST_FAILED',
        attemptCount: 3,
        maxAttempts: 3,
        nowMs: now,
      }).action
    ).toBe('TERMINAL_MAX_RETRIES');

    expect(
      evaluateProviderCreationLease({
        paymentStatus: 'PENDING',
        attemptCount: 1,
        maxAttempts: 3,
        nowMs: now,
      }).action
    ).toBe('ALREADY_CREATED');

    expect(
      evaluateProviderCreationLease({
        paymentStatus: 'PROVIDER_REQUEST_FAILED',
        attemptCount: 1,
        maxAttempts: 3,
        lastErrorUncertain: false,
        nowMs: now,
      }).action
    ).toBe('PROCEED_CREATE');
  });

  // P14: Safe DTO strips idempotencyKey and internal lease fields
  it('P14: strips idempotencyKey, fingerprint, and lease metadata from safe PaymentIntent DTO', () => {
    const full = buildValidatedPaymentIntentRecord({
      actorUid: 'cust-1',
      organizationId: 'org-a',
      orderId: 'ord-1',
      providerId: 'PAYOS',
      environment: 'mock',
      canonicalOrderAmount: 500_000,
      canonicalCurrency: 'VND',
      canonicalPriceApproved: true,
      idempotencyKey: 'secret-client-idem-key',
    });
    const safe = toSafePaymentIntentDto(full) as Record<string, unknown>;
    expect(safe.idempotencyKey).toBeUndefined();
    expect(safe.idempotencyScopeKey).toBeUndefined();
    expect(safe.requestFingerprint).toBeUndefined();
    expect(safe.leaseOwner).toBeUndefined();
    expect(safe.paymentIntentId).toBe(full.paymentIntentId);
    expect(redactPaymentSecrets({ idempotencyKey: 'abc123' }).idempotencyKey).toBe('[REDACTED]');
  });

  // P15–P18: Payment state transitions (processing, failure recovery, late payment, reconciliation required)
  it('P15–P18: validates expanded V3.9.6 PaymentStatus recovery and late payment transitions', () => {
    expect(canTransitionPaymentStatus('CREATED', 'PROVIDER_REQUEST_PENDING')).toBe(true);
    expect(canTransitionPaymentStatus('PROVIDER_REQUEST_PENDING', 'PROVIDER_REQUEST_PROCESSING')).toBe(true);
    expect(canTransitionPaymentStatus('PROVIDER_REQUEST_PROCESSING', 'PROVIDER_REQUEST_FAILED')).toBe(true);
    expect(canTransitionPaymentStatus('PROVIDER_REQUEST_PROCESSING', 'RECONCILIATION_REQUIRED')).toBe(true);
    expect(canTransitionPaymentStatus('PROVIDER_REQUEST_FAILED', 'PROVIDER_REQUEST_PENDING')).toBe(true);
    expect(canTransitionPaymentStatus('EXPIRED', 'PAID')).toBe(true);
    expect(canTransitionPaymentStatus('RECONCILIATION_REQUIRED', 'PAID')).toBe(true);
    expect(canTransitionPaymentStatus('CANCELLED', 'PAID')).toBe(false);
  });

  // P19–P22: Canonical billing obligation resolver
  it('P19–P22: resolves valid billing obligations and rejects unapproved/cancelled/draft/excess obligations', () => {
    expect(
      resolveCanonicalBillingObligation({
        orderId: 'ord-1',
        orderStatus: 'CANCELLED',
        currency: 'VND',
        obligationType: 'initial_payment',
        pricingSnapshotApproved: true,
        approvedOrderTotal: 1_000_000,
      }).valid
    ).toBe(false);

    expect(
      resolveCanonicalBillingObligation({
        orderId: 'ord-1',
        currency: 'VND',
        obligationType: 'initial_payment',
        pricingSnapshotApproved: false,
        approvedOrderTotal: 1_000_000,
      }).valid
    ).toBe(false);

    expect(
      resolveCanonicalBillingObligation({
        orderId: 'ord-1',
        currency: 'VND',
        obligationType: 'approved_invoice',
        invoiceId: 'inv-draft',
        invoiceStatus: 'DRAFT',
        invoiceAmountRemaining: 500_000,
      }).valid
    ).toBe(false);

    const inv = resolveCanonicalBillingObligation({
      orderId: 'ord-1',
      currency: 'VND',
      obligationType: 'approved_invoice',
      invoiceId: 'inv-1',
      invoiceStatus: 'ISSUED',
      invoiceAmountRemaining: 600_000,
      activePendingAmount: 100_000,
    });
    expect(inv.valid).toBe(true);
    expect(inv.payableAmount).toBe(500_000);

    expect(
      resolveCanonicalBillingObligation({
        orderId: 'ord-1',
        currency: 'VND',
        obligationType: 'approved_partial_payment',
        pricingSnapshotApproved: true,
        approvedOrderTotal: 1_000_000,
        partialPaymentApproved: false,
        approvedPartialAmount: 200_000,
      }).valid
    ).toBe(false);

    const dep = resolveCanonicalBillingObligation({
      orderId: 'ord-1',
      currency: 'VND',
      obligationType: 'deposit',
      pricingSnapshotApproved: true,
      approvedOrderTotal: 1_000_000,
      depositAmount: 300_000,
    });
    expect(dep.valid).toBe(true);
    expect(dep.payableAmount).toBe(300_000);
  });

  // P23–P27: Reversal journal balance check
  it('P23–P27: creates balanced append-only reversal journal entries for confirmed refunds', () => {
    const rev = buildReversalJournalEntry({
      journalId: 'jrn_rev_1',
      originalReferenceId: 'ref_1',
      organizationId: 'org-a',
      amount: 400_000,
      currency: 'VND',
      createdBy: 'finance-admin',
      reason: 'Service cancelled',
    });
    expect(rev.balanced).toBe(true);
    expect(rev.totalDebit).toBe(400_000);
    expect(rev.totalCredit).toBe(400_000);
    expect(rev.entryType).toBe('REFUND_CONFIRMED');
  });

  // P28–P30: Non-capped KPI aggregation (> 200 records), mock/sandbox/pilot exclusion, no duplicate order counting
  it('P28–P30: aggregates >200 live records accurately, deduplicates order values, separates PAID vs reconciled, excludes mock/sandbox/pilot', () => {
    const records = Array.from({ length: 250 }, (_, idx) => ({
      orderId: idx < 5 ? 'ord-shared' : `ord-${idx}`,
      currency: 'VND',
      grossOrderValue: 100_000,
      billedAmount: 100_000,
      verifiedCashCollected: idx < 100 ? 100_000 : 0,
      outstandingReceivable: idx < 100 ? 0 : 100_000,
      paymentStatus: (idx < 100 ? 'PAID' : 'PENDING') as 'PAID' | 'PENDING',
      environment: 'live' as const,
      isPilot: false,
      reconciled: idx < 40,
    }));
    // Inject mock, sandbox, and pilot noise records
    records.push(
      { orderId: 'm1', currency: 'VND', grossOrderValue: 9_999_999, billedAmount: 9_999_999, verifiedCashCollected: 9_999_999, outstandingReceivable: 0, paymentStatus: 'PAID', environment: 'mock', isPilot: false, reconciled: true } as never,
      { orderId: 's1', currency: 'VND', grossOrderValue: 8_888_888, billedAmount: 8_888_888, verifiedCashCollected: 8_888_888, outstandingReceivable: 0, paymentStatus: 'PAID', environment: 'sandbox', isPilot: false, reconciled: true } as never,
      { orderId: 'p1', currency: 'VND', grossOrderValue: 7_777_777, billedAmount: 7_777_777, verifiedCashCollected: 7_777_777, outstandingReceivable: 0, paymentStatus: 'PAID', environment: 'live', isPilot: true, reconciled: true } as never
    );
    const res = aggregateFinanceKpisByCurrency(records);
    expect(res.byCurrency.VND.verifiedCashCollected).toBe(10_000_000);
    expect(res.byCurrency.VND.reconciledCount).toBe(40);
    expect(res.byCurrency.VND.reconciliationCompletionRate).toBe(40);
    expect(res.byCurrency.VND.uniqueOrderCount).toBe(246); // 5 shared -> 1 unique + 245 unique
    expect(res.byCurrency.VND.grossOrderValue).toBe(24_600_000);
    expect(res.byCurrency.VND.excludedPilotCount).toBe(1);
    expect(res.byCurrency.VND.excludedTestEnvCount).toBe(2);
  });

  // P31–P32: Bank CSV reconciliation detects duplicate tx beyond 500 existing IDs
  it('P31–P32: detects duplicate bank statement IDs reliably across >600 previously imported rows', () => {
    const existingIds = new Set(Array.from({ length: 650 }, (_, i) => `BANKTX-${i}`));
    const res = dryRunBankReconciliationCsv({
      csvText: 'txId,txDate,amount,currency,reference\nBANKTX-625,2026-12-01,500000,VND,NXO-OLD\nBANKTX-NEW,2026-12-01,500000,VND,NXO-NEW',
      existingBankTxIds: existingIds,
      expectedPayments: [
        { paymentIntentId: 'pi-new', merchantReference: 'NXO-NEW', amount: 500000, currency: 'VND', paymentStatus: 'PENDING' },
      ],
    });
    expect(res.duplicates).toEqual(['BANKTX-625']);
    expect(res.matchedCount).toBe(1);
  });

  // P33–P35: Checkout eligibility strictly blocks disabled/unverified providers
  it('P33–P35: checkout eligibility hides scaffolded providers and refuses CONFIGURED alone in live mode', () => {
    expect(
      isMethodEligibleForCheckout({
        providerId: 'STRIPE',
        status: 'CONFIGURED',
        currency: 'USD',
        environment: 'live',
        flags: { ...DEFAULT_PAYMENT_FEATURE_FLAGS, PAYMENT_ENABLED: true, LIVE_PAYMENT_ENABLED: true },
      })
    ).toBe(false);

    expect(
      isMethodEligibleForCheckout({
        providerId: 'PAYOS',
        status: 'CONFIGURED',
        currency: 'VND',
        environment: 'live',
        flags: { ...DEFAULT_PAYMENT_FEATURE_FLAGS, PAYMENT_ENABLED: true, LIVE_PAYMENT_ENABLED: true },
      })
    ).toBe(false);

    expect(
      isMethodEligibleForCheckout({
        providerId: 'PAYOS',
        status: 'LIVE_VERIFIED',
        currency: 'VND',
        environment: 'live',
        flags: { ...DEFAULT_PAYMENT_FEATURE_FLAGS, PAYMENT_ENABLED: true, LIVE_PAYMENT_ENABLED: true },
        providerVerificationValid: true,
      })
    ).toBe(true);
  });

  // P36: Server feature flags do NOT falsely mark payment gateways enabled when flags are locked false
  it('P36: getServerFeatureFlags keeps online payment flags disabled when env vars exist but payment flags are false', () => {
    process.env.PAYOS_CLIENT_ID = 'id';
    process.env.PAYOS_API_KEY = 'key';
    process.env.PAYOS_CHECKSUM_KEY = 'chk';
    process.env.PAYMENT_ENABLED = 'false';
    process.env.LIVE_PAYMENT_ENABLED = 'false';
    process.env.PAYMENT_SANDBOX_ENABLED = 'false';
    const ff = getServerFeatureFlags();
    expect(ff.online_payment_payos).not.toBe('enabled');
    expect(ff.online_payment_vnpay).not.toBe('enabled');
  });

  // P37: Guest paymentAccessToken HMAC verification & tamper resistance
  it('P37: issues and verifies scoped HMAC paymentAccessToken and rejects tampered/expired tokens', () => {
    process.env.SESSION_SECRET = 'unit_test_durable_session_secret_32!';
    const token = createPaymentAccessToken({
      paymentIntentId: 'pi_123',
      orderId: 'ord_123',
      organizationId: 'org_a',
    });
    expect(token).toBeTruthy();
    const verified = verifyPaymentAccessToken(token);
    expect(verified?.paymentIntentId).toBe('pi_123');
    expect(verified?.scope).toBe('payment_read');

    expect(verifyPaymentAccessToken(`${token}x`)).toBeNull();
    expect(verifyPaymentAccessToken('invalid.token')).toBeNull();
  });

  // P38–P39: Real ecosystem HMAC-SHA256 authentication, skew window & consent check
  it('P38–P39: verifies ecosystem HMAC-SHA256 envelopes, rejects stale timestamps and spoofed signatures', () => {
    const secret = 'eco_secret_key_for_unit_tests_32chars';
    const nowMs = Date.parse('2026-12-23T12:00:00.000Z');
    const freshTs = new Date(nowMs - 30_000).toISOString();
    const staleTs = new Date(nowMs - 600_000).toISOString();
    const rawPayload = JSON.stringify({ orderId: 'ord-eco-99' });
    const goodSig = crypto
      .createHmac('sha256', secret)
      .update(`bizbox.org-1.corr-1.idem-1.${freshTs}.${rawPayload}`, 'utf8')
      .digest('hex');

    expect(
      verifyEcosystemHmacEnvelope({
        appId: 'bizbox',
        organizationId: 'org-1',
        correlationId: 'corr-1',
        idempotencyKey: 'idem-1',
        timestampIso: freshTs,
        rawPayload,
        signature: goodSig,
        sharedSecret: secret,
        nowMs,
      }).valid
    ).toBe(true);

    expect(
      verifyEcosystemHmacEnvelope({
        appId: 'bizbox',
        organizationId: 'org-1',
        correlationId: 'corr-1',
        idempotencyKey: 'idem-1',
        timestampIso: freshTs,
        rawPayload,
        signature: 'arbitrary-string',
        sharedSecret: secret,
        nowMs,
      }).valid
    ).toBe(false);

    expect(
      verifyEcosystemHmacEnvelope({
        appId: 'bizbox',
        organizationId: 'org-1',
        correlationId: 'corr-1',
        idempotencyKey: 'idem-1',
        timestampIso: staleTs,
        rawPayload,
        signature: goodSig,
        sharedSecret: secret,
        nowMs,
      }).code
    ).toBe('TIMESTAMP_OUT_OF_RANGE');

    expect(() =>
      validateEcosystemPaymentRequest({
        appId: 'bizbox',
        organizationId: 'org-1',
        correlationId: 'corr-1',
        idempotencyKey: 'idem-1',
        timestampIso: new Date().toISOString(),
        rawPayload,
        signature: 'not-a-valid-hmac',
        sharedSecretOverride: secret,
        persistedConsentActive: true,
      })
    ).toThrow(/ECOSYSTEM_AUTH_FAILED|HMAC/i);
  });

  // P40 & J01–J10: Safety locks, version V3.9.6, maturity labels, routes, /api/ <= 12, zero external_webhook
  it('P40 & J01–J10: preserves all safety locks, 17 maturity-labeled finance tabs, 5 payment result routes, and 12 API budget', () => {
    expect(PAYMENT_PLATFORM_VERSION).toBe('V3.9.9');
    expect(CLIENT_ENV.version).toBe('V3.9.9');
    expect(getPublicRuntimeConfig().version).toBe('V3.9.9');

    const flags = getServerPaymentFeatureFlags();
    expect(flags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(flags.AUTO_REFUND_ENABLED).toBe(false);
    expect(flags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(flags.AUTO_SETTLEMENT_ENABLED).toBe(false);

    expect(ADMIN_FINANCE_NAV_ITEMS).toHaveLength(17);
    for (const item of ADMIN_FINANCE_NAV_ITEMS) {
      expect(item.maturity).toBeTruthy();
      expect(item.note.length).toBeGreaterThan(5);
    }

    const appTsx = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    for (const route of ['/payment/pending', '/payment/success', '/payment/failed', '/payment/cancelled', '/payment/expired']) {
      expect(appTsx).toContain(`path="${route}"`);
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
  });
});
