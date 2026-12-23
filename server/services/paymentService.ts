import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import {
  canTransitionPaymentStatus,
  ECOSYSTEM_PAYMENT_APPS,
  isValidMinorUnitAmount,
  PAYMENT_PROVIDER_MAP,
  type BillingObligationType,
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
import { createPaymentAccessToken, verifyPaymentAccessToken } from '../lib/orderReceiptToken.js';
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
  buildReversalJournalEntry,
  buildScopedIdempotencyFingerprint,
  computeProportionalCommission,
  computeMarketplacePayable,
  computeReceivableAging,
  computeScopedIdempotencyKey,
  dryRunBankReconciliationCsv,
  evaluateProviderCreationLease,
  resolveCanonicalBillingObligation,
  validateCorporateCreditUsage,
  validateRefundDecision,
  verifyEcosystemHmacEnvelope,
  type FinanceKpiRecord,
  type ReceivableItem,
} from './financeEngine.js';
import {
  getPaymentProviderAdapter,
  isMethodEligibleForCheckout,
  listSafeProviderDescriptors,
  redactPaymentSecrets,
} from './paymentProviders.js';

export interface PaymentIntentRecord {
  paymentIntentId: string;
  organizationId: string | null;
  customerId: string;
  orderId: string;
  invoiceId: string | null;
  obligationId: string;
  obligationType: BillingObligationType;
  providerId: PaymentProviderId;
  merchantAccountId: string;
  environment: PaymentEnvironmentMode;
  amount: number;
  currency: string;
  amountPaid: number;
  amountRemaining: number;
  amountRefunded: number;
  merchantReference: string;
  providerOrderCode: number;
  providerPaymentLinkId: string | null;
  providerReference: string | null;
  providerTransactionReference: string | null;
  idempotencyKey: string;
  idempotencyScopeKey: string;
  requestFingerprint: string;
  paymentStatus: PaymentStatus;
  reconciled: boolean;
  reconciledAt: string | null;
  reconciliationBatchId: string | null;
  exceptionReason: string | null;
  checkoutUrl: string | null;
  qrPayload: string | null;
  verificationLevel: 'NONE' | 'MOCK_VERIFIED' | 'SANDBOX_VERIFIED' | 'LIVE_VERIFIED';
  isPilot: boolean;
  attemptCount: number;
  maxAttempts: number;
  leaseOwner: string | null;
  leaseExpiresAtMs: number | null;
  lastErrorUncertain: boolean;
  lastErrorMessage: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  correlationId: string;
}

export type SafePaymentIntentDto = Omit<
  PaymentIntentRecord,
  'idempotencyKey' | 'idempotencyScopeKey' | 'requestFingerprint' | 'leaseOwner' | 'leaseExpiresAtMs'
>;

