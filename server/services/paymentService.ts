import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import {
  canTransitionPaymentStatus,
  ECOSYSTEM_PAYMENT_APPS,
  isValidMinorUnitAmount,
  PAYMENT_PROVIDER_MAP,
  type PaymentAutomationEvent,
  type PaymentEnvironmentMode,
  type PaymentProviderId,
  type PaymentStatus,
  type RefundStatus,
} from '../../src/data/paymentCore.js';
import { getServerPaymentFeatureFlags } from '../envConfig.js';
import type { AuthenticatedActor } from '../lib/auth.js';
import {
  assertActiveAuthenticatedActor,
  assertResourceAccess,
  hasOrgPermission,
  isGlobalAdminActor,
  resolveScopedOrganizationId,
} from '../lib/authorization.js';
import { AppError } from '../lib/errors.js';
import { getAdminDb } from '../lib/firebaseAdmin.js';
import { hasPermission } from '../lib/permissions.js';
import {
  buildNamespacedWebhookKey,
  claimWebhookIdempotency,
  updateWebhookExecutionState,
  verifyWebhookSignatureAndEnvelope,
} from '../lib/webhookSecurity.js';
import {
  aggregateFinanceKpisByCurrency,
  buildBalancedJournalEntry,
  computeReceivableAging,
  dryRunBankReconciliationCsv,
  validateCorporateCreditUsage,
  validateRefundDecision,
  type FinanceKpiRecord,
  type ReceivableItem,
} from './financeEngine.js';
import {
  getPaymentProviderAdapter,
  listSafeProviderDescriptors,
  redactPaymentSecrets,
} from './paymentProviders.js';

export interface PaymentIntentRecord {
  paymentIntentId: string;
  organizationId: string | null;
  customerId: string;
  orderId: string;
  invoiceId: string | null;
  providerId: PaymentProviderId;
  environment: PaymentEnvironmentMode;
  amount: number;
  currency: string;
  amountPaid: number;
  amountRemaining: number;
  amountRefunded: number;
  merchantReference: string;
  providerReference: string | null;
  idempotencyKey: string;
  paymentStatus: PaymentStatus;
  checkoutUrl: string | null;
  qrPayload: string | null;
  isPilot: boolean;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  correlationId: string;
}

function getDb(): Firestore {
  const db = getAdminDb();
  if (!db) {
    throw new AppError(
      503,
      'SERVER_DB_NOT_CONFIGURED',
      'Máy chủ chưa cấu hình thông tin xác thực Firebase Admin để ghi/đọc dữ liệu thanh toán.'
    );
  }
  return db;
}

function assertPaymentPermission(actor: AuthenticatedActor, perm: Parameters<typeof hasPermission>[1], orgId?: string | null) {
  assertActiveAuthenticatedActor(actor);
  if (isGlobalAdminActor(actor)) return;
  if (orgId && hasOrgPermission(actor, orgId, perm)) return;
  if (!orgId && hasPermission(actor.role, perm)) return;
  throw new AppError(403, 'FORBIDDEN', `Thiếu quyền tài chính bắt buộc (${perm}).`);
}

function checkPaymentFeatureGate(mode: PaymentEnvironmentMode, providerId: PaymentProviderId): void {
  const flags = getServerPaymentFeatureFlags();
  // Corporate credit and manual bank transfer workflows respect PAYMENT_ENABLED or sandbox mode
  if (mode === 'live' && !flags.LIVE_PAYMENT_ENABLED) {
    throw new AppError(
      403,
      'PAYMENT_DISABLED',
      'Thanh toán LIVE đang bị khóa (LIVE_PAYMENT_ENABLED=false / Pre-Commercial Mode).'
    );
  }
  if (!flags.PAYMENT_ENABLED && !flags.PAYMENT_SANDBOX_ENABLED) {
    if (providerId !== 'BANK_TRANSFER' && providerId !== 'VIETQR' && providerId !== 'CORPORATE_CREDIT') {
      throw new AppError(
        403,
        'PAYMENT_DISABLED',
        'Cổng thanh toán trực tuyến chưa được kích hoạt (PAYMENT_ENABLED=false).'
      );
    }
  }
  if (mode === 'sandbox' && !flags.PAYMENT_SANDBOX_ENABLED) {
    throw new AppError(
      403,
      'PAYMENT_SANDBOX_DISABLED',
      'Chế độ Sandbox đang tắt (PAYMENT_SANDBOX_ENABLED=false).'
    );
  }
}

