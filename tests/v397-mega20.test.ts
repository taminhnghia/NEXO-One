import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  isStrictIntegerMinorUnitAmount,
  PAYMENT_PLATFORM_VERSION,
  VALID_FINANCIAL_SCOPES,
  VALID_OBLIGATION_TYPES,
} from '../src/data/paymentCore.js';
import { CLIENT_ENV } from '../src/config/env.js';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import {
  aggregateCanonicalFinanceKpis,
  assertStrictMinorUnitInteger,
  buildDeterministicPostingIds,
  buildObligationReservationDocId,
  computeFreshRefundableBalance,
  deriveCanonicalFinancialScope,
  isScopeCompatible,
  resolveCanonicalBillingObligation,
  validateEvidenceVerification,
  validateInvoiceObligationOwnership,
  validateProviderReadinessPolicy,
  validateRefundDecision,
} from '../server/services/financeEngine.js';
import { computePayOsSignature, isMethodEligibleForCheckout } from '../server/services/paymentProviders.js';

/**
 * In-memory transactional Firestore fake that STRICTLY enforces:
 * 1. Read-before-write rule inside every `runTransaction` (throws if tx.get runs after tx.set/tx.update!)
 * 2. Serialized atomic commits so Promise.all concurrent callers race properly against real state.
 */
type DocMap = Map<string, Record<string, unknown>>;