export function toSafePaymentIntentDto(record: PaymentIntentRecord): SafePaymentIntentDto {
  const {
    idempotencyKey: _ik,
    idempotencyScopeKey: _isk,
    requestFingerprint: _rf,
    leaseOwner: _lo,
    leaseExpiresAtMs: _le,
    ...safe
  } = record;
  return safe;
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

function assertPaymentPermission(
  actor: AuthenticatedActor,
  perm: Parameters<typeof hasPermission>[1],
  orgId?: string | null
) {
  assertActiveAuthenticatedActor(actor);
  if (isGlobalAdminActor(actor)) return;
  if (orgId && hasOrgPermission(actor, orgId, perm)) return;
  if (!orgId && hasPermission(actor.role, perm)) return;
  throw new AppError(403, 'FORBIDDEN', `Thiếu quyền tài chính bắt buộc (${perm}).`);
}

function resolveDefaultMerchantAccountId(providerId: PaymentProviderId, environment: PaymentEnvironmentMode): string {
  if (environment !== 'live') return `mock_${providerId.toLowerCase()}_default`;
  if (providerId === 'PAYOS') return (process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER || process.env.COMPANY_BANK_ACCOUNT || 'payos_default').trim();
  if (providerId === 'VIETQR' || providerId === 'BANK_TRANSFER') {
    return (process.env.COMPANY_BANK_ACCOUNT || 'bank_default').trim();
  }
  return `${providerId.toLowerCase()}_default`;
}

function resolveResultBaseUrl(environment: PaymentEnvironmentMode): string {
  if (environment === 'live') {
    const appUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
    if (appUrl && appUrl.startsWith('https://')) return appUrl;
    return 'https://nexoone.asia';
  }
  const devUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (devUrl && (devUrl.startsWith('https://') || devUrl.startsWith('http://localhost'))) return devUrl;
  return 'https://nexo-one-drab.vercel.app';
}

function checkPaymentFeatureGate(mode: PaymentEnvironmentMode, providerId: PaymentProviderId): void {
  const flags = getServerPaymentFeatureFlags();
  if (mode === 'live' && !flags.LIVE_PAYMENT_ENABLED) {
    throw new AppError(
      403,
      'PAYMENT_DISABLED',
      'Thanh toán LIVE đang bị khóa (LIVE_PAYMENT_ENABLED=false / Pre-Commercial Mode).'
    );
  }
  if (mode === 'sandbox' && !flags.PAYMENT_SANDBOX_ENABLED) {
    throw new AppError(
      403,
      'PAYMENT_SANDBOX_DISABLED',
      'Chế độ Sandbox đang tắt (PAYMENT_SANDBOX_ENABLED=false).'
    );
  }
  if (mode === 'mock' && !flags.PAYMENT_SANDBOX_ENABLED) {
    throw new AppError(
      403,
      'PAYMENT_SANDBOX_DISABLED',
      'Chế độ mô phỏng thanh toán đang tắt (PAYMENT_SANDBOX_ENABLED=false).'
    );
  }
  const desc = PAYMENT_PROVIDER_MAP[providerId];
  if (!desc || desc.adapterStatus === 'SCAFFOLDED_DISABLED') {
    throw new AppError(
      403,
      'PAYMENT_DISABLED',
      `Nhà cung cấp ${providerId} đang ở trạng thái vô hiệu hóa (chờ đăng ký merchant chính thức).`
    );
  }
  if (mode === 'live' && !flags.PAYMENT_ENABLED) {
    throw new AppError(
      403,
      'PAYMENT_DISABLED',
      'Cổng thanh toán chưa được kích hoạt (PAYMENT_ENABLED=false).'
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
 * Generates a collision-safe positive integer orderCode suitable for payOS v2
 * (fits safely within JS MAX_SAFE_INTEGER and payOS limits).
 */
export function generateNumericProviderOrderCode(seed?: string): number {
  const randomPart = crypto.randomInt(100_000, 999_999);
  const timePart = Math.floor(Date.now() / 1000) % 1_000_000_000;
  if (seed) {
    const hashVal = Number(BigInt('0x' + crypto.createHash('sha256').update(seed).digest('hex').slice(0, 10)) % 900_000n) + 100_000;
    return timePart * 1_000_000 + hashVal;
  }
  return timePart * 1_000_000 + randomPart;
}

/**
 * Pure intent validation helper (kept compatible with T01–T05, T32–T33 + V3.9.6 P0 fields).
 * Never trusts client-submitted amount/discount/tax/total.
 */
export function buildValidatedPaymentIntentRecord(params: {
  actorUid: string;
  organizationId: string | null;
  orderId: string;
  invoiceId?: string | null;
  obligationId?: string;
  obligationType?: BillingObligationType;
  providerId: string;
  merchantAccountId?: string;
  environment: PaymentEnvironmentMode;
  canonicalOrderAmount: number;
  canonicalCurrency: string;
  canonicalPriceApproved: boolean;
  idempotencyKey: string;
  providerOrderCode?: number;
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

  const merchantAccountId = params.merchantAccountId || resolveDefaultMerchantAccountId(providerId, params.environment);
  const obligationType = params.obligationType || 'initial_payment';
  const obligationId = params.obligationId || `obl_${obligationType}_${params.orderId}`;
  const nowMs = params.nowMs ?? Date.now();
  const ttlMs = Math.max(5, Math.min(24 * 60, params.ttlMinutes ?? 30)) * 60_000;
  const nowIso = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + ttlMs).toISOString();

  const idempotencyScopeKey = computeScopedIdempotencyKey({
    environment: params.environment,
    providerId,
    merchantAccountId,
    organizationId: params.organizationId,
    customerId: params.actorUid,
    operationType: 'create_payment_intent',
    idempotencyKey: idem,
  });

  const requestFingerprint = buildScopedIdempotencyFingerprint({
    environment: params.environment,
    providerId,
    merchantAccountId,
    organizationId: params.organizationId,
    customerId: params.actorUid,
    orderId: params.orderId,
    obligationId,
    operationType: 'create_payment_intent',
    idempotencyKey: idem,
    amount: params.canonicalOrderAmount,
    currency,
  });

  const hashSuffix = crypto.createHash('sha256').update(idempotencyScopeKey).digest('hex').slice(0, 12).toUpperCase();
  const paymentIntentId = `pi_${hashSuffix}`;
  const providerOrderCode = params.providerOrderCode ?? generateNumericProviderOrderCode(paymentIntentId);

  return {
    paymentIntentId,
    organizationId: params.organizationId,
    customerId: params.actorUid,
    orderId: params.orderId,
    invoiceId: params.invoiceId ?? null,
    obligationId,
    obligationType,
    providerId,
    merchantAccountId,
    environment: params.environment,
    amount: params.canonicalOrderAmount,
    currency,
    amountPaid: 0,
    amountRemaining: params.canonicalOrderAmount,
    amountRefunded: 0,
    merchantReference: `NXO-${hashSuffix}`,
    providerOrderCode,
    providerPaymentLinkId: null,
    providerReference: null,
    providerTransactionReference: null,
    idempotencyKey: idem,
    idempotencyScopeKey,
    requestFingerprint,
    paymentStatus: 'CREATED',
    reconciled: false,
    reconciledAt: null,
    reconciliationBatchId: null,
    exceptionReason: null,
    checkoutUrl: null,
    qrPayload: null,
    verificationLevel: params.environment === 'live' ? 'NONE' : 'MOCK_VERIFIED',
    isPilot: Boolean(params.isPilot),
    attemptCount: 0,
    maxAttempts: 3,
    leaseOwner: null,
    leaseExpiresAtMs: null,
    lastErrorUncertain: false,
    lastErrorMessage: null,
    expiresAt,
    createdAt: nowIso,
    updatedAt: nowIso,
    correlationId: params.correlationId || `corr_${crypto.randomBytes(6).toString('hex')}`,
  };
}

/**
 * Resolves eligible payment methods for a given currency & environment without exposing secrets.
 */
export function listCheckoutEligibleMethods(currency: string, environment: PaymentEnvironmentMode) {
  const flags = getServerPaymentFeatureFlags();
  const hasApprovedBank =
    environment !== 'live'
      ? Boolean(process.env.COMPANY_BANK_ACCOUNT || process.env.VIETQR_BANK_BIN || environment === 'mock')
      : Boolean(process.env.COMPANY_BANK_ACCOUNT && process.env.VIETQR_BANK_BIN);

  return listSafeProviderDescriptors().map((desc) => ({
    ...desc,
    eligibleForCheckout: isMethodEligibleForCheckout({
      providerId: desc.providerId,
      status: desc.status,
      currency,
      environment,
      flags,
      hasApprovedBankAccount: hasApprovedBank,
    }),
  }));
}

/**
 * Computes canonical payable billing obligations for an order (used by checkout UI & Customer Billing Center).
 */
export async function resolveOrderObligationsForActor(
  actor: AuthenticatedActor,
  orderId: string
) {
  assertActiveAuthenticatedActor(actor);
  const db = getDb();
  const orderSnap = await db.collection('orders').doc(orderId).get();
  if (!orderSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
  const order = orderSnap.data() || {};
  assertResourceAccess(
    actor,
    {
      ownerUid: typeof order.ownerUid === 'string' ? order.ownerUid : null,
      organizationId: typeof order.organizationId === 'string' ? order.organizationId : null,
    },
    { allowOwner: true, readAllPermission: 'PAYMENT_VIEW' }
  );

  const intentsSnap = await db
    .collection('paymentIntents')
    .where('orderId', '==', orderId)
    .get();

  let verifiedPaid = 0;
  let activePending = 0;
  for (const doc of intentsSnap.docs) {
    const intent = doc.data() as PaymentIntentRecord;
    verifiedPaid += Math.max(0, intent.amountPaid || 0);
    if (
      intent.paymentStatus === 'PENDING' ||
      intent.paymentStatus === 'PROVIDER_REQUEST_PENDING' ||
      intent.paymentStatus === 'PROVIDER_REQUEST_PROCESSING'
    ) {
      activePending += Math.max(0, intent.amountRemaining || intent.amount || 0);
    }
  }

  const currency = String(order.currency || 'VND').toUpperCase();
  const approvedOrderTotal = Math.round(Number(order.approvedTotal || order.totalFirstPayment || 0));
  const pricingSnapshotApproved = Boolean(
    order.pricingSnapshotApproved === true ||
      order.priceApproved === true ||
      order.commercialStatus === 'APPROVED'
  );

  const obligations = [
    resolveCanonicalBillingObligation({
      orderId,
      orderStatus: String(order.status || ''),
      currency,
      obligationType: verifiedPaid > 0 ? 'remaining_balance' : 'initial_payment',
      pricingSnapshotApproved,
      approvedOrderTotal,
      verifiedPaidAmount: verifiedPaid,
      activePendingAmount: activePending,
    }),
  ];

  if (Number(order.depositAmount || 0) > 0 && verifiedPaid === 0) {
    obligations.push(
      resolveCanonicalBillingObligation({
        orderId,
        orderStatus: String(order.status || ''),
        currency,
        obligationType: 'deposit',
        pricingSnapshotApproved,
        approvedOrderTotal,
        depositAmount: Number(order.depositAmount),
        verifiedPaidAmount: verifiedPaid,
        activePendingAmount: activePending,
      })
    );
  }

  return {
    orderId,
    currency,
    approvedOrderTotal,
    verifiedPaid,
    activePending,
    obligations: obligations.filter((o) => o.valid),
  };
}

export async function createServerPaymentIntent(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  assertActiveAuthenticatedActor(actor);
  const rawEnv = String(body.environment || 'mock').toLowerCase();
  const environment: PaymentEnvironmentMode =
    rawEnv === 'live' ? 'live' : rawEnv === 'sandbox' ? 'sandbox' : 'mock';
  const providerId = String(body.providerId || '').trim().toUpperCase() as PaymentProviderId;
  checkPaymentFeatureGate(environment, providerId);

  if (
    body.amount !== undefined ||
    body.total !== undefined ||
    body.discount !== undefined ||
    body.tax !== undefined ||
    body.currency !== undefined
  ) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Không được gửi amount, total, discount, tax hoặc currency từ trình khách.'
    );
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  const obligationType = (typeof body.obligationType === 'string'
    ? body.obligationType.trim()
    : 'initial_payment') as BillingObligationType;
  const invoiceId = typeof body.invoiceId === 'string' ? body.invoiceId.trim() : null;
  const milestoneId = typeof body.milestoneId === 'string' ? body.milestoneId.trim() : null;

  if (!orderId || !idempotencyKey) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu orderId hoặc idempotencyKey.');
  }

  const db = getDb();
  const orderSnap = await db.collection('orders').doc(orderId).get();
  if (!orderSnap.exists) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng.');
  }
  const order = orderSnap.data() || {};
  assertResourceAccess(
    actor,
    {
      ownerUid: typeof order.ownerUid === 'string' ? order.ownerUid : null,
      organizationId: typeof order.organizationId === 'string' ? order.organizationId : null,
    },
    { allowOwner: true, readAllPermission: 'PAYMENT_CREATE' }
  );

  // Load invoice or milestone if requested
  let invoiceData: Record<string, unknown> | null = null;
  if (obligationType === 'approved_invoice' && invoiceId) {
    const invSnap = await db.collection('invoices').doc(invoiceId).get();
    if (!invSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy hóa đơn.');
    invoiceData = invSnap.data() || null;
  }

  // Gather verified paid and active pending amounts for this order
  const existingIntentsSnap = await db
    .collection('paymentIntents')
    .where('orderId', '==', orderId)
    .get();

  let verifiedPaidAmount = 0;
  let activePendingAmount = 0;
  let activeIntentForSameObligation: PaymentIntentRecord | null = null;
  const targetCandidateObligationId =
    obligationType === 'approved_invoice' && invoiceId
      ? `obl_inv_${invoiceId}`
      : obligationType === 'milestone' && milestoneId
        ? `obl_ms_${milestoneId}`
        : `obl_${obligationType}_${orderId}`;

  for (const doc of existingIntentsSnap.docs) {
    const item = doc.data() as PaymentIntentRecord;
    verifiedPaidAmount += Math.max(0, item.amountPaid || 0);
    const isActive =
      item.paymentStatus === 'CREATED' ||
      item.paymentStatus === 'PENDING' ||
      item.paymentStatus === 'PROVIDER_REQUEST_PENDING' ||
      item.paymentStatus === 'PROVIDER_REQUEST_PROCESSING';
    if (isActive && item.environment === environment) {
      activePendingAmount += Math.max(0, item.amountRemaining || item.amount || 0);
      if (item.obligationId === targetCandidateObligationId && item.idempotencyKey !== idempotencyKey) {
        activeIntentForSameObligation = item;
      }
    }
  }

  const canonicalCurrency = String(order.currency || '').trim().toUpperCase();
  const approvedOrderTotal = Math.round(Number(order.approvedTotal || order.totalFirstPayment || 0));
  const pricingSnapshotApproved = Boolean(
    order.pricingSnapshotApproved === true ||
      order.priceApproved === true ||
      order.commercialStatus === 'APPROVED'
  );

  const obligation = resolveCanonicalBillingObligation({
    orderId,
    orderStatus: String(order.status || ''),
    currency: canonicalCurrency,
    obligationType,
    invoiceId,
    invoiceStatus: invoiceData ? String(invoiceData.status || '') : null,
    invoiceAmountRemaining: invoiceData ? Number(invoiceData.amountRemaining || 0) : null,
    milestoneId,
    milestoneApproved: Boolean(order.milestones?.find?.((m: { id?: string; approved?: boolean }) => m.id === milestoneId)?.approved),
    milestoneAmountRemaining: Number(order.milestones?.find?.((m: { id?: string; amountRemaining?: number }) => m.id === milestoneId)?.amountRemaining || 0),
    pricingSnapshotApproved,
    approvedOrderTotal,
    depositAmount: order.depositAmount ? Number(order.depositAmount) : null,
    verifiedPaidAmount,
    activePendingAmount: 0, // Check against active intent guard below
    partialPaymentApproved: Boolean(order.partialPaymentApproved),
    approvedPartialAmount: order.approvedPartialAmount ? Number(order.approvedPartialAmount) : null,
    renewalDue: Boolean(order.renewalDue),
    renewalAmount: order.renewalAmount ? Number(order.renewalAmount) : null,
  });

  if (!obligation.valid) {
    throw new AppError(400, 'OBLIGATION_INVALID', obligation.reason || 'Nghĩa vụ thanh toán không hợp lệ.');
  }

  const orgId = typeof order.organizationId === 'string' ? order.organizationId : null;
  const merchantAccountId = resolveDefaultMerchantAccountId(providerId, environment);

  // Scoped idempotency pre-check
  const idemScopeKey = computeScopedIdempotencyKey({
    environment,
    providerId,
    merchantAccountId,
    organizationId: orgId,
    customerId: actor.uid,
    operationType: 'create_payment_intent',
    idempotencyKey,
  });
  const requestFingerprint = buildScopedIdempotencyFingerprint({
    environment,
    providerId,
    merchantAccountId,
    organizationId: orgId,
    customerId: actor.uid,
    orderId,
    obligationId: obligation.obligationId,
    operationType: 'create_payment_intent',
    idempotencyKey,
    amount: obligation.payableAmount,
    currency: obligation.currency,
  });

  const idemRef = db.collection('idempotencyKeys').doc(idemScopeKey);
  const existingIdemSnap = await idemRef.get();
  if (existingIdemSnap.exists) {
    const idemData = existingIdemSnap.data() || {};
    if (idemData.requestFingerprint && idemData.requestFingerprint !== requestFingerprint) {
      throw new AppError(
        409,
        'IDEMPOTENCY_PAYLOAD_MISMATCH',
        'idempotencyKey đã được dùng với thông số giao dịch khác. Vui lòng tạo khóa mới.'
      );
    }
    const existingId = String(idemData.paymentIntentId || '');
    if (existingId) {
      const existingDoc = await db.collection('paymentIntents').doc(existingId).get();
      if (existingDoc.exists) {
        const existingIntent = existingDoc.data() as PaymentIntentRecord;
        // Re-verify caller authorization before returning existing record
        assertResourceAccess(
          actor,
          { ownerUid: existingIntent.customerId, organizationId: existingIntent.organizationId },
          { allowOwner: true, readAllPermission: 'PAYMENT_VIEW' }
        );
        return {
          intent: toSafePaymentIntentDto(existingIntent),
          deduplicated: true,
          paymentAccessToken: createPaymentAccessToken({
            paymentIntentId: existingIntent.paymentIntentId,
            orderId: existingIntent.orderId,
            organizationId: existingIntent.organizationId,
          }),
        };
      }
    }
  }

  // Prevent duplicate active intents for the same obligation unless caller explicitly cancels first
  if (activeIntentForSameObligation) {
    throw new AppError(
      409,
      'DUPLICATE_ACTIVE_INTENT',
      `Đã có yêu cầu thanh toán đang chờ xử lý (${activeIntentForSameObligation.merchantReference}). Vui lòng hoàn tất hoặc hủy yêu cầu cũ trước.`,
      { existingPaymentIntentId: activeIntentForSameObligation.paymentIntentId }
    );
  }

  if (activePendingAmount + obligation.payableAmount > approvedOrderTotal - verifiedPaidAmount && obligationType !== 'approved_invoice') {
    throw new AppError(
      409,
      'DUPLICATE_ACTIVE_INTENT',
      'Tổng số tiền yêu cầu thanh toán đang mở vượt quá số dư còn lại của đơn hàng.'
    );
  }

  const intent = buildValidatedPaymentIntentRecord({
    actorUid: actor.uid,
    organizationId: orgId,
    orderId,
    invoiceId,
    obligationId: obligation.obligationId,
    obligationType: obligation.obligationType,
    providerId,
    merchantAccountId,
    environment,
    canonicalOrderAmount: obligation.payableAmount,
    canonicalCurrency: obligation.currency,
    canonicalPriceApproved: true,
    idempotencyKey,
    correlationId,
    isPilot: Boolean(order.isPilot || order.dataScope === 'pilot'),
  });

  const docRef = db.collection('paymentIntents').doc(intent.paymentIntentId);
  const orderCodeKey = `${providerId}_${environment}_${intent.providerOrderCode}`;
  const orderCodeRef = db.collection('providerOrderCodes').doc(orderCodeKey);

  const persisted = await db.runTransaction(async (tx) => {
    const txIdem = await tx.get(idemRef);
    if (txIdem.exists) {
      const txIdemData = txIdem.data() || {};
      if (txIdemData.requestFingerprint !== requestFingerprint) {
        throw new AppError(409, 'IDEMPOTENCY_PAYLOAD_MISMATCH', 'idempotencyKey đã được dùng với thông số khác.');
      }
      const existingId = String(txIdemData.paymentIntentId || '');
      const existingDoc = await tx.get(db.collection('paymentIntents').doc(existingId));
      if (existingDoc.exists) {
        return { intent: existingDoc.data() as PaymentIntentRecord, deduplicated: true };
      }
    }

    const txCode = await tx.get(orderCodeRef);
    if (txCode.exists) {
      throw new AppError(409, 'CONFLICT', 'Mã orderCode số bị trùng; vui lòng thử lại.');
    }

    tx.set(idemRef, {
      paymentIntentId: intent.paymentIntentId,
      requestFingerprint,
      providerId,
      environment,
      merchantAccountId,
      organizationId: orgId,
      customerId: actor.uid,
      createdAt: intent.createdAt,
    });

    tx.set(orderCodeRef, {
      paymentIntentId: intent.paymentIntentId,
      merchantReference: intent.merchantReference,
      providerOrderCode: intent.providerOrderCode,
      providerId,
      merchantAccountId,
      environment,
      createdAt: intent.createdAt,
    });

    tx.set(docRef, {
      ...intent,
      paymentStatus: 'PROVIDER_REQUEST_PENDING' as PaymentStatus,
    });

    await emitPaymentOutboxEvent(
      db,
      'PAYMENT_CREATED',
      correlationId,
      {
        paymentIntentId: intent.paymentIntentId,
        orderId,
        obligationId: intent.obligationId,
        providerId,
        providerOrderCode: intent.providerOrderCode,
        amount: intent.amount,
        currency: intent.currency,
        environment,
      },
      tx
    );

    await appendFinancialAuditLog(
      db,
      {
        actorUid: actor.uid,
        action: 'PAYMENT_INTENT_CREATED',
        entityType: 'paymentIntent',
        entityId: intent.paymentIntentId,
        organizationId: orgId,
        correlationId,
        detail: {
          orderId,
          obligationId: intent.obligationId,
          providerId,
          providerOrderCode: intent.providerOrderCode,
          amount: intent.amount,
          currency: intent.currency,
          environment,
        },
      },
      tx
    );

    return {
      intent: { ...intent, paymentStatus: 'PROVIDER_REQUEST_PENDING' as PaymentStatus },
      deduplicated: false,
    };
  });

  if (persisted.deduplicated) {
    return {
      intent: toSafePaymentIntentDto(persisted.intent),
      deduplicated: true,
      paymentAccessToken: createPaymentAccessToken({
        paymentIntentId: persisted.intent.paymentIntentId,
        orderId: persisted.intent.orderId,
        organizationId: persisted.intent.organizationId,
      }),
    };
  }

  // Acquire lease and invoke provider adapter with recoverable state transitions
  const invoked = await executeProviderLinkCreation(db, docRef, persisted.intent, correlationId);
  return {
    intent: toSafePaymentIntentDto(invoked.intent),
    deduplicated: false,
    providerStatus: invoked.providerStatus,
    instructionNote: invoked.instructionNote,
    paymentAccessToken: createPaymentAccessToken({
      paymentIntentId: invoked.intent.paymentIntentId,
      orderId: invoked.intent.orderId,
      organizationId: invoked.intent.organizationId,
    }),
  };
}

async function executeProviderLinkCreation(
  db: Firestore,
  docRef: FirebaseFirestore.DocumentReference,
  currentIntent: PaymentIntentRecord,
  correlationId: string
): Promise<{
  intent: PaymentIntentRecord;
  providerStatus: string;
  instructionNote: string;
}> {
  const leaseOwner = `srv_${crypto.randomBytes(4).toString('hex')}`;
  const leaseMs = Date.now() + 30_000;

  const leaseAcquired = await db.runTransaction(async (tx) => {
    const fresh = await tx.get(docRef);
    const data = fresh.data() as PaymentIntentRecord;
    const evalRes = evaluateProviderCreationLease({
      paymentStatus: data.paymentStatus,
      attemptCount: data.attemptCount || 0,
      maxAttempts: data.maxAttempts || 3,
      leaseOwner: data.leaseOwner,
      leaseExpiresAtMs: data.leaseExpiresAtMs,
      lastErrorUncertain: data.lastErrorUncertain,
    });
    if (evalRes.action !== 'PROCEED_CREATE') {
      return { acquired: false as const, evalRes, data };
    }
    tx.update(docRef, {
      paymentStatus: 'PROVIDER_REQUEST_PROCESSING' as PaymentStatus,
      attemptCount: (data.attemptCount || 0) + 1,
      leaseOwner,
      leaseExpiresAtMs: leaseMs,
      updatedAt: new Date().toISOString(),
    });
    return {
      acquired: true as const,
      data: {
        ...data,
        paymentStatus: 'PROVIDER_REQUEST_PROCESSING' as PaymentStatus,
        attemptCount: (data.attemptCount || 0) + 1,
        leaseOwner,
        leaseExpiresAtMs: leaseMs,
      },
    };
  });

  if (!leaseAcquired.acquired) {
    return {
      intent: leaseAcquired.data,
      providerStatus: leaseAcquired.evalRes.action,
      instructionNote: leaseAcquired.evalRes.reason,
    };
  }

  const intent = leaseAcquired.data;
  const adapter = getPaymentProviderAdapter(intent.providerId, intent.environment);
  const baseUrl = resolveResultBaseUrl(intent.environment);

  const providerResult = await adapter.createPayment({
    paymentIntentId: intent.paymentIntentId,
    providerOrderCode: intent.providerOrderCode,
    merchantReference: intent.merchantReference,
    amount: intent.amount,
    currency: intent.currency,
    description: `NEXO ${intent.merchantReference}`,
    returnUrl: `${baseUrl}/payment/pending?intent=${encodeURIComponent(intent.paymentIntentId)}`,
    cancelUrl: `${baseUrl}/payment/cancelled?intent=${encodeURIComponent(intent.paymentIntentId)}`,
    environment: intent.environment,
    merchantAccountId: intent.merchantAccountId,
    expiresAtIso: intent.expiresAt,
  });

  const nowIso = new Date().toISOString();
  if (providerResult.accepted) {
    const nextStatus: PaymentStatus = 'PENDING';
    const updated: PaymentIntentRecord = {
      ...intent,
      providerReference: providerResult.providerReference,
      providerPaymentLinkId: providerResult.providerPaymentLinkId,
      checkoutUrl: providerResult.checkoutUrl,
      qrPayload: providerResult.qrPayload,
      verificationLevel: providerResult.verificationLevel,
      paymentStatus: nextStatus,
      leaseOwner: null,
      leaseExpiresAtMs: null,
      lastErrorUncertain: false,
      lastErrorMessage: null,
      updatedAt: nowIso,
    };
    await docRef.update({
      providerReference: updated.providerReference,
      providerPaymentLinkId: updated.providerPaymentLinkId,
      checkoutUrl: updated.checkoutUrl,
      qrPayload: updated.qrPayload,
      verificationLevel: updated.verificationLevel,
      paymentStatus: updated.paymentStatus,
      leaseOwner: null,
      leaseExpiresAtMs: null,
      lastErrorUncertain: false,
      lastErrorMessage: null,
      updatedAt: nowIso,
    });
    // Record paymentLinkId mapping when available
    if (providerResult.providerPaymentLinkId) {
      await db
        .collection('providerOrderCodes')
        .doc(`${intent.providerId}_${intent.environment}_${intent.providerOrderCode}`)
        .update({ providerPaymentLinkId: providerResult.providerPaymentLinkId });
    }
    return {
      intent: updated,
      providerStatus: providerResult.status,
      instructionNote: providerResult.instructionNote,
    };
  }

  // Failure path: mark RECONCILIATION_REQUIRED if outcome is uncertain, else PROVIDER_REQUEST_FAILED
  const failureStatus: PaymentStatus = providerResult.uncertain
    ? 'RECONCILIATION_REQUIRED'
    : 'PROVIDER_REQUEST_FAILED';

  const updated: PaymentIntentRecord = {
    ...intent,
    paymentStatus: failureStatus,
    leaseOwner: null,
    leaseExpiresAtMs: null,
    lastErrorUncertain: Boolean(providerResult.uncertain),
    lastErrorMessage: providerResult.instructionNote,
    updatedAt: nowIso,
  };
  await docRef.update({
    paymentStatus: failureStatus,
    leaseOwner: null,
    leaseExpiresAtMs: null,
    lastErrorUncertain: Boolean(providerResult.uncertain),
    lastErrorMessage: providerResult.instructionNote,
    updatedAt: nowIso,
  });
  await appendFinancialAuditLog(db, {
    actorUid: 'system:payment_link',
    action: providerResult.uncertain ? 'PROVIDER_LINK_UNCERTAIN' : 'PROVIDER_LINK_FAILED',
    entityType: 'paymentIntent',
    entityId: intent.paymentIntentId,
    organizationId: intent.organizationId,
    correlationId,
    detail: { providerId: intent.providerId, status: providerResult.status, uncertain: Boolean(providerResult.uncertain) },
  });

  return {
    intent: updated,
    providerStatus: providerResult.status,
    instructionNote: providerResult.instructionNote,
  };
}

/**
 * Recovers a failed or uncertain PaymentIntent by querying the provider BEFORE retrying creation.
 */
export async function recoverPaymentIntent(
  actor: AuthenticatedActor,
  paymentIntentId: string,
  correlationId: string
) {
  assertActiveAuthenticatedActor(actor);
  const db = getDb();
  const docRef = db.collection('paymentIntents').doc(paymentIntentId);
  const snap = await docRef.get();
  if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent.');
  const intent = snap.data() as PaymentIntentRecord;
  assertResourceAccess(
    actor,
    { ownerUid: intent.customerId, organizationId: intent.organizationId },
    { allowOwner: true, readAllPermission: 'PAYMENT_CREATE' }
  );

  const evalRes = evaluateProviderCreationLease({
    paymentStatus: intent.paymentStatus,
    attemptCount: intent.attemptCount || 0,
    maxAttempts: intent.maxAttempts || 3,
    leaseOwner: intent.leaseOwner,
    leaseExpiresAtMs: intent.leaseExpiresAtMs,
    lastErrorUncertain: intent.lastErrorUncertain,
  });

  if (evalRes.action === 'WAIT_LEASE') {
    throw new AppError(409, 'LEASE_ACTIVE', evalRes.reason);
  }
  if (evalRes.action === 'ALREADY_CREATED') {
    return { intent: toSafePaymentIntentDto(intent), recovered: false, note: evalRes.reason };
  }

  if (evalRes.action === 'QUERY_FIRST') {
    const adapter = getPaymentProviderAdapter(intent.providerId, intent.environment);
    const queried = await adapter.queryPayment(intent.providerOrderCode, intent.environment);
    if (queried.found && queried.status !== 'NOT_FOUND') {
      await docRef.update({
        paymentStatus: queried.status === 'PAID' ? 'RECONCILIATION_REQUIRED' : queried.status,
        providerPaymentLinkId: queried.providerPaymentLinkId || intent.providerPaymentLinkId,
        lastErrorUncertain: false,
        updatedAt: new Date().toISOString(),
      });
      const refreshed = (await docRef.get()).data() as PaymentIntentRecord;
      return {
        intent: toSafePaymentIntentDto(refreshed),
        recovered: true,
        note: `Đã đồng bộ trạng thái từ nhà cung cấp: ${queried.status}. (Không tự xác nhận tiền khi chưa có webhook ký hợp lệ).`,
      };
    }
    if (queried.status === 'ERROR') {
      throw new AppError(
        409,
        'RECONCILIATION_REQUIRED',
        'Không thể truy vấn xác minh từ nhà cung cấp. Giữ nguyên trạng thái để tránh tạo trùng liên kết.'
      );
    }
  }

  if (evalRes.action === 'TERMINAL_MAX_RETRIES') {
    throw new AppError(409, 'CONFLICT', evalRes.reason);
  }

  const retried = await executeProviderLinkCreation(db, docRef, intent, correlationId);
  return {
    intent: toSafePaymentIntentDto(retried.intent),
    recovered: retried.intent.paymentStatus === 'PENDING',
    providerStatus: retried.providerStatus,
    note: retried.instructionNote,
  };
}

/**
 * Fetches server-verified payment status for authenticated user OR guest with valid HMAC paymentAccessToken.
 * NEVER trusts URL query flags (`?status=success`) as proof of payment!
 */
export async function getPaymentIntentStatusForViewer(params: {
  paymentIntentId: string;
  actor: AuthenticatedActor | null;
  accessToken?: string | null;
}) {
  const db = getDb();
  const snap = await db.collection('paymentIntents').doc(params.paymentIntentId).get();
  if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy giao dịch thanh toán.');
  const intent = snap.data() as PaymentIntentRecord;

  if (params.actor) {
    assertResourceAccess(
      params.actor,
      { ownerUid: intent.customerId, organizationId: intent.organizationId },
      { allowOwner: true, readAllPermission: 'PAYMENT_VIEW' }
    );
  } else {
    const verifiedToken = verifyPaymentAccessToken(params.accessToken);
    if (!verifiedToken || verifiedToken.paymentIntentId !== intent.paymentIntentId || verifiedToken.orderId !== intent.orderId) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Cần đăng nhập hoặc mã truy cập thanh toán hợp lệ để xem trạng thái.');
    }
  }

  return {
    intent: toSafePaymentIntentDto(intent),
    serverVerified: true,
    checkedAt: new Date().toISOString(),
  };
}

export async function cancelPaymentIntent(
  actor: AuthenticatedActor,
  paymentIntentId: string,
  reason: string,
  correlationId: string
) {
  assertActiveAuthenticatedActor(actor);
  const db = getDb();
  const docRef = db.collection('paymentIntents').doc(paymentIntentId);
  const snap = await docRef.get();
  if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent.');
  const intent = snap.data() as PaymentIntentRecord;
  assertResourceAccess(
    actor,
    { ownerUid: intent.customerId, organizationId: intent.organizationId },
    { allowOwner: true, readAllPermission: 'PAYMENT_CREATE' }
  );

  if (!canTransitionPaymentStatus(intent.paymentStatus, 'CANCELLED')) {
    throw new AppError(
      409,
      'INVALID_STATE_TRANSITION',
      `Không thể hủy giao dịch ở trạng thái ${intent.paymentStatus}.`
    );
  }

  const adapter = getPaymentProviderAdapter(intent.providerId, intent.environment);
  await adapter.cancelPayment(intent.providerOrderCode, intent.environment, reason || 'User cancelled').catch(() => null);

  const nowIso = new Date().toISOString();
  await docRef.update({
    paymentStatus: 'CANCELLED' as PaymentStatus,
    leaseOwner: null,
    leaseExpiresAtMs: null,
    updatedAt: nowIso,
  });
  await appendFinancialAuditLog(db, {
    actorUid: actor.uid,
    action: 'PAYMENT_INTENT_CANCELLED',
    entityType: 'paymentIntent',
    entityId: paymentIntentId,
    organizationId: intent.organizationId,
    correlationId,
    detail: { reason: reason || 'User cancelled', previousStatus: intent.paymentStatus },
  });
  return { paymentIntentId, paymentStatus: 'CANCELLED' as PaymentStatus, updatedAt: nowIso };
}

export async function processVerifiedPaymentWebhook(params: {
  expectedProvider: string;
  headerProvider?: string | null;
  rawBody: string | Buffer;
  signatureHeader: string | null | undefined;
  timestampHeader: string | null | undefined;
  idempotencyKey: string | null | undefined;
  merchantAccountNumber?: string | null;
  environment: PaymentEnvironmentMode;
  correlationId: string;
}) {
  const providerId = (params.expectedProvider || '').trim().toUpperCase() as PaymentProviderId;
  const providerMeta = PAYMENT_PROVIDER_MAP[providerId];
  if (!providerMeta) {
    throw new AppError(400, 'INVALID_PROVIDER', 'Provider cấu hình trên route webhook không hợp lệ.');
  }
  if (providerMeta.adapterStatus === 'SCAFFOLDED_DISABLED') {
    throw new AppError(403, 'UNSUPPORTED_WEBHOOK', `Webhook cho nhà cung cấp ${providerId} đang bị vô hiệu hóa.`);
  }

  const adapter = getPaymentProviderAdapter(providerId, params.environment);
  let parsedBody: Record<string, unknown> = {};
  try {
    parsedBody = JSON.parse(
      typeof params.rawBody === 'string' ? params.rawBody : params.rawBody.toString('utf8')
    ) as Record<string, unknown>;
  } catch {
    throw new AppError(400, 'INVALID_EVENT_PAYLOAD', 'Payload webhook không phải JSON hợp lệ.');
  }

  let verifiedOrderCode = 0;
  let verifiedPaymentLinkId = '';
  let verifiedTxRef = '';
  let verifiedMerchantAccount = '';
  let verifiedMerchantRef = '';
  let verifiedAmount = 0;
  let verifiedCurrency = '';
  let paid = false;
  let isVerificationProbe = false;

  if (providerId === 'PAYOS') {
    const res = adapter.verifyWebhook({
      rawBody: params.rawBody,
      payload: parsedBody,
      signature: params.signatureHeader || '',
      expectedMerchantAccountNumber:
        params.merchantAccountNumber ??
        (params.environment === 'live' ? process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER || process.env.COMPANY_BANK_ACCOUNT || undefined : undefined),
      expectedEnvironment: params.environment,
    });
    if (!res.valid) {
      throw new AppError(401, res.code === 'OK' ? 'INVALID_SIGNATURE' : res.code, res.reason || 'Xác minh chữ ký payOS thất bại.');
    }
    if (res.isVerificationProbe) {
      isVerificationProbe = true;
      return {
        accepted: true,
        verificationProbe: true,
        duplicate: false,
        providerId,
        note: 'payOS registration verification probe accepted without creating any financial records.',
      };
    }
    verifiedOrderCode = res.providerOrderCode || 0;
    verifiedPaymentLinkId = res.providerPaymentLinkId || '';
    verifiedTxRef = res.providerTransactionReference || '';
    verifiedMerchantAccount = res.merchantAccountNumber || '';
    verifiedMerchantRef = res.merchantReference || '';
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
    verifiedOrderCode = Number(parsedBody.providerOrderCode || 0);
    verifiedPaymentLinkId = String(parsedBody.providerPaymentLinkId || '');
    verifiedTxRef = String(parsedBody.providerReference || envelope.signedEventId || '');
    verifiedAmount = Number(parsedBody.amount || 0);
    verifiedCurrency = String(parsedBody.currency || '').toUpperCase();
    paid = parsedBody.paid === true;
  }

  if (isVerificationProbe) {
    return { accepted: true, verificationProbe: true, duplicate: false, providerId };
  }

  const db = getDb();
  // Trusted dedupe key derived strictly from signed provider transaction ID (never arbitrary caller header alone)
  const trustedDedupeId = verifiedTxRef || `${verifiedOrderCode}_${verifiedAmount}_${paid ? 'paid' : 'fail'}`;
  const claim = await claimWebhookIdempotency(db, {
    idempotencyKey: trustedDedupeId,
    eventType: 'payment.webhook',
    provider: providerId.toLowerCase(),
    correlationId: params.correlationId,
  });
  if (!claim.claimed) {
    return { accepted: false, duplicate: true, code: claim.code, state: claim.state };
  }

  try {
    // Resolve intent deterministically via unique numeric providerOrderCode mapping first
    let intentDocRef: FirebaseFirestore.DocumentReference | null = null;
    if (verifiedOrderCode > 0) {
      const mappingSnap = await db
        .collection('providerOrderCodes')
        .doc(`${providerId}_${params.environment}_${verifiedOrderCode}`)
        .get();
      if (mappingSnap.exists) {
        const mappedIntentId = String(mappingSnap.data()?.paymentIntentId || '');
        if (mappedIntentId) {
          intentDocRef = db.collection('paymentIntents').doc(mappedIntentId);
        }
      }
    }
    if (!intentDocRef && verifiedMerchantRef) {
      const snap = await db
        .collection('paymentIntents')
        .where('merchantReference', '==', verifiedMerchantRef)
        .limit(1)
        .get();
      if (!snap.empty) {
        intentDocRef = snap.docs[0].ref;
      }
    }

    if (!intentDocRef) {
      await updateWebhookExecutionState(db, claim.docId, 'FAILED_FINAL', {
        errorMessage: 'UNKNOWN_PAYMENT_REFERENCE',
      });
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent tương ứng mã giao dịch.');
    }

    const postingResult = await db.runTransaction(async (tx) => {
      const fresh = await tx.get(intentDocRef!);
      if (!fresh.exists) throw new AppError(404, 'NOT_FOUND', 'PaymentIntent không tồn tại.');
      const intent = fresh.data() as PaymentIntentRecord;

      if (intent.environment !== params.environment) {
        throw new AppError(409, 'ENVIRONMENT_MISMATCH', 'Không chấp nhận webhook sai môi trường (mock/sandbox/live).');
      }
      if (intent.currency.toUpperCase() !== verifiedCurrency.toUpperCase()) {
        throw new AppError(409, 'CURRENCY_MISMATCH', 'Tiền tệ webhook không khớp PaymentIntent.');
      }
      if (
        verifiedPaymentLinkId &&
        intent.providerPaymentLinkId &&
        intent.providerPaymentLinkId !== verifiedPaymentLinkId
      ) {
        throw new AppError(409, 'CONFLICT', 'paymentLinkId webhook không khớp PaymentIntent.');
      }
      if (
        verifiedMerchantAccount &&
        params.environment === 'live' &&
        intent.merchantAccountId &&
        intent.merchantAccountId !== verifiedMerchantAccount
      ) {
        throw new AppError(409, 'MERCHANT_MISMATCH', 'Tài khoản merchant nhận tiền không khớp PaymentIntent.');
      }

      if (!Number.isSafeInteger(verifiedAmount) || verifiedAmount <= 0) {
        throw new AppError(409, 'AMOUNT_MISMATCH', 'Số tiền webhook không hợp lệ.');
      }

      const nowIso = new Date().toISOString();

      // Overpayment protection: record anomaly transaction & mark RECONCILIATION_REQUIRED instead of silently failing
      if (paid && verifiedAmount > intent.amountRemaining) {
        const excTxId = `ptx_exc_${crypto.randomBytes(8).toString('hex')}`;
        tx.set(db.collection('paymentTransactions').doc(excTxId), {
          transactionId: excTxId,
          paymentIntentId: intent.paymentIntentId,
          orderId: intent.orderId,
          organizationId: intent.organizationId,
          providerId,
          providerTransactionReference: verifiedTxRef || null,
          environment: intent.environment,
          amount: verifiedAmount,
          currency: intent.currency,
          type: 'OVERPAYMENT_EXCEPTION',
          status: 'RECONCILIATION_REQUIRED',
          isPilot: intent.isPilot,
          createdAt: nowIso,
        });
        tx.update(intentDocRef!, {
          paymentStatus: 'RECONCILIATION_REQUIRED' as PaymentStatus,
          exceptionReason: `OVERPAYMENT: received ${verifiedAmount} > remaining ${intent.amountRemaining}`,
          providerTransactionReference: verifiedTxRef || intent.providerTransactionReference,
          updatedAt: nowIso,
        });
        await appendFinancialAuditLog(
          db,
          {
            actorUid: `webhook:${providerId}`,
            action: 'PAYMENT_OVERPAYMENT_EXCEPTION',
            entityType: 'paymentIntent',
            entityId: intent.paymentIntentId,
            organizationId: intent.organizationId,
            correlationId: params.correlationId,
            detail: { verifiedAmount, amountRemaining: intent.amountRemaining, currency: intent.currency },
          },
          tx
        );
        return { outcome: 'RECONCILIATION_REQUIRED' as const, intentId: intent.paymentIntentId };
      }

      const isLatePayment = paid && intent.paymentStatus === 'EXPIRED';
      const nextPaid = intent.amountPaid + (paid ? verifiedAmount : 0);
      const nextRemaining = Math.max(0, intent.amount - nextPaid);
      const targetStatus: PaymentStatus = paid
        ? nextRemaining === 0
          ? 'PAID'
          : 'PARTIALLY_PAID'
        : 'FAILED';

      if (!canTransitionPaymentStatus(intent.paymentStatus, targetStatus)) {
        return { outcome: 'NO_OP' as const, intentId: intent.paymentIntentId };
      }

      tx.update(intentDocRef!, {
        amountPaid: nextPaid,
        amountRemaining: nextRemaining,
        providerReference: verifiedPaymentLinkId || verifiedTxRef || intent.providerReference,
        providerTransactionReference: verifiedTxRef || intent.providerTransactionReference,
        paymentStatus: targetStatus,
        exceptionReason: isLatePayment ? 'LATE_PAYMENT_RECEIVED_AFTER_EXPIRY' : intent.exceptionReason,
        updatedAt: nowIso,
      });

      if (paid) {
        const txId = `ptx_${crypto.randomBytes(8).toString('hex')}`;
        const allocId = `palloc_${crypto.randomBytes(8).toString('hex')}`;
        const jId = `jrn_${crypto.randomBytes(8).toString('hex')}`;

        // 1. Payment transaction record (note: NOT marked reconciled until bank reconciliation matches!)
        tx.set(db.collection('paymentTransactions').doc(txId), {
          transactionId: txId,
          paymentIntentId: intent.paymentIntentId,
          orderId: intent.orderId,
          invoiceId: intent.invoiceId,
          organizationId: intent.organizationId,
          providerId,
          providerOrderCode: intent.providerOrderCode,
          providerPaymentLinkId: verifiedPaymentLinkId || intent.providerPaymentLinkId,
          providerTransactionReference: verifiedTxRef || null,
          environment: intent.environment,
          amount: verifiedAmount,
          currency: intent.currency,
          type: isLatePayment ? 'LATE_PAYMENT_CAPTURE' : 'PAYMENT_CAPTURE',
          status: 'VERIFIED_WEBHOOK',
          reconciled: false,
          isPilot: intent.isPilot,
          createdAt: nowIso,
        });

        // 2. Payment allocation linking cash to order/invoice/obligation
        tx.set(db.collection('paymentAllocations').doc(allocId), {
          allocationId: allocId,
          transactionId: txId,
          paymentIntentId: intent.paymentIntentId,
          orderId: intent.orderId,
          invoiceId: intent.invoiceId,
          obligationId: intent.obligationId,
          amount: verifiedAmount,
          currency: intent.currency,
          createdAt: nowIso,
        });

        // 3. Balanced double-entry journal
        tx.set(
          db.collection('financialJournalEntries').doc(jId),
          buildBalancedJournalEntry({
            journalId: jId,
            entryType: 'PAYMENT_RECEIVED',
            organizationId: intent.organizationId,
            referenceId: intent.paymentIntentId,
            currency: intent.currency,
            description: `Verified webhook payment from ${providerId}${isLatePayment ? ' (LATE)' : ''}`,
            isPilot: intent.isPilot,
            createdBy: `webhook:${providerId}`,
            lines: [
              { accountCode: '1121', accountName: 'Cash / Provider Clearing', debit: verifiedAmount, credit: 0, currency: intent.currency },
              { accountCode: '1310', accountName: 'Accounts Receivable', debit: 0, credit: verifiedAmount, currency: intent.currency },
            ],
          })
        );

        // 4. Update order payment summary & receivable
        const orderRef = db.collection('orders').doc(intent.orderId);
        const orderSnap = await tx.get(orderRef);
        if (orderSnap.exists) {
          const ord = orderSnap.data() || {};
          const prevPaid = Number(ord.verifiedPaidAmount || 0);
          const approvedTotal = Number(ord.approvedTotal || ord.totalFirstPayment || intent.amount);
          const newOrderPaid = prevPaid + verifiedAmount;
          const newOrderRem = Math.max(0, approvedTotal - newOrderPaid);
          tx.update(orderRef, {
            verifiedPaidAmount: newOrderPaid,
            paymentRemainingAmount: newOrderRem,
            paymentSummaryStatus: newOrderRem === 0 ? 'PAID' : 'PARTIALLY_PAID',
            updatedAt: nowIso,
          });

          // 5. Internal partner commission accrual (DISABLED_PRECOMMERCIAL payout lock)
          if (ord.partnerUid && Number(ord.commissionRatePercent || 0) > 0) {
            const comm = computeProportionalCommission({
              totalOrderAmount: approvedTotal,
              verifiedPaidAmount: newOrderPaid,
              alreadyAccruedAmount: Number(ord.commissionAccruedAmount || 0),
              commissionRatePercent: Number(ord.commissionRatePercent),
              currency: intent.currency,
              hasValidReferral: Boolean(ord.partnerUid),
              partnerMembershipActive: ord.partnerMembershipActive === true,
              ruleApproved: ord.commissionRuleApproved === true,
              productEligible: ord.commissionProductEligible !== false,
            });
            if (comm.eligible && comm.accrualDelta > 0) {
              const commId = `comm_${crypto.randomBytes(6).toString('hex')}`;
              tx.set(db.collection('commissions').doc(commId), {
                commissionId: commId,
                orderId: intent.orderId,
                partnerUid: String(ord.partnerUid),
                amount: comm.accrualDelta,
                currency: intent.currency,
                payoutStatus: 'DISABLED_PRECOMMERCIAL',
                isPilot: intent.isPilot,
                createdAt: nowIso,
              });
            }
          }

          // 6. Marketplace supplier payable internal ledger only
          if (ord.supplierId) {
            const payable = computeMarketplacePayable({
              grossVerifiedPayment: verifiedAmount,
              platformFeePercent: Number(ord.platformFeePercent || 10),
              commissionAmount: 0,
              currency: intent.currency,
            });
            const payId = `spay_${crypto.randomBytes(6).toString('hex')}`;
            tx.set(db.collection('supplierPayables').doc(payId), {
              payableId: payId,
              supplierId: String(ord.supplierId),
              orderId: intent.orderId,
              transactionId: txId,
              amount: payable.supplierPayable,
              platformFee: payable.platformFee,
              currency: intent.currency,
              settlementMode: 'INTERNAL_LEDGER_ONLY',
              createdAt: nowIso,
            });
          }
        }

        // 7. Update invoice remaining balance when linked
        if (intent.invoiceId) {
          const invRef = db.collection('invoices').doc(intent.invoiceId);
          const invSnap = await tx.get(invRef);
          if (invSnap.exists) {
            const inv = invSnap.data() || {};
            const invPaid = Number(inv.amountPaid || 0) + verifiedAmount;
            const invTotal = Number(inv.amount || intent.amount);
            const invRem = Math.max(0, invTotal - invPaid);
            tx.update(invRef, {
              amountPaid: invPaid,
              amountRemaining: invRem,
              status: invRem === 0 ? 'PAID' : 'PARTIALLY_PAID',
              updatedAt: nowIso,
            });
          }
        }

        // 8. Update linked receivable if present
        const recRef = db.collection('receivables').doc(`rec_${intent.orderId}`);
        const recSnap = await tx.get(recRef);
        if (recSnap.exists) {
          const rec = recSnap.data() || {};
          const recRem = Math.max(0, Number(rec.amountRemaining || intent.amount) - verifiedAmount);
          tx.update(recRef, {
            amountRemaining: recRem,
            status: recRem === 0 ? 'SETTLED' : 'PARTIALLY_SETTLED',
            updatedAt: nowIso,
          });
        }
      }

      await emitPaymentOutboxEvent(
        db,
        targetStatus === 'PAID'
          ? 'PAYMENT_CONFIRMED'
          : targetStatus === 'PARTIALLY_PAID'
            ? 'PARTIAL_PAYMENT_RECEIVED'
            : 'PAYMENT_FAILED',
        params.correlationId,
        {
          paymentIntentId: intent.paymentIntentId,
          orderId: intent.orderId,
          amount: verifiedAmount,
          currency: verifiedCurrency,
          latePayment: isLatePayment,
        },
        tx
      );

      await appendFinancialAuditLog(
        db,
        {
          actorUid: `webhook:${providerId}`,
          action: isLatePayment ? 'PAYMENT_LATE_WEBHOOK_VERIFIED' : 'PAYMENT_WEBHOOK_VERIFIED',
          entityType: 'paymentIntent',
          entityId: intent.paymentIntentId,
          organizationId: intent.organizationId,
          correlationId: params.correlationId,
          detail: { targetStatus, verifiedAmount, verifiedCurrency, isLatePayment },
        },
        tx
      );

      return { outcome: targetStatus, intentId: intent.paymentIntentId };
    });

    await updateWebhookExecutionState(db, claim.docId, 'SUCCEEDED');
    return {
      accepted: true,
      duplicate: false,
      providerId,
      outcome: postingResult.outcome,
      paymentIntentId: postingResult.intentId,
      merchantReference: verifiedMerchantRef,
    };
  } catch (err) {
    await updateWebhookExecutionState(db, claim.docId, 'FAILED_FINAL', {
      errorMessage: err instanceof Error ? err.message : 'WEBHOOK_PROCESSING_FAILED',
    });
    throw err;
  }
}

export async function listPaymentIntentsForActor(
  actor: AuthenticatedActor,
  options?: { organizationId?: string | null; limit?: number; cursor?: string | null }
) {
  assertActiveAuthenticatedActor(actor);
  const scopedOrgId = resolveScopedOrganizationId(actor, options?.organizationId, {
    allowUnscopedPersonal: true,
  });
  const limit = Math.max(1, Math.min(100, options?.limit ?? 25));
  const db = getDb();

  let q: FirebaseFirestore.Query = db.collection('paymentIntents');
  if (!isGlobalAdminActor(actor)) {
    q = scopedOrgId
      ? q.where('organizationId', '==', scopedOrgId)
      : q.where('customerId', '==', actor.uid);
  } else if (scopedOrgId) {
    q = q.where('organizationId', '==', scopedOrgId);
  }

  q = q.orderBy('createdAt', 'desc').limit(limit + 1);
  if (options?.cursor) {
    q = q.startAfter(options.cursor);
  }

  const snap = await q.get();
  const hasMore = snap.docs.length > limit;
  const pageDocs = hasMore ? snap.docs.slice(0, limit) : snap.docs;
  const nextCursor = hasMore ? String(pageDocs[pageDocs.length - 1].data()?.createdAt || '') : null;

  return {
    items: pageDocs.map((d) => toSafePaymentIntentDto(d.data() as PaymentIntentRecord)),
    nextCursor,
    hasMore,
  };
}

export async function listTransactionsForActor(
  actor: AuthenticatedActor,
  options?: { organizationId?: string | null; limit?: number }
) {
  assertActiveAuthenticatedActor(actor);
  const scopedOrgId = resolveScopedOrganizationId(actor, options?.organizationId, {
    allowUnscopedPersonal: true,
  });
  const limit = Math.max(1, Math.min(100, options?.limit ?? 25));
  const db = getDb();
  let q: FirebaseFirestore.Query = db.collection('paymentTransactions');
  if (!isGlobalAdminActor(actor)) {
    assertPaymentPermission(actor, 'PAYMENT_VIEW', scopedOrgId);
    if (!scopedOrgId) throw new AppError(403, 'FORBIDDEN', 'Cần phạm vi tổ chức hợp lệ.');
    q = q.where('organizationId', '==', scopedOrgId);
  } else if (scopedOrgId) {
    q = q.where('organizationId', '==', scopedOrgId);
  }
  const snap = await q.orderBy('createdAt', 'desc').limit(limit).get();
  return { items: snap.docs.map((d) => d.data()) };
}

export async function listAuditLogsForActor(
  actor: AuthenticatedActor,
  options?: { organizationId?: string | null; limit?: number }
) {
  assertPaymentPermission(actor, 'PAYMENT_VIEW', options?.organizationId);
  const scopedOrgId = resolveScopedOrganizationId(actor, options?.organizationId, {
    allowUnscopedPersonal: isGlobalAdminActor(actor),
  });
  const limit = Math.max(1, Math.min(100, options?.limit ?? 50));
  const db = getDb();
  let q: FirebaseFirestore.Query = db.collection('financialAuditLogs');
  if (!isGlobalAdminActor(actor) && scopedOrgId) {
    q = q.where('organizationId', '==', scopedOrgId);
  } else if (scopedOrgId) {
    q = q.where('organizationId', '==', scopedOrgId);
  }
  const snap = await q.orderBy('createdAt', 'desc').limit(limit).get();
  return { items: snap.docs.map((d) => redactPaymentSecrets(d.data())) };
}

/**
 * Unbounded bank CSV duplicate detection using direct document lookups in `bankStatementTransactions`.
 * Never silently misses duplicates past 500 records!
 */
export async function runReconciliationCsvDryRun(
  actor: AuthenticatedActor,
  body: Record<string, unknown>
) {
  const orgId = typeof body.organizationId === 'string' ? body.organizationId : null;
  assertPaymentPermission(actor, 'PAYMENT_RECONCILE', orgId);
  const csvText = typeof body.csvText === 'string' ? body.csvText : '';
  const db = getDb();

  // Extract candidate bankTxIds from CSV to perform exact O(N) lookups instead of capped scan
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const existingBankTxIds = new Set<string>();
  const candidateIds: string[] = [];
  for (let i = 1; i < lines.length; i++) {
    const firstCol = lines[i].split(',')[0]?.trim().replace(/^"|"$/g, '');
    if (firstCol) candidateIds.push(firstCol);
  }

  for (let i = 0; i < candidateIds.length; i += 20) {
    const slice = candidateIds.slice(i, i + 20);
    const refs = slice.map((id) =>
      db.collection('bankStatementTransactions').doc(crypto.createHash('sha256').update(id).digest('hex'))
    );
    if (refs.length > 0) {
      const snaps = await db.getAll(...refs);
      snaps.forEach((s, idx) => {
        if (s.exists) existingBankTxIds.add(slice[idx]);
      });
    }
  }

  // Paginate expected intents (never silently cap at 500)
  const expectedPayments: Array<{
    paymentIntentId: string;
    merchantReference: string;
    amount: number;
    currency: string;
    paymentStatus: PaymentStatus;
  }> = [];

  let cursor: FirebaseFirestore.QueryDocumentSnapshot | null = null;
  while (true) {
    let q: FirebaseFirestore.Query = db.collection('paymentIntents').limit(500);
    if (orgId) q = q.where('organizationId', '==', orgId);
    if (cursor) q = q.startAfter(cursor);
    const snap = await q.get();
    if (snap.empty) break;
    for (const d of snap.docs) {
      const data = d.data() as PaymentIntentRecord;
      expectedPayments.push({
        paymentIntentId: data.paymentIntentId,
        merchantReference: data.merchantReference,
        amount: data.amountRemaining || data.amount,
        currency: data.currency,
        paymentStatus: data.paymentStatus,
      });
    }
    if (snap.docs.length < 500) break;
    cursor = snap.docs[snap.docs.length - 1];
  }

  const dryRun = dryRunBankReconciliationCsv({ csvText, existingBankTxIds, expectedPayments });
  return { ...dryRun, unboundedDuplicateCheck: true };
}

export async function approveReconciliationBatch(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  const batchId = typeof body.batchId === 'string' ? body.batchId.trim() : '';
  if (!batchId) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu batchId đối soát.');
  const db = getDb();
  const batchRef = db.collection('reconciliationBatches').doc(batchId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(batchRef);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy lô đối soát.');
    const batch = snap.data() || {};
    const orgId = typeof batch.organizationId === 'string' ? batch.organizationId : null;
    assertPaymentPermission(actor, 'PAYMENT_RECONCILE', orgId);

    // Maker-checker enforced: approver cannot be batch creator
    if (batch.createdByUid === actor.uid) {
      throw new AppError(409, 'CONFLICT', 'Người phê duyệt lô đối soát không được trùng với người tạo (Maker-Checker).');
    }
    if (batch.status === 'APPROVED') {
      throw new AppError(409, 'CONFLICT', 'Lô đối soát này đã được phê duyệt.');
    }

    const nowIso = new Date().toISOString();
    tx.update(batchRef, {
      status: 'APPROVED',
      approvedByUid: actor.uid,
      approvedAt: nowIso,
      updatedAt: nowIso,
    });

    const matches = Array.isArray(batch.matchedItems) ? batch.matchedItems : [];
    for (const m of matches) {
      if (m && typeof m.paymentIntentId === 'string' && typeof m.bankTxId === 'string') {
        const bKey = crypto.createHash('sha256').update(m.bankTxId).digest('hex');
        tx.set(db.collection('bankStatementTransactions').doc(bKey), {
          bankTxId: m.bankTxId,
          batchId,
          paymentIntentId: m.paymentIntentId,
          amount: Number(m.amount || 0),
          currency: String(m.currency || 'VND'),
          reconciledAt: nowIso,
          approvedByUid: actor.uid,
        });
        tx.update(db.collection('paymentIntents').doc(m.paymentIntentId), {
          reconciled: true,
          reconciledAt: nowIso,
          reconciliationBatchId: batchId,
          updatedAt: nowIso,
        });
      }
    }

    await appendFinancialAuditLog(
      db,
      {
        actorUid: actor.uid,
        action: 'RECONCILIATION_BATCH_APPROVED',
        entityType: 'reconciliationBatch',
        entityId: batchId,
        organizationId: orgId,
        correlationId,
        detail: { matchedCount: matches.length },
      },
      tx
    );
    return { batchId, status: 'APPROVED', matchedCount: matches.length, approvedAt: nowIso };
  });
}

export async function createRefundRequest(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  assertActiveAuthenticatedActor(actor);
  const paymentIntentId = typeof body.paymentIntentId === 'string' ? body.paymentIntentId.trim() : '';
  const amount = Math.round(Number(body.amount || 0));
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!paymentIntentId || !reason) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu paymentIntentId hoặc lý do hoàn tiền.');
  }

  const db = getDb();
  const intentSnap = await db.collection('paymentIntents').doc(paymentIntentId).get();
  if (!intentSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent.');
  const intent = intentSnap.data() as PaymentIntentRecord;

  assertResourceAccess(
    actor,
    { ownerUid: intent.customerId, organizationId: intent.organizationId },
    { allowOwner: true, readAllPermission: 'REFUND_REQUEST' }
  );

  if (intent.amountPaid <= 0) {
    throw new AppError(409, 'REFUND_VALIDATION_FAILED', 'Giao dịch chưa có số tiền đã xác nhận để hoàn.');
  }
  const available = intent.amountPaid - (intent.amountRefunded || 0);
  if (!isValidMinorUnitAmount(amount, intent.currency, false) || amount > available) {
    throw new AppError(
      400,
      'REFUND_VALIDATION_FAILED',
      `Số tiền hoàn vượt quá số tiền có thể hoàn (${available} ${intent.currency}).`
    );
  }

  const refundId = `ref_${crypto.randomBytes(8).toString('hex')}`;
  const nowIso = new Date().toISOString();
  const record = {
    refundId,
    paymentIntentId,
    orderId: intent.orderId,
    organizationId: intent.organizationId,
    customerId: intent.customerId,
    requestedByUid: actor.uid,
    amount,
    verifiedPaidAmount: intent.amountPaid,
    alreadyRefundedAmount: intent.amountRefunded || 0,
    currency: intent.currency,
    reason,
    status: 'REQUESTED' as RefundStatus,
    evidenceId: null,
    isPilot: intent.isPilot,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  await db.collection('refundRequests').doc(refundId).set(record);
  await appendFinancialAuditLog(db, {
    actorUid: actor.uid,
    action: 'REFUND_REQUESTED',
    entityType: 'refundRequest',
    entityId: refundId,
    organizationId: intent.organizationId,
    correlationId,
    detail: { paymentIntentId, amount, currency: intent.currency, reason },
  });
  return record;
}

export async function recordVerifiedRefundEvidence(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  const refundId = typeof body.refundId === 'string' ? body.refundId.trim() : '';
  const bankReference = typeof body.bankReference === 'string' ? body.bankReference.trim() : '';
  const evidenceType = typeof body.evidenceType === 'string' ? body.evidenceType.trim() : 'BANK_TRANSFER_RECEIPT';
  if (!refundId || !bankReference) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu refundId hoặc bankReference.');
  }
  const db = getDb();
  const refundSnap = await db.collection('refundRequests').doc(refundId).get();
  if (!refundSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu hoàn tiền.');
  const refund = refundSnap.data() || {};
  const orgId = typeof refund.organizationId === 'string' ? refund.organizationId : null;
  assertPaymentPermission(actor, 'REFUND_APPROVE', orgId);

  const evidenceId = `revi_${crypto.randomBytes(8).toString('hex')}`;
  const nowIso = new Date().toISOString();
  const record = {
    evidenceId,
    refundId,
    bankReference,
    evidenceType,
    amount: Number(refund.amount || 0),
    currency: String(refund.currency || 'VND'),
    verifiedByUid: actor.uid,
    verifiedAt: nowIso,
  };
  await db.collection('refundEvidence').doc(evidenceId).set(record);
  await appendFinancialAuditLog(db, {
    actorUid: actor.uid,
    action: 'REFUND_EVIDENCE_RECORDED',
    entityType: 'refundEvidence',
    entityId: evidenceId,
    organizationId: orgId,
    correlationId,
    detail: { refundId, bankReference, evidenceType },
  });
  return record;
}

export async function approveRefundRequest(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  const refundId = typeof body.refundId === 'string' ? body.refundId.trim() : '';
  const nextStatus = String(body.nextStatus || 'APPROVED').trim().toUpperCase() as RefundStatus;
  if (!refundId) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu refundId.');

  const flags = getServerPaymentFeatureFlags();
  if (flags.AUTO_REFUND_ENABLED) {
    throw new AppError(403, 'FORBIDDEN', 'Auto-refund bị cấm trong chế độ tiền thương mại.');
  }

  const db = getDb();
  const ref = db.collection('refundRequests').doc(refundId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu hoàn tiền.');
    const r = snap.data() || {};
    const orgId = typeof r.organizationId === 'string' ? r.organizationId : null;
    assertPaymentPermission(actor, 'REFUND_APPROVE', orgId);

    // Server-side evidence verification: arbitrary string is NOT accepted!
    let verifiedEvidenceId: string | null = null;
    if (nextStatus === 'CONFIRMED') {
      const evId = typeof body.evidenceId === 'string' ? body.evidenceId.trim() : '';
      if (!evId) {
        throw new AppError(
          400,
          'VERIFIED_EVIDENCE_REQUIRED',
          'Không thể xác nhận hoàn tiền khi thiếu evidenceId đã được lưu trên máy chủ.'
        );
      }
      const evSnap = await tx.get(db.collection('refundEvidence').doc(evId));
      if (!evSnap.exists) {
        throw new AppError(400, 'EVIDENCE_NOT_VERIFIED', 'Bằng chứng hoàn tiền không tồn tại trên hệ thống.');
      }
      const ev = evSnap.data() || {};
      if (
        ev.refundId !== refundId ||
        Number(ev.amount) !== Number(r.amount) ||
        String(ev.currency).toUpperCase() !== String(r.currency).toUpperCase()
      ) {
        throw new AppError(
          409,
          'EVIDENCE_NOT_VERIFIED',
          'Bằng chứng hoàn tiền không khớp refundId, số tiền hoặc tiền tệ.'
        );
      }
      verifiedEvidenceId = evId;
    }

    const decision = validateRefundDecision({
      currentStatus: (r.status || 'REQUESTED') as RefundStatus,
      nextStatus,
      requestedByUid: String(r.requestedByUid || ''),
      actorUid: actor.uid,
      refundAmount: Number(r.amount || 0),
      verifiedPaidAmount: Number(r.verifiedPaidAmount || 0),
      alreadyRefundedAmount: Number(r.alreadyRefundedAmount || 0),
      currency: String(r.currency || 'VND'),
      hasVerifiedEvidence: Boolean(verifiedEvidenceId),
    });
    if (!decision.allowed) {
      throw new AppError(409, 'REFUND_VALIDATION_FAILED', decision.reason || 'Refund rejected.');
    }

    const nowIso = new Date().toISOString();
    tx.update(ref, {
      status: nextStatus,
      decidedByUid: actor.uid,
      evidenceId: verifiedEvidenceId,
      updatedAt: nowIso,
    });

    // Full reversal posting on CONFIRMED refund
    if (nextStatus === 'CONFIRMED' && typeof r.paymentIntentId === 'string') {
      const intentRef = db.collection('paymentIntents').doc(r.paymentIntentId);
      const intentSnap = await tx.get(intentRef);
      if (intentSnap.exists) {
        const intent = intentSnap.data() as PaymentIntentRecord;
        const newRefunded = (intent.amountRefunded || 0) + Number(r.amount || 0);
        const nextIntentStatus: PaymentStatus =
          newRefunded >= intent.amountPaid ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
        tx.update(intentRef, {
          amountRefunded: newRefunded,
          paymentStatus: nextIntentStatus,
          updatedAt: nowIso,
        });
        const jId = `jrn_rev_${crypto.randomBytes(6).toString('hex')}`;
        tx.set(
          db.collection('financialJournalEntries').doc(jId),
          buildReversalJournalEntry({
            journalId: jId,
            originalReferenceId: refundId,
            organizationId: orgId,
            amount: Number(r.amount || 0),
            currency: String(r.currency || 'VND'),
            isPilot: Boolean(r.isPilot),
            createdBy: actor.uid,
            reason: String(r.reason || refundId),
          })
        );
      }
    }

    await appendFinancialAuditLog(
      db,
      {
        actorUid: actor.uid,
        action: `REFUND_${nextStatus}`,
        entityType: 'refundRequest',
        entityId: refundId,
        organizationId: orgId,
        correlationId,
        detail: { amount: r.amount, currency: r.currency, nextStatus, evidenceId: verifiedEvidenceId },
      },
      tx
    );
    return { refundId, status: nextStatus, evidenceId: verifiedEvidenceId, updatedAt: nowIso };
  });
}