async function emitPaymentOutboxEvent(
  db: Firestore,
  event: PaymentAutomationEvent,
  correlationId: string,
  payload: Record<string, unknown>,
  tx?: FirebaseFirestore.Transaction
) {
  const eventId = `payevt_${crypto.randomBytes(10).toString('hex')}`;
  const docRef = db.collection('automationEvents').doc(eventId);
  const record = {
    eventId,
    eventType: event,
    domain: 'payment',
    correlationId,
    status: 'PENDING',
    attempts: 0,
    maxAttempts: 3,
    payload: redactPaymentSecrets(payload),
    externalNotificationSent: false,
    createdAt: new Date().toISOString(),
  };
  if (tx) tx.set(docRef, record);
  else await docRef.set(record);
}

async function appendFinancialAuditLog(
  db: Firestore,
  params: {
    actorUid: string;
    action: string;
    entityType: string;
    entityId: string;
    organizationId?: string | null;
    correlationId: string;
    detail: Record<string, unknown>;
  },
  tx?: FirebaseFirestore.Transaction
) {
  const id = `faud_${crypto.randomBytes(10).toString('hex')}`;
  const ref = db.collection('financialAuditLogs').doc(id);
  const record = {
    auditId: id,
    actorUid: params.actorUid,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    organizationId: params.organizationId ?? null,
    correlationId: params.correlationId,
    detail: redactPaymentSecrets(params.detail),
    createdAt: new Date().toISOString(),
  };
  if (tx) tx.set(ref, record);
  else await ref.set(record);
}

/**
 * Pure intent validation helper (used by server workflow + unit tests T01-T05, T32, T33).
 * Never trusts client-submitted amount/discount/tax/total.
 */
export function buildValidatedPaymentIntentRecord(params: {
  actorUid: string;
  organizationId: string | null;
  orderId: string;
  invoiceId?: string | null;
  providerId: string;
  environment: PaymentEnvironmentMode;
  canonicalOrderAmount: number;
  canonicalCurrency: string;
  canonicalPriceApproved: boolean;
  idempotencyKey: string;
  correlationId?: string;
  ttlMinutes?: number;
  isPilot?: boolean;
  clientSuppliedAmount?: unknown;
  nowMs?: number;
}): PaymentIntentRecord {
  if (params.clientSuppliedAmount !== undefined) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Không chấp nhận số tiền thanh toán gửi từ trình khách. Số tiền phải do máy chủ tính từ đơn hàng đã duyệt.'
    );
  }
  if (!params.canonicalPriceApproved) {
    throw new AppError(400, 'PRICE_NOT_APPROVED', 'Đơn hàng chưa có giá được phê duyệt chính thức.');
  }
  const currency = (params.canonicalCurrency || '').trim().toUpperCase();
  if (!isValidMinorUnitAmount(params.canonicalOrderAmount, currency, false)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Số tiền đơn hàng không hợp lệ theo đơn vị nhỏ nhất của tiền tệ.');
  }
  const providerId = (params.providerId || '').trim().toUpperCase() as PaymentProviderId;
  if (!PAYMENT_PROVIDER_MAP[providerId]) {
    throw new AppError(400, 'INVALID_PROVIDER', `Nhà cung cấp thanh toán không hợp lệ: ${params.providerId}`);
  }
  const supportedCurrencies = PAYMENT_PROVIDER_MAP[providerId].capabilities.supportedCurrencies;
  if (!supportedCurrencies.includes(currency)) {
    throw new AppError(400, 'UNSUPPORTED_CURRENCY', `Cổng ${providerId} không hỗ trợ tiền tệ ${currency}.`);
  }
  const idem = (params.idempotencyKey || '').trim();
  if (idem.length < 8 || idem.length > 128) {
    throw new AppError(400, 'VALIDATION_ERROR', 'idempotencyKey phải từ 8 đến 128 ký tự.');
  }
  const nowMs = params.nowMs ?? Date.now();
  const ttlMs = Math.max(5, Math.min(24 * 60, params.ttlMinutes ?? 30)) * 60_000;
  const nowIso = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + ttlMs).toISOString();
  const hashSuffix = crypto.createHash('sha256').update(`${providerId}::${idem}`).digest('hex').slice(0, 12).toUpperCase();
  const paymentIntentId = `pi_${hashSuffix}`;

  return {
    paymentIntentId,
    organizationId: params.organizationId,
    customerId: params.actorUid,
    orderId: params.orderId,
    invoiceId: params.invoiceId ?? null,
    providerId,
    environment: params.environment,
    amount: params.canonicalOrderAmount,
    currency,
    amountPaid: 0,
    amountRemaining: params.canonicalOrderAmount,
    amountRefunded: 0,
    merchantReference: `NXO-${hashSuffix}`,
    providerReference: null,
    idempotencyKey: idem,
    paymentStatus: 'CREATED',
    checkoutUrl: null,
    qrPayload: null,
    isPilot: Boolean(params.isPilot),
    expiresAt,
    createdAt: nowIso,
    updatedAt: nowIso,
    correlationId: params.correlationId || `corr_${crypto.randomBytes(6).toString('hex')}`,
  };
}

