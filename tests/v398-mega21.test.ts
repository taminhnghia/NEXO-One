import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PAYMENT_PLATFORM_VERSION,
  PAYMENT_PROVIDER_DESCRIPTORS,
} from '../src/data/paymentCore.js';
import { CLIENT_ENV } from '../src/config/env.js';
import {
  getPublicRuntimeConfig,
  getServerIntegrationBooleans,
  getServerPaymentFeatureFlags,
  isValidPayOsMerchantAccountNumber,
} from '../server/envConfig.js';
import {
  aggregateCanonicalFinanceKpis,
  computeFreshRefundableBalance,
  deriveCanonicalFinancialScope,
  isScopeCompatible,
  validateEvidenceVerification,
  validateProviderReadinessPolicy,
} from '../server/services/financeEngine.js';
import {
  computePayOsSignature,
  isMethodEligibleForCheckout,
  PayOsAdapter,
} from '../server/services/paymentProviders.js';
import { createPaymentAccessToken, verifyPaymentAccessToken } from '../server/lib/orderReceiptToken.js';
import { healthHandler } from '../server/handlers/health.js';

type DocMap = Map<string, Record<string, unknown>>;

function createStrictTxDb() {
  const store: DocMap = new Map();
  let chain = Promise.resolve();
  const clone = <T>(val: T): T => (val === undefined ? val : JSON.parse(JSON.stringify(val)));

  const makeRef = (docPath: string) => ({
    path: docPath,
    id: docPath.split('/').pop() || '',
    get: async () => makeSnap(docPath, store.get(docPath)),
    set: async (data: Record<string, unknown>) => {
      store.set(docPath, clone(data));
    },
    update: async (patch: Record<string, unknown>) => {
      const cur = store.get(docPath);
      if (!cur) throw new Error(`DOC_NOT_FOUND:${docPath}`);
      store.set(docPath, { ...clone(cur), ...clone(patch) });
    },
  });

  const makeSnap = (docPath: string, data?: Record<string, unknown>) => ({
    id: docPath.split('/').pop() || '',
    ref: makeRef(docPath),
    exists: data !== undefined,
    data: () => (data !== undefined ? clone(data) : undefined),
  });

  const matchQuery = (colName: string, filters: Array<[string, string, unknown]>) => {
    const docs: ReturnType<typeof makeSnap>[] = [];
    for (const [k, v] of store.entries()) {
      if (!k.startsWith(`${colName}/`) || k.slice(colName.length + 1).includes('/')) continue;
      if (filters.every(([f, op, exp]) => (op === '==' ? v[f] === exp : true))) {
        docs.push(makeSnap(k, v));
      }
    }
    return { empty: docs.length === 0, size: docs.length, docs };
  };

  const makeQuery = (colName: string, filters: Array<[string, string, unknown]> = [], maxLimit = 1000) => {
    const q = {
      _colName: colName,
      _filters: filters,
      where: (f: string, op: string, val: unknown) => makeQuery(colName, [...filters, [f, op, val]], maxLimit),
      orderBy: () => q,
      startAfter: () => q,
      limit: (n: number) => makeQuery(colName, filters, n),
      get: async () => {
        const res = matchQuery(colName, filters);
        const sliced = res.docs.slice(0, maxLimit);
        return { empty: sliced.length === 0, size: sliced.length, docs: sliced };
      },
    };
    return q;
  };

  return {
    collection: (name: string) => ({
      doc: (id: string) => makeRef(`${name}/${id}`),
      where: (f: string, op: string, val: unknown) => makeQuery(name, [[f, op, val]]),
      orderBy: () => makeQuery(name),
      limit: (n: number) => makeQuery(name, [], n),
      get: async () => matchQuery(name, []),
    }),
    getAll: async (...refs: Array<{ path: string }>) => refs.map((r) => makeSnap(r.path, store.get(r.path))),
    runTransaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      let release!: () => void;
      const prev = chain;
      chain = new Promise<void>((resolve) => {
        release = resolve;
      });
      await prev;
      try {
        let wrote = false;
        const writes: Array<() => void> = [];
        const tx = {
          get: async (t: { path?: string; _colName?: string; _filters?: Array<[string, string, unknown]> }) => {
            if (wrote) throw new Error('FIRESTORE_TX_ERROR: Read after write forbidden.');
            if (t._colName) return matchQuery(t._colName, t._filters || []);
            const p = t.path || '';
            return makeSnap(p, store.get(p));
          },
          set: (ref: { path: string }, data: Record<string, unknown>) => {
            wrote = true;
            writes.push(() => store.set(ref.path, clone(data)));
          },
          update: (ref: { path: string }, patch: Record<string, unknown>) => {
            wrote = true;
            writes.push(() => {
              const cur = store.get(ref.path);
              if (!cur) throw new Error(`TX_UPDATE_MISSING:${ref.path}`);
              store.set(ref.path, { ...clone(cur), ...clone(patch) });
            });
          },
        };
        const out = await fn(tx);
        for (const w of writes) w();
        return out;
      } finally {
        release();
      }
    },
    _store: store,
  };
}