/**
 * Unbounded paginated Finance Overview KPI aggregation (fixes the 200-doc cap).
 * Excludes pilot, mock, and sandbox records from commercial KPI totals.
 */
export async function getFinanceOverview(actor: AuthenticatedActor, requestedOrgId?: string | null) {
  const scopedOrgId = resolveScopedOrganizationId(actor, requestedOrgId, {
    allowUnscopedPersonal: isGlobalAdminActor(actor),
  });
  assertPaymentPermission(actor, 'PAYMENT_VIEW', scopedOrgId);
  const db = getDb();

  const records: FinanceKpiRecord[] = [];
  let intentCursor: FirebaseFirestore.QueryDocumentSnapshot | null = null;
  while (true) {
    let q: FirebaseFirestore.Query = db.collection('paymentIntents').limit(500);
    if (scopedOrgId) q = q.where('organizationId', '==', scopedOrgId);
    if (intentCursor) q = q.startAfter(intentCursor);
    const snap = await q.get();
    if (snap.empty) break;
    for (const d of snap.docs) {
      const x = d.data() as PaymentIntentRecord;
      records.push({
        orderId: x.orderId,
        currency: x.currency,
        grossOrderValue: x.amount,
        billedAmount: x.amount,
        verifiedCashCollected: x.amountPaid,
        outstandingReceivable: x.amountRemaining,
        refundAmount: x.amountRefunded,
        paymentStatus: x.paymentStatus,
        providerId: x.providerId,
        environment: x.environment,
        isPilot: x.isPilot,
        reconciled: Boolean(x.reconciled),
      });
    }
    if (snap.docs.length < 500) break;
    intentCursor = snap.docs[snap.docs.length - 1];
  }

  const receivables: ReceivableItem[] = [];
  let recCursor: FirebaseFirestore.QueryDocumentSnapshot | null = null;
  while (true) {
    let q: FirebaseFirestore.Query = db.collection('receivables').limit(500);
    if (scopedOrgId) q = q.where('organizationId', '==', scopedOrgId);
    if (recCursor) q = q.startAfter(recCursor);
    const snap = await q.get();
    if (snap.empty) break;
    for (const d of snap.docs) {
      receivables.push(d.data() as ReceivableItem);
    }
    if (snap.docs.length < 500) break;
    recCursor = snap.docs[snap.docs.length - 1];
  }

  const kpis = aggregateFinanceKpisByCurrency(records);
  const vndReceivables = receivables.filter((r) => r.currency === 'VND');
  return {
    flags: getServerPaymentFeatureFlags(),
    providers: listSafeProviderDescriptors(),
    kpis,
    scannedIntentCount: records.length,
    agingVnd: vndReceivables.length > 0 ? computeReceivableAging(vndReceivables, 'VND') : null,
    ecosystemApps: ECOSYSTEM_PAYMENT_APPS,
  };
}