export async function createServerPaymentIntent(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  assertActiveAuthenticatedActor(actor);
  const environment: PaymentEnvironmentMode = body.environment === 'live' ? 'live' : 'sandbox';
  const providerId = String(body.providerId || '').trim().toUpperCase() as PaymentProviderId;
  checkPaymentFeatureGate(environment, providerId);

  if (body.amount !== undefined || body.total !== undefined || body.discount !== undefined) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Không được gửi amount, total hoặc discount từ trình khách.'
    );
  }
  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  if (!orderId || !idempotencyKey) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu orderId hoặc idempotencyKey.');
  }

  const db = getDb();
  const orderSnap = await db.collection('orders').doc(orderId).get();
  if (!orderSnap.exists) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
  }
  const order = orderSnap.data() || {};
  assertResourceAccess(actor, {
    ownerUid: typeof order.ownerUid === 'string' ? order.ownerUid : null,
    organizationId: typeof order.organizationId === 'string' ? order.organizationId : null,
  }, { allowOwner: true, readAllPermission: 'PAYMENT_CREATE' });

  const canonicalAmount = Math.round(Number(order.totalFirstPayment || 0));
  const canonicalCurrency = String(order.currency || '').trim().toUpperCase();
  const priceApproved = Boolean(order.priceApproved || order.pricingSnapshots?.length);
  const orgId = typeof order.organizationId === 'string' ? order.organizationId : null;

  const intent = buildValidatedPaymentIntentRecord({
    actorUid: actor.uid,
    organizationId: orgId,
    orderId,
    invoiceId: typeof body.invoiceId === 'string' ? body.invoiceId.trim() : null,
    providerId,
    environment,
    canonicalOrderAmount: canonicalAmount,
    canonicalCurrency,
    canonicalPriceApproved: priceApproved,
    idempotencyKey,
    correlationId,
    isPilot: Boolean(order.isPilot || order.dataScope === 'pilot'),
  });

  const adapter = getPaymentProviderAdapter(providerId);
  const docRef = db.collection('paymentIntents').doc(intent.paymentIntentId);
  const idemRef = db.collection('idempotencyKeys').doc(`pi_${buildNamespacedWebhookKey(providerId, idempotencyKey)}`);

  const persisted = await db.runTransaction(async (tx) => {
    const existingIdem = await tx.get(idemRef);
    if (existingIdem.exists) {
      const existingId = String(existingIdem.data()?.paymentIntentId || '');
      const existingDoc = existingId ? await tx.get(db.collection('paymentIntents').doc(existingId)) : null;
      if (existingDoc?.exists) {
        return { intent: existingDoc.data() as PaymentIntentRecord, deduplicated: true };
      }
    }
    tx.set(idemRef, {
      paymentIntentId: intent.paymentIntentId,
      providerId,
      createdAt: intent.createdAt,
    });
    tx.set(docRef, intent);
    await emitPaymentOutboxEvent(db, 'PAYMENT_CREATED', correlationId, {
      paymentIntentId: intent.paymentIntentId,
      orderId,
      providerId,
      amount: intent.amount,
      currency: intent.currency,
      environment,
    }, tx);
    await appendFinancialAuditLog(db, {
      actorUid: actor.uid,
      action: 'PAYMENT_INTENT_CREATED',
      entityType: 'paymentIntent',
      entityId: intent.paymentIntentId,
      organizationId: orgId,
      correlationId,
      detail: { orderId, providerId, amount: intent.amount, currency: intent.currency, environment },
    }, tx);
    return { intent, deduplicated: false };
  });

  if (persisted.deduplicated) {
    return { ...persisted, adapterStatus: adapter.getStatus() };
  }

  // Only invoke provider adapter if configured (never fake success!)
  const providerResult = await adapter.createPayment({
    paymentIntentId: intent.paymentIntentId,
    orderCode: Number(BigInt('0x' + intent.paymentIntentId.slice(3, 13)) % 9000000000n) + 100000000,
    merchantReference: intent.merchantReference,
    amount: intent.amount,
    currency: intent.currency,
    description: `NEXO ${intent.merchantReference}`,
    returnUrl: 'https://nexoone.asia/account/billing',
    cancelUrl: 'https://nexoone.asia/account/billing',
    environment,
    expiresAtIso: intent.expiresAt,
  });

  if (providerResult.accepted) {
    const nextStatus: PaymentStatus = canTransitionPaymentStatus(intent.paymentStatus, 'PENDING')
      ? 'PENDING'
      : intent.paymentStatus;
    const updated: PaymentIntentRecord = {
      ...intent,
      providerReference: providerResult.providerReference,
      checkoutUrl: providerResult.checkoutUrl,
      qrPayload: providerResult.qrPayload,
      paymentStatus: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    await docRef.update({
      providerReference: updated.providerReference,
      checkoutUrl: updated.checkoutUrl,
      qrPayload: updated.qrPayload,
      paymentStatus: updated.paymentStatus,
      updatedAt: updated.updatedAt,
    });
    return { intent: updated, deduplicated: false, instructionNote: providerResult.instructionNote };
  }

  return {
    intent: persisted.intent,
    deduplicated: false,
    providerStatus: providerResult.status,
    instructionNote: providerResult.instructionNote,
  };
}