function createStrictMockFirestore() {
  const store: DocMap = new Map();
  let txChain = Promise.resolve();

  const clone = <T>(val: T): T => (val === undefined ? val : JSON.parse(JSON.stringify(val)));

  const makeSnap = (docPath: string, data?: Record<string, unknown>) => ({
    id: docPath.split('/').pop() || '',
    ref: makeRef(docPath),
    exists: data !== undefined,
    data: () => (data !== undefined ? clone(data) : undefined),
  });

  const matchQuery = (colName: string, filters: Array<[string, string, unknown]>) => {
    const docs: ReturnType<typeof makeSnap>[] = [];
    for (const [k, v] of store.entries()) {
      if (!k.startsWith(`${colName}/`)) continue;
      if (k.slice(colName.length + 1).includes('/')) continue;
      const ok = filters.every(([field, op, expected]) => (op === '==' ? v[field] === expected : true));
      if (ok) docs.push(makeSnap(k, v));
    }
    return {
      empty: docs.length === 0,
      size: docs.length,
      docs,
    };
  };

  const makeQuery = (colName: string, filters: Array<[string, string, unknown]> = [], maxLimit = 1000) => {
    const q = {
      _colName: colName,
      _filters: filters,
      where: (field: string, op: string, val: unknown) => makeQuery(colName, [...filters, [field, op, val]], maxLimit),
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

  const makeRef = (docPath: string) => ({
    path: docPath,
    id: docPath.split('/').pop() || '',
    get: async () => makeSnap(docPath, store.get(docPath)),
    set: async (data: Record<string, unknown>) => {
      store.set(docPath, clone(data));
    },
    update: async (patch: Record<string, unknown>) => {
      const prev = store.get(docPath);
      if (!prev) throw new Error(`DOC_NOT_FOUND:${docPath}`);
      store.set(docPath, { ...clone(prev), ...clone(patch) });
    },
  });

  const db = {
    collection: (name: string) => ({
      doc: (id: string) => makeRef(`${name}/${id}`),
      where: (field: string, op: string, val: unknown) => makeQuery(name, [[field, op, val]]),
      orderBy: () => makeQuery(name),
      limit: (n: number) => makeQuery(name, [], n),
      get: async () => matchQuery(name, []),
    }),
    getAll: async (...refs: Array<{ path: string }>) => refs.map((r) => makeSnap(r.path, store.get(r.path))),
    runTransaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      let release!: () => void;
      const prev = txChain;
      txChain = new Promise<void>((resolve) => {
        release = resolve;
      });
      await prev;
      try {
        let hasWritten = false;
        const stagedWrites: Array<() => void> = [];
        const tx = {
          get: async (target: { path?: string; _colName?: string; _filters?: Array<[string, string, unknown]> }) => {
            if (hasWritten) {
              throw new Error('FIRESTORE_TX_ERROR: Firestore transactions require all reads to be executed before all writes.');
            }
            if (target._colName) {
              return matchQuery(target._colName, target._filters || []);
            }
            const p = target.path || '';
            return makeSnap(p, store.get(p));
          },
          set: (ref: { path: string }, data: Record<string, unknown>) => {
            hasWritten = true;
            stagedWrites.push(() => store.set(ref.path, clone(data)));
          },
          update: (ref: { path: string }, patch: Record<string, unknown>) => {
            hasWritten = true;
            stagedWrites.push(() => {
              const cur = store.get(ref.path);
              if (!cur) throw new Error(`TX_UPDATE_MISSING:${ref.path}`);
              store.set(ref.path, { ...clone(cur), ...clone(patch) });
            });
          },
        };
        const result = await fn(tx);
        for (const apply of stagedWrites) apply();
        return result;
      } finally {
        release();
      }
    },
    _store: store,
  };
  return db;
}

let activeMockDb = createStrictMockFirestore();

vi.mock('../server/lib/firebaseAdmin.js', () => ({
  getAdminDb: () => activeMockDb,
}));

const paymentService = await import('../server/services/paymentService.js');

const makeActor = (uid: string, role = 'customer', orgId = 'org-a', orgRole = 'organization_admin') => ({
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

describe('Mega 20 (V3.9.7) — Final Financial Integrity, Concurrency, Evidence & Operational Acceptance (F01–F34, J01–J20)', () => {
  beforeEach(() => {
    activeMockDb = createStrictMockFirestore();
    process.env.PAYMENT_SANDBOX_ENABLED = 'true';
    process.env.PAYMENT_ENABLED = 'false';
    process.env.LIVE_PAYMENT_ENABLED = 'false';
    process.env.BUSINESS_MODE = 'precommercial';
    process.env.WEBHOOK_SIGNING_SECRET = 'super_secret_test_key_at_least_32_bytes_long';
  });

  // F01–F04: Financial Scope Isolation
  it('F01–F04: isolates MOCK, SANDBOX, PILOT, and LIVE balances strictly', async () => {
    expect(VALID_FINANCIAL_SCOPES.size).toBe(4);
    expect(deriveCanonicalFinancialScope({ environment: 'mock' })).toBe('MOCK');
    expect(deriveCanonicalFinancialScope({ environment: 'sandbox' })).toBe('SANDBOX');
    expect(deriveCanonicalFinancialScope({ environment: 'live', orderIsPilot: true })).toBe('PILOT');
    expect(deriveCanonicalFinancialScope({ environment: 'live' })).toBe('LIVE');
    expect(isScopeCompatible('LIVE', 'MOCK')).toBe(false);
    expect(isScopeCompatible('LIVE', 'SANDBOX')).toBe(false);
    expect(isScopeCompatible('LIVE', 'PILOT')).toBe(false);

    // Seed order + mock PAID intent — live obligations MUST still show full balance!
    activeMockDb._store.set('orders/ord-iso', {
      orderId: 'ord-iso',
      ownerUid: 'cust-1',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 1_000_000,
      pricingSnapshotApproved: true,
      pricingSnapshotId: 'ps-1',
      status: 'CONFIRMED',
    });
    activeMockDb._store.set('paymentIntents/pi-mock', {
      paymentIntentId: 'pi-mock',
      orderId: 'ord-iso',
      environment: 'mock',
      financialScope: 'MOCK',
      amount: 1_000_000,
      amountPaid: 1_000_000,
      amountRemaining: 0,
      paymentStatus: 'PAID',
    });

    const liveObl = await paymentService.resolveOrderObligationsForActor(makeActor('cust-1'), 'ord-iso', 'live');
    expect(liveObl.financialScope).toBe('LIVE');
    expect(liveObl.verifiedPaid).toBe(0);
    expect(liveObl.obligations[0].payableAmount).toBe(1_000_000);

    const mockObl = await paymentService.resolveOrderObligationsForActor(makeActor('cust-1'), 'ord-iso', 'mock');
    expect(mockObl.financialScope).toBe('MOCK');
    expect(mockObl.verifiedPaid).toBe(1_000_000);
  });

  // F05–F09: Strict Minor Units, Immutable Pricing Snapshot, Unknown Obligation, Invoice Ownership
  it('F05–F09: rejects fractional floats, missing pricing snapshots, unknown obligations, and cross-org/order invoices', async () => {
    expect(isStrictIntegerMinorUnitAmount(1000.5, 'VND')).toBe(false);
    expect(isStrictIntegerMinorUnitAmount('1000', 'VND')).toBe(false);
    expect(() => assertStrictMinorUnitInteger(99.9, 'VND', 'total')).toThrow('INVALID_MINOR_UNIT_AMOUNT');
    expect(VALID_OBLIGATION_TYPES.has('initial_payment')).toBe(true);

    const unknownObl = resolveCanonicalBillingObligation({
      orderId: 'ord-1',
      currency: 'VND',
      obligationType: 'hack_type' as never,
      pricingSnapshotApproved: true,
      approvedOrderTotal: 100_000,
    });
    expect(unknownObl.valid).toBe(false);

    const fractionalObl = resolveCanonicalBillingObligation({
      orderId: 'ord-1',
      currency: 'VND',
      obligationType: 'initial_payment',
      pricingSnapshotApproved: true,
      approvedOrderTotal: 100_000.25,
    });
    expect(fractionalObl.valid).toBe(false);

    // commercialStatus === 'APPROVED' alone WITHOUT pricingSnapshotApproved or pricingSnapshotId must NOT pass!
    activeMockDb._store.set('orders/ord-nosnap', {
      orderId: 'ord-nosnap',
      ownerUid: 'cust-1',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 500_000,
      commercialStatus: 'APPROVED',
      status: 'CONFIRMED',
    });
    const noSnapRes = await paymentService.resolveOrderObligationsForActor(makeActor('cust-1'), 'ord-nosnap', 'mock');
    expect(noSnapRes.pricingSnapshotApproved).toBe(false);
    expect(noSnapRes.obligations).toHaveLength(0);

    // Invoice ownership validation rejects mismatched order/org/currency/scope/draft/zero
    const baseInv = {
      orderId: 'ord-1',
      organizationId: 'org-a',
      currency: 'VND',
      financialScope: 'MOCK',
      status: 'ISSUED',
      amountRemaining: 200_000,
    };
    expect(
      validateInvoiceObligationOwnership({
        invoice: baseInv,
        expectedOrderId: 'ord-1',
        expectedOrganizationId: 'org-a',
        expectedCurrency: 'VND',
        expectedScope: 'MOCK',
      }).valid
    ).toBe(true);
    expect(
      validateInvoiceObligationOwnership({
        invoice: { ...baseInv, organizationId: 'org-b' },
        expectedOrderId: 'ord-1',
        expectedOrganizationId: 'org-a',
        expectedCurrency: 'VND',
        expectedScope: 'MOCK',
      }).valid
    ).toBe(false);
    expect(
      validateInvoiceObligationOwnership({
        invoice: { ...baseInv, financialScope: 'SANDBOX' },
        expectedOrderId: 'ord-1',
        expectedOrganizationId: 'org-a',
        expectedCurrency: 'VND',
        expectedScope: 'MOCK',
      }).valid
    ).toBe(false);
    expect(
      validateInvoiceObligationOwnership({
        invoice: { ...baseInv, amountRemaining: 200_000.5 },
        expectedOrderId: 'ord-1',
        expectedOrganizationId: 'org-a',
        expectedCurrency: 'VND',
        expectedScope: 'MOCK',
      }).valid
    ).toBe(false);
  });

  // F10–F13: Concurrent Atomic Obligation Reservation (Different Idempotency Keys, Same Obligation)
  it('F10–F13: prevents concurrent double-reservation across different idempotency keys & releases cleanly on cancel', async () => {
    activeMockDb._store.set('orders/ord-race', {
      orderId: 'ord-race',
      ownerUid: 'cust-1',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 750_000,
      pricingSnapshotApproved: true,
      pricingSnapshotId: 'ps-race',
      status: 'CONFIRMED',
    });

    const actor = makeActor('cust-1');
    const [r1, r2] = await Promise.allSettled([
      paymentService.createServerPaymentIntent(
        actor,
        { orderId: 'ord-race', providerId: 'PAYOS', environment: 'mock', idempotencyKey: 'key_alpha_123456' },
        'corr-1'
      ),
      paymentService.createServerPaymentIntent(
        actor,
        { orderId: 'ord-race', providerId: 'PAYOS', environment: 'mock', idempotencyKey: 'key_beta_654321' },
        'corr-2'
      ),
    ]);

    const fulfilled = [r1, r2].filter((x) => x.status === 'fulfilled');
    const rejected = [r1, r2].filter((x) => x.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(String((rejected[0] as PromiseRejectedResult).reason?.code)).toBe('DUPLICATE_ACTIVE_INTENT');

    // Client-supplied isPilot/financialScope rejected
    await expect(
      paymentService.createServerPaymentIntent(
        actor,
        { orderId: 'ord-race', providerId: 'PAYOS', environment: 'mock', idempotencyKey: 'key_gamma_999', isPilot: true },
        'corr-3'
      )
    ).rejects.toThrow(/isPilot|financialScope/);

    // Cancel releases reservation so a new intent can be created cleanly
    const createdIntentId = (fulfilled[0] as PromiseFulfilledResult<{ intent: { paymentIntentId: string } }>).value.intent.paymentIntentId;
    await paymentService.cancelPaymentIntent(actor, createdIntentId, 'Customer retry', 'corr-cancel');
    const retry = await paymentService.createServerPaymentIntent(
      actor,
      { orderId: 'ord-race', providerId: 'PAYOS', environment: 'mock', idempotencyKey: 'key_retry_777888' },
      'corr-retry'
    );
    expect(retry.intent.paymentIntentId).toBeTruthy();
  });

  // F14–F19: Strict Read-Before-Write Webhook Atomic Posting + Deterministic Posting IDs + Duplicate Safety
  it('F14–F19: executes webhook posting with strict Firestore read-before-write order & deterministic IDs (no duplicates)', async () => {
    process.env.PAYOS_CLIENT_ID = 'mock_client_id';
    process.env.PAYOS_API_KEY = 'mock_api_key';
    process.env.PAYOS_CHECKSUM_KEY = 'payos_checksum_key_32_bytes_secret_value';

    activeMockDb._store.set('orders/ord-wh', {
      orderId: 'ord-wh',
      ownerUid: 'cust-1',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 300_000,
      pricingSnapshotApproved: true,
      pricingSnapshotId: 'ps-wh',
      status: 'CONFIRMED',
      partnerUid: 'partner-1',
      commissionRatePercent: 10,
      partnerMembershipActive: true,
      commissionRuleApproved: true,
      supplierId: 'sup-1',
      platformFeePercent: 10,
    });
    activeMockDb._store.set('receivables/rec_MOCK_ord-wh', {
      receivableId: 'rec_MOCK_ord-wh',
      organizationId: 'org-a',
      currency: 'VND',
      amountRemaining: 300_000,
      amountReceived: 0,
      status: 'OPEN',
    });

    const created = await paymentService.createServerPaymentIntent(
      makeActor('cust-1'),
      { orderId: 'ord-wh', providerId: 'PAYOS', environment: 'mock', idempotencyKey: 'key_webhook_12345' },
      'corr-wh'
    );

    const payloadData = {
      orderCode: created.intent.providerOrderCode,
      amount: 300_000,
      description: `NEXO ${created.intent.merchantReference}`,
      accountNumber: '0123456789',
      reference: 'FT20261224001',
      transactionDateTime: '2026-12-24 10:00:00',
      currency: 'VND',
      paymentLinkId: created.intent.providerPaymentLinkId || 'link_1',
      code: '00',
      desc: 'success',
    };
    const sig = computePayOsSignature(payloadData, process.env.PAYOS_CHECKSUM_KEY);
    const bodyStr = JSON.stringify({ code: '00', desc: 'success', data: payloadData, signature: sig });

    // Would throw FIRESTORE_TX_ERROR if ANY tx.get() occurred after tx.set()/tx.update()!
    const whRes = await paymentService.processVerifiedPaymentWebhook({
      expectedProvider: 'PAYOS',
      rawBody: bodyStr,
      signatureHeader: sig,
      timestampHeader: new Date().toISOString(),
      idempotencyKey: null,
      environment: 'mock',
      correlationId: 'corr-wh-1',
    });
    expect(whRes.accepted).toBe(true);
    expect(whRes.outcome).toBe('PAID');

    // Verify deterministic posting IDs exist and replay is deduplicated cleanly
    const ids = buildDeterministicPostingIds({
      financialScope: 'MOCK',
      providerId: 'PAYOS',
      merchantAccountId: created.intent.merchantAccountId,
      paymentIntentId: created.intent.paymentIntentId,
      providerTransactionIdentity: 'FT20261224001',
    });
    expect(activeMockDb._store.has(`paymentTransactions/${ids.transactionId}`)).toBe(true);
    expect(activeMockDb._store.has(`paymentAllocations/${ids.allocationId}`)).toBe(true);
    expect(activeMockDb._store.has(`financialJournalEntries/${ids.journalId}`)).toBe(true);
    expect(activeMockDb._store.has(`commissions/${ids.commissionId}`)).toBe(true);
    expect(activeMockDb._store.has(`supplierPayables/${ids.supplierPayableId}`)).toBe(true);

    // Reservation marked SETTLED
    const resDoc = activeMockDb._store.get(
      `obligationReservations/${buildObligationReservationDocId('MOCK', created.intent.obligationId)}`
    );
    expect(resDoc?.status).toBe('SETTLED');

    // Replay returns duplicate: true with ZERO duplicate records
    const replay = await paymentService.processVerifiedPaymentWebhook({
      expectedProvider: 'PAYOS',
      rawBody: bodyStr,
      signatureHeader: sig,
      timestampHeader: new Date().toISOString(),
      idempotencyKey: null,
      environment: 'mock',
      correlationId: 'corr-wh-2',
    });
    expect(replay.duplicate).toBe(true);

    // Missing currency on non-PayOS webhook fails closed
    await expect(
      paymentService.processVerifiedPaymentWebhook({
        expectedProvider: 'BANK_TRANSFER',
        rawBody: JSON.stringify({ merchantReference: created.intent.merchantReference, amount: 1000, paid: true }),
        signatureHeader: 'sha256=' + '0'.repeat(64),
        timestampHeader: new Date().toISOString(),
        idempotencyKey: 'evt_missing_curr_1',
        environment: 'mock',
        correlationId: 'corr-wh-3',
      })
    ).rejects.toThrow();
  });

  // F20–F25: Refund Concurrency, Evidence Integrity & Full Reversal Posting
  it('F20–F25: enforces fresh refundable balance, linked verified evidence, maker-checker & atomic reversal posting', async () => {
    expect(
      computeFreshRefundableBalance({
        verifiedOriginalPaidAmount: 500_000,
        confirmedRefundedAmount: 200_000,
        pendingApprovedReservations: 200_000,
        currency: 'VND',
      }).refundableBalance
    ).toBe(100_000);

    expect(
      validateEvidenceVerification({
        evidenceStatus: 'SUBMITTED',
        linkedSourceType: 'BANK_STATEMENT_TX',
        linkedSourceExists: true,
        alreadyConsumed: false,
        submittedByUid: 'fin-1',
        verifierUid: 'fin-2',
        expectedRefundId: 'ref-1',
        evidenceRefundId: 'ref-1',
        expectedAmount: 100_000,
        evidenceAmount: 100_000,
        expectedCurrency: 'VND',
        evidenceCurrency: 'VND',
      }).valid
    ).toBe(false);

    expect(
      validateEvidenceVerification({
        evidenceStatus: 'VERIFIED',
        linkedSourceType: 'BANK_STATEMENT_TX',
        linkedSourceExists: true,
        alreadyConsumed: false,
        submittedByUid: 'fin-1',
        verifierUid: 'fin-1',
        expectedRefundId: 'ref-1',
        evidenceRefundId: 'ref-1',
        expectedAmount: 100_000,
        evidenceAmount: 100_000,
        expectedCurrency: 'VND',
        evidenceCurrency: 'VND',
      }).reason
    ).toContain('MAKER_CHECKER_REQUIRED');

    expect(
      validateRefundDecision({
        currentStatus: 'APPROVED',
        nextStatus: 'CONFIRMED',
        requestedByUid: 'cust-1',
        actorUid: 'fin-2',
        refundAmount: 100_000,
        verifiedPaidAmount: 500_000,
        alreadyRefundedAmount: 0,
        pendingReservedAmount: 450_000,
        currency: 'VND',
        hasVerifiedEvidence: true,
        evidenceSubmittedByUid: 'fin-1',
      }).allowed
    ).toBe(false);

    // End-to-end transactional refund reversal with strict read-before-write fake
    activeMockDb._store.set('orders/ord-ref', {
      orderId: 'ord-ref',
      ownerUid: 'cust-1',
      organizationId: 'org-a',
      currency: 'VND',
      approvedTotal: 400_000,
      verifiedPaidAmount_MOCK: 400_000,
      partnerUid: 'p1',
      commissionRatePercent: 10,
      commissionAccruedAmount: 40_000,
      partnerMembershipActive: true,
      commissionRuleApproved: true,
      supplierId: 'sup-1',
      platformFeePercent: 10,
    });
    activeMockDb._store.set('paymentIntents/pi-ref', {
      paymentIntentId: 'pi-ref',
      orderId: 'ord-ref',
      customerId: 'cust-1',
      organizationId: 'org-a',
      providerId: 'PAYOS',
      merchantAccountId: 'mock_payos_default',
      environment: 'mock',
      financialScope: 'MOCK',
      obligationId: 'obl_initial_payment_ord-ref',
      invoiceId: null,
      amount: 400_000,
      amountPaid: 400_000,
      amountRemaining: 0,
      amountRefunded: 0,
      currency: 'VND',
      paymentStatus: 'PAID',
      isPilot: false,
    });
    activeMockDb._store.set('bankStatementTransactions/bstx-rev-1', {
      bankTxId: 'bstx-rev-1',
      amount: 200_000,
      currency: 'VND',
    });

    const req = await paymentService.createRefundRequest(
      makeActor('cust-1'),
      { paymentIntentId: 'pi-ref', amount: 200_000, reason: 'Partial cancel' },
      'corr-ref-1'
    );
    const finMaker = makeActor('fin-maker', 'super_admin', 'org-a', 'org_owner');
    const finChecker = makeActor('fin-checker', 'super_admin', 'org-a', 'org_owner');

    await paymentService.approveRefundRequest(
      finMaker,
      { refundId: req.refundId, nextStatus: 'APPROVED' },
      'corr-ref-2'
    );

    const evidence = await paymentService.recordVerifiedRefundEvidence(
      finMaker,
      {
        refundId: req.refundId,
        bankReference: 'BANK-REF-001',
        linkedSourceType: 'BANK_STATEMENT_TX',
        linkedSourceId: 'bstx-rev-1',
        verifyImmediately: true,
      },
      'corr-ref-3'
    );

    // Same user who submitted evidence CANNOT confirm alone!
    await expect(
      paymentService.approveRefundRequest(
        finMaker,
        { refundId: req.refundId, nextStatus: 'CONFIRMED', evidenceId: evidence.evidenceId },
        'corr-ref-self'
      )
    ).rejects.toThrow(/MAKER_CHECKER_REQUIRED/);

    // Independent checker confirms → executes full atomic read-before-write reversal!
    const confirmed = await paymentService.approveRefundRequest(
      finChecker,
      { refundId: req.refundId, nextStatus: 'CONFIRMED', evidenceId: evidence.evidenceId },
      'corr-ref-4'
    );
    expect(confirmed.status).toBe('CONFIRMED');
    expect(activeMockDb._store.get(`refundEvidence/${evidence.evidenceId}`)?.status).toBe('CONSUMED');
    expect(activeMockDb._store.get('paymentIntents/pi-ref')?.paymentStatus).toBe('PARTIALLY_REFUNDED');
    expect(activeMockDb._store.get('paymentIntents/pi-ref')?.amountRefunded).toBe(200_000);
  });

  // F26–F28: Reconciliation Integrity (read-before-write, no overwrite, maker != checker)
  it('F26–F28: enforces reconciliation maker-checker, scope/currency matching & prevents overwriting approved bank txs', async () => {
    activeMockDb._store.set('paymentIntents/pi-rec', {
      paymentIntentId: 'pi-rec',
      orderId: 'ord-rec',
      organizationId: 'org-a',
      merchantAccountId: 'mock_payos_default',
      environment: 'mock',
      financialScope: 'MOCK',
      amount: 150_000,
      amountPaid: 150_000,
      currency: 'VND',
      paymentStatus: 'PAID',
      reconciled: false,
    });
    activeMockDb._store.set('reconciliationBatches/batch-1', {
      batchId: 'batch-1',
      organizationId: 'org-a',
      environment: 'mock',
      financialScope: 'MOCK',
      createdByUid: 'rec-maker',
      status: 'PENDING_APPROVAL',
      matchedItems: [{ bankTxId: 'BTX-100', paymentIntentId: 'pi-rec', amount: 150_000, currency: 'VND' }],
    });

    const checker = makeActor('rec-checker', 'super_admin', 'org-a', 'org_owner');
    const maker = makeActor('rec-maker', 'super_admin', 'org-a', 'org_owner');

    await expect(
      paymentService.approveReconciliationBatch(maker, { batchId: 'batch-1' }, 'c-rec-self')
    ).rejects.toThrow(/Maker-Checker/);

    const approved = await paymentService.approveReconciliationBatch(checker, { batchId: 'batch-1' }, 'c-rec-ok');
    expect(approved.status).toBe('APPROVED');
    expect(activeMockDb._store.get('paymentIntents/pi-rec')?.reconciled).toBe(true);

    // Second batch reusing already approved bank tx ID must FAIL!
    activeMockDb._store.set('reconciliationBatches/batch-2', {
      batchId: 'batch-2',
      organizationId: 'org-a',
      environment: 'mock',
      financialScope: 'MOCK',
      createdByUid: 'rec-maker',
      status: 'PENDING_APPROVAL',
      matchedItems: [{ bankTxId: 'BTX-100', paymentIntentId: 'pi-rec', amount: 150_000, currency: 'VND' }],
    });
    await expect(
      paymentService.approveReconciliationBatch(checker, { batchId: 'batch-2' }, 'c-rec-dup')
    ).rejects.toThrow(/đã được phê duyệt/);
  });

  // F29–F31: Canonical KPI Accuracy & Provider Readiness Policy
  it('F29–F31: computes KPIs from canonical sources only (returns null if unavailable) & invalidates provider verification on config change', () => {
    const emptyKpi = aggregateCanonicalFinanceKpis({
      currency: 'VND',
      orders: null,
      billingDocuments: null,
      paymentTransactions: null,
      receivables: null,
      confirmedRefunds: null,
      commissions: null,
      supplierPayables: null,
    });
    expect(emptyKpi.totalBilled).toBeNull();
    expect(emptyKpi.verifiedCashCollected).toBeNull();
    expect(emptyKpi.netCollectedCash).toBeNull();

    const liveKpi = aggregateCanonicalFinanceKpis({
      currency: 'VND',
      orders: [
        { orderId: 'o1', currency: 'VND', approvedTotal: 1_000_000, financialScope: 'LIVE' },
        { orderId: 'o2', currency: 'VND', approvedTotal: 999_999, financialScope: 'MOCK' },
        { orderId: 'o3', currency: 'USD', approvedTotal: 500, financialScope: 'LIVE' },
      ],
      billingDocuments: [
        { documentId: 'bd1', currency: 'VND', amount: 1_000_000, status: 'ISSUED', financialScope: 'LIVE' },
        { documentId: 'bd2', currency: 'VND', amount: 250_000, status: 'DRAFT', financialScope: 'LIVE' },
      ],
      paymentTransactions: [
        { transactionId: 't1', currency: 'VND', amount: 600_000, status: 'VERIFIED_WEBHOOK', reconciled: true, financialScope: 'LIVE' },
        { transactionId: 't2', currency: 'VND', amount: 500_000, status: 'VERIFIED_WEBHOOK', financialScope: 'SANDBOX' },
      ],
      receivables: null,
      confirmedRefunds: [{ refundId: 'r1', currency: 'VND', amount: 100_000, financialScope: 'LIVE' }],
      commissions: [{ currency: 'VND', amount: 60_000, financialScope: 'LIVE' }, { currency: 'VND', amount: 10_000, reversal: true, financialScope: 'LIVE' }],
      supplierPayables: [{ currency: 'VND', amount: 400_000, financialScope: 'LIVE' }],
    });
    expect(liveKpi.grossOrderValue).toBe(1_000_000);
    expect(liveKpi.totalBilled).toBe(1_000_000);
    expect(liveKpi.verifiedCashCollected).toBe(600_000);
    expect(liveKpi.netCollectedCash).toBe(500_000);
    expect(liveKpi.netCommissionAccrual).toBe(50_000);
    expect(liveKpi.reconciliationCompletionRate).toBe(100);

    // Provider readiness policy invalidates when configVersion changes
    expect(
      validateProviderReadinessPolicy({
        providerId: 'PAYOS',
        environment: 'live',
        merchantAccountId: 'm1',
        currentConfigVersion: 'v2',
        record: {
          verificationId: 'v-1',
          providerId: 'PAYOS',
          merchantAccountId: 'm1',
          environment: 'live',
          verificationType: 'END_TO_END',
          verificationStatus: 'VERIFIED',
          verifiedAt: '2026-12-24T00:00:00Z',
          verifiedBy: 'owner',
          testReference: 'REF-1',
          configurationVersion: 'v1',
        },
      }).reason
    ).toBe('INVALIDATED_BY_CONFIG_CHANGE');

    expect(
      isMethodEligibleForCheckout({
        providerId: 'PAYOS',
        status: 'LIVE_VERIFIED',
        currency: 'VND',
        environment: 'live',
        flags: {
          PAYMENT_ENABLED: true,
          LIVE_PAYMENT_ENABLED: true,
          PAYMENT_SANDBOX_ENABLED: false,
          AUTO_REFUND_ENABLED: false,
          REAL_PAYOUT_ENABLED: false,
          AUTO_SETTLEMENT_ENABLED: false,
        },
        providerVerificationValid: false,
      })
    ).toBe(false);
  });

  // F32–F34 & J01–J20: Version, Policy Locks, API Budget <= 12, Draft Rules Coverage, Pilot Cleanup Dry-Run
  it('F32–F34 & J01–J20: preserves V3.9.7 locks, noindex/nofollow, API <= 12, DRAFT rules & pilot cleanup dry-run', async () => {
    expect(PAYMENT_PLATFORM_VERSION).toBe('V3.9.9');
    expect(CLIENT_ENV.version).toBe('V3.9.9');
    expect(getPublicRuntimeConfig().version).toBe('V3.9.9');

    delete process.env.PAYMENT_SANDBOX_ENABLED;
    const flags = getServerPaymentFeatureFlags();
    expect(flags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(flags.PAYMENT_ENABLED).toBe(false);
    expect(flags.PAYMENT_SANDBOX_ENABLED).toBe(false);
    expect(flags.AUTO_REFUND_ENABLED).toBe(false);
    expect(flags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(flags.AUTO_SETTLEMENT_ENABLED).toBe(false);

    const draftRules = fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');
    for (const col of [
      'obligationReservations',
      'providerVerifications',
      'refundTransactions',
      'reconciliationRecords',
      'pilotParticipants',
    ]) {
      expect(draftRules).toContain(`match /${col}/`);
    }

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');

    const apiFiles = fs
      .readdirSync(path.resolve(process.cwd(), 'api'))
      .filter((f) => /\.(ts|js|mjs|cjs)$/.test(f));
    expect(apiFiles.length).toBeLessThanOrEqual(12);

    const dryRun = await paymentService.dryRunPilotDataCleanup(makeActor('admin-1', 'super_admin', 'org-a', 'org_owner'));
    expect(dryRun.dryRun).toBe(true);
    expect(dryRun.deletedCount).toBe(0);
  });
});