/**
 * Hardened Ecosystem payment request validator (V3.9.6):
 * Requires real HMAC-SHA256 signature, timestamp window, registered app, and server-verified consent.
 * Never accepts arbitrary non-empty strings or client boolean `hasConsent`.
 */
export function validateEcosystemPaymentRequest(params: {
  appId: string;
  organizationId: string;
  correlationId: string;
  idempotencyKey: string;
  timestampIso: string;
  rawPayload: string;
  signature: string;
  sharedSecretOverride?: string;
  persistedConsentActive?: boolean;
}) {
  const known = ECOSYSTEM_PAYMENT_APPS.find((a) => a.appId === params.appId);
  if (!known) {
    throw new AppError(403, 'UNKNOWN_ECOSYSTEM_APP', 'Ứng dụng hệ sinh thái chưa được phê duyệt.');
  }
  const secret =
    params.sharedSecretOverride ??
    process.env[`ECOSYSTEM_SECRET_${known.appId.toUpperCase()}`] ??
    process.env.ECOSYSTEM_HMAC_SECRET ??
    '';

  const auth = verifyEcosystemHmacEnvelope({
    appId: params.appId,
    organizationId: params.organizationId,
    correlationId: params.correlationId,
    idempotencyKey: params.idempotencyKey,
    timestampIso: params.timestampIso,
    rawPayload: params.rawPayload,
    signature: params.signature,
    sharedSecret: secret,
  });
  if (!auth.valid) {
    throw new AppError(401, 'ECOSYSTEM_AUTH_FAILED', auth.reason || 'Xác thực HMAC hệ sinh thái thất bại.');
  }
  if (!params.persistedConsentActive) {
    throw new AppError(403, 'CONSENT_REQUIRED', 'Thiếu ủy quyền hợp đồng đã xác minh trên máy chủ cho tổ chức này.');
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

export async function validateEcosystemPaymentRequestWithDb(params: {
  appId: string;
  organizationId: string;
  correlationId: string;
  idempotencyKey: string;
  timestampIso: string;
  rawPayload: string;
  signature: string;
}) {
  const db = getDb();
  const replayKey = `eco_${crypto.createHash('sha256').update(`${params.appId}::${params.idempotencyKey}`).digest('hex')}`;
  const replayRef = db.collection('idempotencyKeys').doc(replayKey);
  const existingReplay = await replayRef.get();
  if (existingReplay.exists) {
    throw new AppError(409, 'REPLAY_DETECTED', 'Yêu cầu hệ sinh thái này đã được xử lý trước đó.');
  }

  const consentSnap = await db
    .collection('ecosystemConsents')
    .doc(`${params.appId}_${params.organizationId}`)
    .get();
  const consentActive = Boolean(consentSnap.exists && consentSnap.data()?.status === 'ACTIVE');

  const res = validateEcosystemPaymentRequest({
    ...params,
    persistedConsentActive: consentActive,
  });

  await replayRef.set({
    appId: params.appId,
    organizationId: params.organizationId,
    correlationId: params.correlationId,
    createdAt: new Date().toISOString(),
  });
  return res;
}