export async function processVerifiedPaymentWebhook(params: {
  expectedProvider: string;
  headerProvider?: string | null;
  rawBody: string | Buffer;
  signatureHeader: string | null | undefined;
  timestampHeader: string | null | undefined;
  idempotencyKey: string | null | undefined;
  merchantId?: string | null;
  environment: PaymentEnvironmentMode;
  correlationId: string;
}) {
  const providerId = (params.expectedProvider || '').trim().toUpperCase() as PaymentProviderId;
  if (!PAYMENT_PROVIDER_MAP[providerId]) {
    throw new AppError(400, 'INVALID_PROVIDER', 'Provider cấu hình trên route webhook không hợp lệ.');
  }
  const adapter = getPaymentProviderAdapter(providerId);
  let parsedBody: Record<string, unknown> = {};
  try {
    parsedBody = JSON.parse(typeof params.rawBody === 'string' ? params.rawBody : params.rawBody.toString('utf8')) as Record<string, unknown>;
  } catch {
    throw new AppError(400, 'INVALID_EVENT_PAYLOAD', 'Payload webhook không phải JSON hợp lệ.');
  }

  let verifiedMerchantRef = '';
  let verifiedProviderRef = '';
  let verifiedAmount = 0;
  let verifiedCurrency = '';
  let paid = false;

  if (providerId === 'PAYOS') {
    const res = adapter.verifyWebhook({
      rawBody: params.rawBody,
      payload: parsedBody,
      signature: params.signatureHeader || '',
      expectedMerchantId: params.merchantId,
      environment: params.environment,
    });
    if (!res.valid) {
      throw new AppError(401, res.code === 'OK' ? 'INVALID_SIGNATURE' : res.code, res.reason || 'Xác minh chữ ký payOS thất bại.');
    }
    verifiedMerchantRef = res.merchantReference || '';
    verifiedProviderRef = res.providerReference || '';
    verifiedAmount = res.amount || 0;
    verifiedCurrency = res.currency || 'VND';
    paid = Boolean(res.paid);
  } else {
    const envelope = verifyWebhookSignatureAndEnvelope({
      rawBody: params.rawBody,
      signatureHeader: params.signatureHeader,
      timestampHeader: params.timestampHeader,
      idempotencyKey: params.idempotencyKey,
      expectedProvider: providerId.toLowerCase(),
      provider: params.headerProvider,
      secret: process.env.WEBHOOK_SIGNING_SECRET || '',
    });
    if (!envelope.valid) {
      throw new AppError(401, envelope.code === 'OK' ? 'INVALID_SIGNATURE' : envelope.code, envelope.reason || 'Xác minh webhook thất bại.');
    }
    verifiedMerchantRef = String(parsedBody.merchantReference || '');
    verifiedProviderRef = String(parsedBody.providerReference || envelope.signedEventId || '');
    verifiedAmount = Number(parsedBody.amount || 0);
    verifiedCurrency = String(parsedBody.currency || '').toUpperCase();
    paid = parsedBody.paid === true;
  }

  const db = getDb();
  const idemKey = params.idempotencyKey || `${providerId}-${verifiedProviderRef}`;
  const claim = await claimWebhookIdempotency(db, {
    idempotencyKey: idemKey,
    eventType: 'payment.webhook',
    provider: providerId.toLowerCase(),
    correlationId: params.correlationId,
  });
  if (!claim.claimed) {
    return { accepted: false, duplicate: true, code: claim.code, state: claim.state };
  }

  try {
    const snap = await db
      .collection('paymentIntents')
      .where('merchantReference', '==', verifiedMerchantRef)
      .limit(1)
      .get();
    if (snap.empty) {
      await updateWebhookExecutionState(db, claim.docId, 'FAILED_FINAL', {
        errorMessage: 'UNKNOWN_PAYMENT_REFERENCE',
      });
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent tương ứng mã tham chiếu.');
    }
    const intentDoc = snap.docs[0];
    await db.runTransaction(async (tx) => {
      const fresh = await tx.get(intentDoc.ref);
      const intent = fresh.data() as PaymentIntentRecord;
      if (intent.environment !== params.environment) {
        throw new AppError(409, 'ENVIRONMENT_MISMATCH', 'Không chấp nhận webhook sandbox vào bản ghi live hoặc ngược lại.');
      }
      if (intent.currency.toUpperCase() !== verifiedCurrency.toUpperCase()) {
        throw new AppError(409, 'CURRENCY_MISMATCH', 'Tiền tệ webhook không khớp PaymentIntent.');
      }
      if (!Number.isSafeInteger(verifiedAmount) || verifiedAmount <= 0 || verifiedAmount > intent.amountRemaining) {
        throw new AppError(409, 'AMOUNT_MISMATCH', 'Số tiền webhook không hợp lệ hoặc vượt quá số dư cần thanh toán.');
      }
      const nextPaid = intent.amountPaid + (paid ? verifiedAmount : 0);
      const nextRemaining = Math.max(0, intent.amount - nextPaid);
      const targetStatus: PaymentStatus = paid
        ? nextRemaining === 0
          ? 'PAID'
          : 'PARTIALLY_PAID'
        : 'FAILED';
      if (!canTransitionPaymentStatus(intent.paymentStatus, targetStatus)) {
        return; // Out-of-order / duplicate safe no-op
      }
      const nowIso = new Date().toISOString();
      tx.update(intentDoc.ref, {
        amountPaid: nextPaid,
        amountRemaining: nextRemaining,
        providerReference: verifiedProviderRef || intent.providerReference,
        paymentStatus: targetStatus,
        updatedAt: nowIso,
      });
      if (paid) {
        const jId = `jrn_${crypto.randomBytes(8).toString('hex')}`;
        tx.set(
          db.collection('financialJournalEntries').doc(jId),
          buildBalancedJournalEntry({
            journalId: jId,
            entryType: 'PAYMENT_RECEIVED',
            organizationId: intent.organizationId,
            referenceId: intent.paymentIntentId,
            currency: intent.currency,
            description: `Verified webhook payment from ${providerId}`,
            isPilot: intent.isPilot,
            createdBy: `webhook:${providerId}`,
            lines: [
              { accountCode: '1121', accountName: 'Cash / Provider Clearing', debit: verifiedAmount, credit: 0, currency: intent.currency },
              { accountCode: '1310', accountName: 'Accounts Receivable', debit: 0, credit: verifiedAmount, currency: intent.currency },
            ],
          })
        );
      }
      await emitPaymentOutboxEvent(
        db,
        targetStatus === 'PAID'
          ? 'PAYMENT_CONFIRMED'
          : targetStatus === 'PARTIALLY_PAID'
            ? 'PARTIAL_PAYMENT_RECEIVED'
            : 'PAYMENT_FAILED',
        params.correlationId,
        { paymentIntentId: intent.paymentIntentId, orderId: intent.orderId, amount: verifiedAmount, currency: verifiedCurrency },
        tx
      );
      await appendFinancialAuditLog(
        db,
        {
          actorUid: `webhook:${providerId}`,
          action: 'PAYMENT_WEBHOOK_VERIFIED',
          entityType: 'paymentIntent',
          entityId: intent.paymentIntentId,
          organizationId: intent.organizationId,
          correlationId: params.correlationId,
          detail: { targetStatus, verifiedAmount, verifiedCurrency },
        },
        tx
      );
    });
    await updateWebhookExecutionState(db, claim.docId, 'SUCCEEDED');
    return { accepted: true, duplicate: false, providerId, merchantReference: verifiedMerchantRef };
  } catch (err) {
    await updateWebhookExecutionState(db, claim.docId, 'FAILED_FINAL', {
      errorMessage: err instanceof Error ? err.message : 'WEBHOOK_PROCESSING_FAILED',
    });
    throw err;
  }
}