let mockDb = createStrictTxDb();
vi.mock('../server/lib/firebaseAdmin.js', () => ({
  getAdminDb: () => mockDb,
  getFirebaseAdminStatus: () => ({
    projectId: 'lucky-etching-j3zd3',
    databaseId: 'ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3',
    credentialSource: 'none',
    canVerifyIdTokens: false,
    canAccessFirestoreServerSide: false,
    projectMismatchWarning: false,
  }),
}));

const paymentService = await import('../server/services/paymentService.js');
const ORIGINAL_ENV = { ...process.env };

const makeActor = (uid: string, role = 'customer', orgId = 'org-a', orgRole = 'organization_admin') =>
  ({
    uid,
    email: `${uid}@example.com`,
    role,
    status: 'active',
    isAuthenticated: true,
    emailVerified: true,
    isSuperAdmin: role === 'super_admin',
    organizationIds: orgId ? [orgId] : [],
    orgMembershipStatuses: orgId ? { [orgId]: 'active' } : {},
    orgRoles: orgId ? { [orgId]: orgRole } : {},
    partnerIds: [],
    partnerMembershipStatuses: {},
  }) as unknown as Parameters<typeof paymentService.createServerPaymentIntent>[0];

describe('Mega 21 (V3.9.8) — System Stability, PayOS Merchant Security & UAT (T81–T100)', () => {
  beforeEach(() => {
    mockDb = createStrictTxDb();
    process.env = { ...ORIGINAL_ENV };
    process.env.BUSINESS_MODE = 'precommercial';
    process.env.PAYMENT_ENABLED = 'false';
    process.env.LIVE_PAYMENT_ENABLED = 'false';
    process.env.PAYMENT_SANDBOX_ENABLED = 'false';
    process.env.AUTO_REFUND_ENABLED = 'false';
    process.env.REAL_PAYOUT_ENABLED = 'false';
    process.env.AUTO_SETTLEMENT_ENABLED = 'false';
    process.env.SESSION_SECRET = 'mega21_test_session_secret_32_bytes_long!';
    process.env.ORDER_RECEIPT_SECRET = 'mega21_test_receipt_secret_32_bytes_long!';
    process.env.WEBHOOK_SIGNING_SECRET = 'mega21_test_webhook_secret_32_bytes_long!';
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('T81: rejects missing PAYOS_MERCHANT_ACCOUNT_NUMBER even when client/api/checksum keys exist [UNIT]', () => {
    process.env.PAYOS_CLIENT_ID = 'client_123';
    process.env.PAYOS_API_KEY = 'api_123';
    process.env.PAYOS_CHECKSUM_KEY = 'checksum_123';
    delete process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER;

    const ints = getServerIntegrationBooleans();
    expect(ints.payosMerchantConfigured).toBe(false);
    expect(ints.payosConfigured).toBe(false);
    expect(new PayOsAdapter().getStatus()).toBe('NOT_CONFIGURED');
  });

  it('T82: rejects PayOS webhook merchant identity mismatch in live mode [UNIT]', () => {
    process.env.PAYOS_CHECKSUM_KEY = 'chk_live_secret_key_for_payos_test_123';
    const data = {
      orderCode: 987654,
      amount: 500000,
      currency: 'VND',
      code: '00',
      description: 'NEXO ORDER',
      accountNumber: '111122223333',
      paymentLinkId: 'plink_123',
      reference: 'TX_REF_1',
    };
    const sig = computePayOsSignature(data, process.env.PAYOS_CHECKSUM_KEY);
    const res = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ data, signature: sig }),
      payload: { data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: '999988887777',
      expectedEnvironment: 'live',
    });
    expect(res.valid).toBe(false);
    expect(res.code).toBe('MERCHANT_MISMATCH');
  });

  it('T83: blocks unsafe payos_default and COMPANY_BANK_ACCOUNT substitution for live PayOS [UNIT/MOCK]', async () => {
    expect(isValidPayOsMerchantAccountNumber('payos_default')).toBe(false);
    expect(isValidPayOsMerchantAccountNumber('mock_payos_default')).toBe(false);
    expect(isValidPayOsMerchantAccountNumber('bank_default')).toBe(false);
    expect(isValidPayOsMerchantAccountNumber('0123456789')).toBe(true);

    process.env.PAYOS_CLIENT_ID = 'client_123';
    process.env.PAYOS_API_KEY = 'api_123';
    process.env.PAYOS_CHECKSUM_KEY = 'chk_live_secret_key_for_payos_test_123';
    process.env.COMPANY_BANK_ACCOUNT = '888877776666'; // MUST NOT substitute PayOS merchant
    delete process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER;

    const data = {
      orderCode: 123456,
      amount: 200000,
      currency: 'VND',
      code: '00',
      description: 'TEST',
      accountNumber: '888877776666',
    };
    const sig = computePayOsSignature(data, process.env.PAYOS_CHECKSUM_KEY);
    await expect(
      paymentService.processVerifiedPaymentWebhook({
        expectedProvider: 'PAYOS',
        rawBody: JSON.stringify({ data, signature: sig }),
        signatureHeader: sig,
        timestampHeader: new Date().toISOString(),
        idempotencyKey: 'idem_t83_no_fallback',
        environment: 'live',
        correlationId: 'corr-t83',
      })
    ).rejects.toThrow(/MERCHANT_MISMATCH|PAYOS_MERCHANT_ACCOUNT_NUMBER/i);

    const liveWebhookNoExpected = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ data, signature: sig }),
      payload: { data, signature: sig },
      signature: sig,
      expectedMerchantAccountNumber: 'payos_default',
      expectedEnvironment: 'live',
    });
    expect(liveWebhookNoExpected.valid).toBe(false);
    expect(liveWebhookNoExpected.code).toBe('MERCHANT_MISMATCH');
  });

  it('T84: invalidates provider readiness when merchant, configVersion, timestamp, or evidence is missing [UNIT]', () => {
    const base = {
      verificationId: 'ver-1',
      providerId: 'PAYOS' as const,
      merchantAccountId: '0123456789',
      environment: 'live' as const,
      verificationType: 'END_TO_END' as const,
      verificationStatus: 'VERIFIED' as const,
      verifiedAt: '2026-12-24T00:00:00.000Z',
      verifiedBy: 'owner-1',
      testReference: 'E2E-REF-001',
      configurationVersion: 'v1',
    };
    expect(
      validateProviderReadinessPolicy({
        providerId: 'PAYOS',
        environment: 'live',
        merchantAccountId: '0123456789',
        currentConfigVersion: 'v1',
        record: base,
      }).verified
    ).toBe(true);

    expect(
      validateProviderReadinessPolicy({
        providerId: 'PAYOS',
        environment: 'live',
        merchantAccountId: 'payos_default',
        currentConfigVersion: 'v1',
        record: { ...base, merchantAccountId: 'payos_default' },
      }).reason
    ).toBe('INVALID_MERCHANT_IDENTITY');

    expect(
      validateProviderReadinessPolicy({
        providerId: 'PAYOS',
        environment: 'live',
        merchantAccountId: '0123456789',
        currentConfigVersion: 'v2',
        record: base,
      }).reason
    ).toBe('INVALIDATED_BY_CONFIG_CHANGE');

    expect(
      validateProviderReadinessPolicy({
        providerId: 'PAYOS',
        environment: 'live',
        merchantAccountId: '0123456789',
        currentConfigVersion: 'v1',
        record: { ...base, testReference: '' },
      }).reason
    ).toBe('VERIFICATION_EVIDENCE_MISSING');
  });

  it('T85: isolates FinancialScope across MOCK, SANDBOX, PILOT, and LIVE [UNIT/MOCK]', () => {
    expect(deriveCanonicalFinancialScope({ environment: 'mock' })).toBe('MOCK');
    expect(deriveCanonicalFinancialScope({ environment: 'sandbox' })).toBe('SANDBOX');
    expect(deriveCanonicalFinancialScope({ environment: 'live', orderIsPilot: true })).toBe('PILOT');
    expect(deriveCanonicalFinancialScope({ environment: 'live' })).toBe('LIVE');
    expect(isScopeCompatible('LIVE', 'PILOT')).toBe(false);
    expect(isScopeCompatible('LIVE', 'SANDBOX')).toBe(false);
    expect(isScopeCompatible('LIVE', 'MOCK')).toBe(false);
  });

  it('T86: prevents concurrent double-reservation across distinct idempotency keys [MOCK]', async () => {
    process.env.PAYMENT_SANDBOX_ENABLED = 'true';
    mockDb._store.set('orders/ord-t86', {
      orderId: 'ord-t86',
      ownerUid: 'cust-1',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 500_000,
      pricingSnapshotApproved: true,
      pricingSnapshotId: 'ps-t86',
      status: 'CONFIRMED',
    });
    const [a, b] = await Promise.allSettled([
      paymentService.createServerPaymentIntent(
        makeActor('cust-1'),
        { orderId: 'ord-t86', providerId: 'PAYOS', idempotencyKey: 'idem_t86_key_alpha', environment: 'mock' },
        'corr-t86-a'
      ),
      paymentService.createServerPaymentIntent(
        makeActor('cust-1'),
        { orderId: 'ord-t86', providerId: 'PAYOS', idempotencyKey: 'idem_t86_key_beta_', environment: 'mock' },
        'corr-t86-b'
      ),
    ]);
    expect([a, b].filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect([a, b].filter((x) => x.status === 'rejected')).toHaveLength(1);
  });

  it('T87: prevents duplicate webhook ledger posting on replay [MOCK]', async () => {
    process.env.PAYMENT_SANDBOX_ENABLED = 'true';
    mockDb._store.set('orders/ord-t87', {
      orderId: 'ord-t87',
      ownerUid: 'cust-1',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 300_000,
      pricingSnapshotApproved: true,
      pricingSnapshotId: 'ps-t87',
      status: 'CONFIRMED',
    });
    const created = await paymentService.createServerPaymentIntent(
      makeActor('cust-1'),
      { orderId: 'ord-t87', providerId: 'PAYOS', idempotencyKey: 'idem_t87_unique_1', environment: 'mock' },
      'corr-t87'
    );
    process.env.PAYOS_CHECKSUM_KEY = 'mock_chk_key_t87_at_least_32_bytes_long';
    const data = {
      orderCode: created.intent.providerOrderCode,
      amount: 300_000,
      currency: 'VND',
      code: '00',
      description: 'T87',
      reference: 'TX_T87_001',
      paymentLinkId: created.intent.providerPaymentLinkId || undefined,
    };
    const sig = computePayOsSignature(data, process.env.PAYOS_CHECKSUM_KEY);
    const first = await paymentService.processVerifiedPaymentWebhook({
      expectedProvider: 'PAYOS',
      rawBody: JSON.stringify({ data, signature: sig }),
      signatureHeader: sig,
      timestampHeader: new Date().toISOString(),
      idempotencyKey: null,
      environment: 'mock',
      correlationId: 'corr-t87-1',
    });
    const replay = await paymentService.processVerifiedPaymentWebhook({
      expectedProvider: 'PAYOS',
      rawBody: JSON.stringify({ data, signature: sig }),
      signatureHeader: sig,
      timestampHeader: new Date().toISOString(),
      idempotencyKey: null,
      environment: 'mock',
      correlationId: 'corr-t87-2',
    });
    expect(first.accepted).toBe(true);
    expect(replay.duplicate).toBe(true);
  });

  it('T88–T89: protects refundable balance from concurrent over-refund & blocks consumed evidence reuse [UNIT]', () => {
    expect(
      computeFreshRefundableBalance({
        verifiedOriginalPaidAmount: 500_000,
        confirmedRefundedAmount: 100_000,
        pendingApprovedReservations: 350_000,
        currency: 'VND',
      }).refundableBalance
    ).toBe(50_000);

    expect(
      validateEvidenceVerification({
        evidenceStatus: 'VERIFIED',
        linkedSourceType: 'BANK_STATEMENT_TX',
        linkedSourceExists: true,
        alreadyConsumed: true,
        submittedByUid: 'fin-1',
        verifierUid: 'fin-2',
        expectedRefundId: 'ref-89',
        evidenceRefundId: 'ref-89',
        expectedAmount: 100_000,
        evidenceAmount: 100_000,
        expectedCurrency: 'VND',
        evidenceCurrency: 'VND',
      }).reason
    ).toBe('EVIDENCE_ALREADY_CONSUMED');
  });

  it('T90: enforces cross-organization isolation on payment obligations [MOCK]', async () => {
    mockDb._store.set('orders/ord-t90', {
      orderId: 'ord-t90',
      ownerUid: 'owner-org-a',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 250_000,
      pricingSnapshotApproved: true,
      status: 'CONFIRMED',
    });
    await expect(
      paymentService.resolveOrderObligationsForActor(
        makeActor('attacker-org-b', 'customer', 'org-b', 'organization_admin'),
        'ord-t90',
        'live'
      )
    ).rejects.toThrow();
  });

  it('T91: blocks duplicate bank transaction reuse in reconciliation batches [MOCK]', async () => {
    mockDb._store.set('paymentIntents/pi-t91', {
      paymentIntentId: 'pi-t91',
      orderId: 'ord-t91',
      organizationId: 'org-a',
      merchantAccountId: 'mock_payos_default',
      environment: 'mock',
      financialScope: 'MOCK',
      amount: 100_000,
      amountPaid: 100_000,
      currency: 'VND',
      paymentStatus: 'PAID',
      reconciled: false,
    });
    mockDb._store.set('reconciliationBatches/b-t91-1', {
      batchId: 'b-t91-1',
      organizationId: 'org-a',
      environment: 'mock',
      financialScope: 'MOCK',
      createdByUid: 'maker-1',
      status: 'PENDING_APPROVAL',
      matchedItems: [{ bankTxId: 'BTX-DUP-91', paymentIntentId: 'pi-t91', amount: 100_000, currency: 'VND' }],
    });
    const checker = makeActor('checker-1', 'super_admin', 'org-a', 'organization_admin');
    await paymentService.approveReconciliationBatch(checker, { batchId: 'b-t91-1' }, 'c-t91-1');

    mockDb._store.set('reconciliationBatches/b-t91-2', {
      batchId: 'b-t91-2',
      organizationId: 'org-a',
      environment: 'mock',
      financialScope: 'MOCK',
      createdByUid: 'maker-1',
      status: 'PENDING_APPROVAL',
      matchedItems: [{ bankTxId: 'BTX-DUP-91', paymentIntentId: 'pi-t91', amount: 100_000, currency: 'VND' }],
    });
    await expect(
      paymentService.approveReconciliationBatch(checker, { batchId: 'b-t91-2' }, 'c-t91-2')
    ).rejects.toThrow(/đã được phê duyệt/);
  });

  it('T92: excludes PILOT, MOCK, and SANDBOX records from commercial KPI revenue and commissions [UNIT]', () => {
    const kpi = aggregateCanonicalFinanceKpis({
      currency: 'VND',
      orders: [
        { orderId: 'o-live', currency: 'VND', approvedTotal: 1_000_000, financialScope: 'LIVE' },
        { orderId: 'o-pilot', currency: 'VND', approvedTotal: 5_000_000, financialScope: 'PILOT', isPilot: true },
        { orderId: 'o-sandbox', currency: 'VND', approvedTotal: 2_000_000, financialScope: 'SANDBOX' },
      ],
      billingDocuments: null,
      paymentTransactions: [
        { transactionId: 't-live', currency: 'VND', amount: 400_000, status: 'VERIFIED_WEBHOOK', financialScope: 'LIVE' },
        { transactionId: 't-pilot', currency: 'VND', amount: 5_000_000, status: 'VERIFIED_WEBHOOK', financialScope: 'PILOT', isPilot: true },
      ],
      receivables: null,
      confirmedRefunds: null,
      commissions: [
        { currency: 'VND', amount: 40_000, financialScope: 'LIVE' },
        { currency: 'VND', amount: 500_000, financialScope: 'PILOT', isPilot: true },
      ],
      supplierPayables: null,
    });
    expect(kpi.grossOrderValue).toBe(1_000_000);
    expect(kpi.verifiedCashCollected).toBe(400_000);
    expect(kpi.netCommissionAccrual).toBe(40_000);
    expect(kpi.excludedNonCommercialCount).toBeGreaterThanOrEqual(4);
  });

  it('T93–T94: verifies scoped guest paymentAccessToken & customer billing isolation contract [UNIT]', () => {
    const token = createPaymentAccessToken({
      paymentIntentId: 'pi_t93',
      orderId: 'ord_t93',
      organizationId: 'org_t93',
    });
    expect(verifyPaymentAccessToken(token)?.orderId).toBe('ord_t93');
    expect(verifyPaymentAccessToken(`${token}tamper`)).toBeNull();

    const billingSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/customer/CustomerBillingCenterPage.tsx'),
      'utf8'
    );
    expect(billingSrc).toContain('AbortController');
    expect(billingSrc).toContain('setPayments([])');
    expect(billingSrc).toContain('UNAVAILABLE');
  });

  it('T95: blocks checkout payment creation when all payment flags are locked false [UNIT]', () => {
    const flags = getServerPaymentFeatureFlags();
    expect(
      isMethodEligibleForCheckout({
        providerId: 'PAYOS',
        status: 'LIVE_VERIFIED',
        currency: 'VND',
        environment: 'live',
        flags,
        providerVerificationValid: true,
      })
    ).toBe(false);
    expect(
      isMethodEligibleForCheckout({
        providerId: 'BANK_TRANSFER',
        status: 'CONFIGURED_NOT_VERIFIED',
        currency: 'VND',
        environment: 'live',
        flags,
        hasApprovedBankAccount: true,
      })
    ).toBe(false);
    expect(PAYMENT_PROVIDER_DESCRIPTORS.map((p) => p.providerId)).toEqual(
      expect.arrayContaining(['PAYOS', 'VIETQR', 'BANK_TRANSFER', 'VNPAY', 'MOMO', 'ZALOPAY', 'STRIPE', 'PAYPAL'])
    );
  });

  it('T96: confirms DRAFT_firestore.rules and firebase.json enforce named DB & server-only financial collections [LOCAL]', () => {
    const fbJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase.json'), 'utf8')) as {
      firestore?: { database?: string };
    };
    expect(fbJson.firestore?.database).toBe('ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3');

    const draft = fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');
    for (const col of [
      'paymentIntents',
      'paymentTransactions',
      'obligationReservations',
      'providerVerifications',
      'refundTransactions',
      'reconciliationRecords',
      'pilotParticipants',
    ]) {
      expect(draft).toContain(`match /${col}/`);
    }
  });

  it('T97–T100: verifies health handler V3.9.8, mobile checkout controls, clean public assets, API <= 12 & commercial locks [LOCAL]', async () => {
    expect(PAYMENT_PLATFORM_VERSION).toBe('V3.9.9');
    expect(CLIENT_ENV.version).toBe('V3.9.9');
    expect(getPublicRuntimeConfig().version).toBe('V3.9.9');

    const flags = getServerPaymentFeatureFlags();
    expect(flags.PAYMENT_ENABLED).toBe(false);
    expect(flags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(flags.PAYMENT_SANDBOX_ENABLED).toBe(false);
    expect(flags.AUTO_REFUND_ENABLED).toBe(false);
    expect(flags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(flags.AUTO_SETTLEMENT_ENABLED).toBe(false);

    let statusCode = 0;
    let payload: Record<string, unknown> = {};
    await healthHandler(
      { method: 'GET', query: {}, headers: {} } as unknown as Parameters<typeof healthHandler>[0],
      {
        setHeader: () => undefined,
        status: (c: number) => {
          statusCode = c;
          return {
            json: (b: Record<string, unknown>) => {
              payload = b;
            },
          };
        },
      } as unknown as Parameters<typeof healthHandler>[1]
    );
    expect(statusCode).toBe(200);
    expect(payload.version).toBe('V3.9.9');
    expect(payload.databaseState).toBe('NOT_CONFIGURED');

    const panelSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/checkout/PaymentMethodPanel.tsx'), 'utf8');
    expect(panelSrc).toContain('qrPayload');
    expect(panelSrc).toContain('qrInstructionWarning');

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio'))).toBe(false);

    const apiFiles = fs
      .readdirSync(path.resolve(process.cwd(), 'api'))
      .filter((f) => /\.(ts|js|mjs|cjs)$/.test(f));
    expect(apiFiles.length).toBeLessThanOrEqual(12);
  });
});