export async function listPaymentIntentsForActor(actor: AuthenticatedActor, requestedOrgId?: string | null) {
  assertActiveAuthenticatedActor(actor);
  const scopedOrgId = resolveScopedOrganizationId(actor, requestedOrgId, { allowUnscopedPersonal: true });
  const db = getDb();
  let q = db.collection('paymentIntents').limit(50);
  if (!isGlobalAdminActor(actor)) {
    q = scopedOrgId
      ? db.collection('paymentIntents').where('organizationId', '==', scopedOrgId).limit(50)
      : db.collection('paymentIntents').where('customerId', '==', actor.uid).limit(50);
  } else if (scopedOrgId) {
    q = db.collection('paymentIntents').where('organizationId', '==', scopedOrgId).limit(50);
  }
  const snap = await q.get();
  return snap.docs.map((d) => d.data() as PaymentIntentRecord);
}

export async function runReconciliationCsvDryRun(
  actor: AuthenticatedActor,
  body: Record<string, unknown>
) {
  assertPaymentPermission(actor, 'PAYMENT_RECONCILE');
  const csvText = typeof body.csvText === 'string' ? body.csvText : '';
  const db = getDb();
  const [txSnap, intentSnap] = await Promise.all([
    db.collection('paymentTransactions').select('bankTxId').limit(500).get(),
    db.collection('paymentIntents').limit(500).get(),
  ]);
  const existingBankTxIds = new Set<string>(
    txSnap.docs.map((d) => String(d.data()?.bankTxId || '')).filter(Boolean)
  );
  const expectedPayments = intentSnap.docs.map((d) => {
    const data = d.data() as PaymentIntentRecord;
    return {
      paymentIntentId: data.paymentIntentId,
      merchantReference: data.merchantReference,
      amount: data.amountRemaining || data.amount,
      currency: data.currency,
      paymentStatus: data.paymentStatus,
    };
  });
  return dryRunBankReconciliationCsv({ csvText, existingBankTxIds, expectedPayments });
}

export async function approveRefundRequest(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  assertPaymentPermission(actor, 'REFUND_APPROVE');
  const refundId = typeof body.refundId === 'string' ? body.refundId.trim() : '';
  const nextStatus = String(body.nextStatus || 'APPROVED').trim().toUpperCase() as RefundStatus;
  if (!refundId) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu refundId.');

  const flags = getServerPaymentFeatureFlags();
  if (nextStatus === 'CONFIRMED' && !body.verifiedEvidenceReference) {
    throw new AppError(400, 'VERIFIED_EVIDENCE_REQUIRED', 'Không thể xác nhận hoàn tiền khi thiếu bằng chứng ngân hàng/cổng.');
  }
  if (flags.AUTO_REFUND_ENABLED) {
    throw new AppError(403, 'FORBIDDEN', 'Auto-refund bị cấm trong chế độ tiền thương mại.');
  }

  const db = getDb();
  const ref = db.collection('refundRequests').doc(refundId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu hoàn tiền.');
    const r = snap.data() || {};
    const decision = validateRefundDecision({
      currentStatus: (r.status || 'REQUESTED') as RefundStatus,
      nextStatus,
      requestedByUid: String(r.requestedByUid || ''),
      actorUid: actor.uid,
      refundAmount: Number(r.amount || 0),
      verifiedPaidAmount: Number(r.verifiedPaidAmount || 0),
      alreadyRefundedAmount: Number(r.alreadyRefundedAmount || 0),
      currency: String(r.currency || 'VND'),
      hasVerifiedEvidence: Boolean(body.verifiedEvidenceReference),
    });
    if (!decision.allowed) {
      throw new AppError(409, 'REFUND_VALIDATION_FAILED', decision.reason || 'Refund rejected.');
    }
    const nowIso = new Date().toISOString();
    tx.update(ref, {
      status: nextStatus,
      decidedByUid: actor.uid,
      verifiedEvidenceReference: body.verifiedEvidenceReference || null,
      updatedAt: nowIso,
    });
    await appendFinancialAuditLog(db, {
      actorUid: actor.uid,
      action: `REFUND_${nextStatus}`,
      entityType: 'refundRequest',
      entityId: refundId,
      organizationId: typeof r.organizationId === 'string' ? r.organizationId : null,
      correlationId,
      detail: { amount: r.amount, currency: r.currency, nextStatus },
    }, tx);
    return { refundId, status: nextStatus, updatedAt: nowIso };
  });
}

export async function getFinanceOverview(actor: AuthenticatedActor, requestedOrgId?: string | null) {
  assertPaymentPermission(actor, 'PAYMENT_VIEW', requestedOrgId);
  const db = getDb();
  const [intentsSnap, receivablesSnap] = await Promise.all([
    db.collection('paymentIntents').limit(200).get(),
    db.collection('receivables').limit(200).get(),
  ]);
  const records: FinanceKpiRecord[] = intentsSnap.docs.map((d) => {
    const x = d.data() as PaymentIntentRecord;
    return {
      currency: x.currency,
      grossOrderValue: x.amount,
      billedAmount: x.amount,
      verifiedCashCollected: x.amountPaid,
      outstandingReceivable: x.amountRemaining,
      refundAmount: x.amountRefunded,
      paymentStatus: x.paymentStatus,
      providerId: x.providerId,
      isPilot: x.isPilot,
      reconciled: x.paymentStatus === 'PAID',
    };
  });
  const kpis = aggregateFinanceKpisByCurrency(records);
  const receivables = receivablesSnap.docs.map((d) => d.data() as ReceivableItem);
  const vndReceivables = receivables.filter((r) => r.currency === 'VND');
  return {
    flags: getServerPaymentFeatureFlags(),
    providers: listSafeProviderDescriptors(),
    kpis,
    agingVnd: vndReceivables.length > 0 ? computeReceivableAging(vndReceivables, 'VND') : null,
    ecosystemApps: ECOSYSTEM_PAYMENT_APPS,
  };
}

export function validateEcosystemPaymentRequest(params: {
  appId: string;
  organizationId: string;
  correlationId: string;
  idempotencyKey: string;
  signature: string;
  hasConsent: boolean;
}) {
  const known = ECOSYSTEM_PAYMENT_APPS.find((a) => a.appId === params.appId);
  if (!known) {
    throw new AppError(403, 'UNKNOWN_ECOSYSTEM_APP', 'Ứng dụng hệ sinh thái chưa được phê duyệt.');
  }
  if (!params.hasConsent) {
    throw new AppError(403, 'CONSENT_REQUIRED', 'Thiếu xác nhận đồng ý / ủy quyền hợp đồng của tổ chức.');
  }
  if (!params.organizationId || !params.correlationId || !params.idempotencyKey || !params.signature) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu organizationId, correlationId, idempotencyKey hoặc chữ ký.');
  }
  return {
    accepted: true,
    app: known,
    mode: 'INTEGRATION_READY_NOT_LIVE',
    corporateCreditCheckSample: validateCorporateCreditUsage({
      policyApproved: false,
      policyStatus: 'Draft',
      creditLimit: 0,
      currentOutstanding: 0,
      requestedAmount: 0,
      currency: 'VND',
    }),
  };
}
