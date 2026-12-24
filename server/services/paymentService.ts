import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import {
  canTransitionPaymentStatus,
  ECOSYSTEM_PAYMENT_APPS,
  isStrictIntegerMinorUnitAmount,
  isValidMinorUnitAmount,
  PAYMENT_PROVIDER_MAP,
  VALID_OBLIGATION_TYPES,
  type BillingObligationType,
  type FinancialScope,
  type PaymentAutomationEvent,
  type PaymentEnvironmentMode,
  type PaymentProviderId,
  type PaymentStatus,
  type ProviderVerificationRecord,
  type RefundEvidenceStatus,
  type RefundStatus,
} from '../../src/data/paymentCore.js';
import { getServerPaymentFeatureFlags, isValidPayOsMerchantAccountNumber } from '../envConfig.js';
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
  claimWebhookIdempotency,
  updateWebhookExecutionState,
  verifyWebhookSignatureAndEnvelope,
} from '../lib/webhookSecurity.js';
import {
  aggregateCanonicalFinanceKpis,
  aggregateFinanceKpisByCurrency,
  buildBalancedJournalEntry,
  buildDeterministicPostingIds,
  buildObligationReservationDocId,
  buildReversalJournalEntry,
  buildScopedIdempotencyFingerprint,
  computeFreshRefundableBalance,
  computeMarketplacePayable,
  computeProportionalCommission,
  computeReceivableAging,
  computeScopedIdempotencyKey,
  deriveCanonicalFinancialScope,
  dryRunBankReconciliationCsv,
  evaluateProviderCreationLease,
  isScopeCompatible,
  resolveCanonicalBillingObligation,
  validateCorporateCreditUsage,
  validateEvidenceVerification,
  validateInvoiceObligationOwnership,
  validateProviderReadinessPolicy,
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
  financialScope: FinancialScope;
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
  if (providerId === 'PAYOS') {
    const payosMerchant = (process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER || '').trim();
    if (!isValidPayOsMerchantAccountNumber(payosMerchant)) {
      throw new AppError(
        403,
        'MERCHANT_MISMATCH',
        'Thiếu hoặc không hợp lệ PAYOS_MERCHANT_ACCOUNT_NUMBER cho giao dịch payOS LIVE (không chấp nhận fallback payos_default hoặc COMPANY_BANK_ACCOUNT).'
      );
    }
    return payosMerchant;
  }
  if (providerId === 'VIETQR' || providerId === 'BANK_TRANSFER') {
    const bankAcct = (process.env.COMPANY_BANK_ACCOUNT || '').trim();
    if (!bankAcct) {
      throw new AppError(
        403,
        'PROVIDER_NOT_CONFIGURED',
        'Chưa cấu hình COMPANY_BANK_ACCOUNT hợp lệ cho giao dịch ngân hàng LIVE.'
      );
    }
    return bankAcct;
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
  financialScope?: FinancialScope;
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
    financialScope:
      params.financialScope ||
      deriveCanonicalFinancialScope({
        environment: params.environment,
        orderIsPilot: params.isPilot,
      }),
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

function hasImmutablePricingSnapshot(order: Record<string, unknown>): boolean {
  if (order.pricingSnapshotApproved === true) return true;
  const hasSnapshotId = typeof order.pricingSnapshotId === 'string' && order.pricingSnapshotId.trim().length > 0;
  return hasSnapshotId && order.priceApproved === true;
}

function readStrictOrderTotal(order: Record<string, unknown>, currency: string): number {
  const raw = order.approvedTotal !== undefined ? order.approvedTotal : order.totalFirstPayment;
  if (!isStrictIntegerMinorUnitAmount(raw, currency, false)) {
    throw new AppError(
      400,
      'INVALID_ORDER_AMOUNT',
      'Tổng giá trị đơn hàng đã duyệt phải là số nguyên dương theo đơn vị nhỏ nhất của tiền tệ (không tự làm tròn số lẻ).'
    );
  }
  return raw;
}

async function resolveCurrentProviderConfigVersion(
  db: Firestore,
  providerId: PaymentProviderId,
  merchantAccountId: string,
  environment: PaymentEnvironmentMode
): Promise<{ configVersion: string; record: ProviderVerificationRecord | null }> {
  if (environment !== 'live') {
    return { configVersion: 'non_live', record: null };
  }
  const verDocId = `${providerId}_${environment}_${merchantAccountId}`;
  const [acctSnap, verSnap] = await Promise.all([
    db.collection('merchantAccounts').doc(merchantAccountId).get(),
    db.collection('providerVerifications').doc(verDocId).get(),
  ]);
  const configVersion = acctSnap.exists
    ? String(acctSnap.data()?.configurationVersion || 'v1')
    : String(process.env.PAYMENT_CONFIG_VERSION || 'v1');
  const record = verSnap.exists ? (verSnap.data() as ProviderVerificationRecord) : null;
  return { configVersion, record };
}

/**
 * Computes canonical payable billing obligations for an order (used by checkout UI & Customer Billing Center).
 * Strictly isolates MOCK / SANDBOX / PILOT / LIVE scopes so mock/sandbox payments NEVER reduce live balances.
 */
export async function resolveOrderObligationsForActor(
  actor: AuthenticatedActor,
  orderId: string,
  environment: PaymentEnvironmentMode = 'live'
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

  const financialScope = deriveCanonicalFinancialScope({
    environment,
    orderIsPilot: order.isPilot === true,
    orderDataScope: typeof order.dataScope === 'string' ? order.dataScope : null,
    orderFinancialScope: typeof order.financialScope === 'string' ? (order.financialScope as FinancialScope) : null,
  });

  const intentsSnap = await db
    .collection('paymentIntents')
    .where('orderId', '==', orderId)
    .get();

  let verifiedPaid = 0;
  let activePending = 0;
  for (const doc of intentsSnap.docs) {
    const intent = doc.data() as PaymentIntentRecord;
    // STRICT FinancialScope isolation (V3.9.7 P0): never let mock/sandbox reduce live balances!
    if (!isScopeCompatible(financialScope, intent.financialScope, intent.environment)) continue;
    verifiedPaid += Math.max(0, intent.amountPaid || 0);
    if (
      intent.paymentStatus === 'CREATED' ||
      intent.paymentStatus === 'PENDING' ||
      intent.paymentStatus === 'PROVIDER_REQUEST_PENDING' ||
      intent.paymentStatus === 'PROVIDER_REQUEST_PROCESSING'
    ) {
      activePending += Math.max(0, intent.amountRemaining || intent.amount || 0);
    }
  }

  const currency = String(order.currency || '').trim().toUpperCase();
  if (!currency) throw new AppError(400, 'INVALID_CURRENCY', 'Đơn hàng thiếu mã tiền tệ chuẩn.');
  const approvedOrderTotal = readStrictOrderTotal(order, currency);
  const pricingSnapshotApproved = hasImmutablePricingSnapshot(order);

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

  if (order.depositAmount !== undefined && order.depositAmount !== null && verifiedPaid === 0) {
    if (isStrictIntegerMinorUnitAmount(order.depositAmount, currency, false)) {
      obligations.push(
        resolveCanonicalBillingObligation({
          orderId,
          orderStatus: String(order.status || ''),
          currency,
          obligationType: 'deposit',
          pricingSnapshotApproved,
          approvedOrderTotal,
          depositAmount: order.depositAmount,
          verifiedPaidAmount: verifiedPaid,
          activePendingAmount: activePending,
        })
      );
    }
  }

  return {
    orderId,
    currency,
    financialScope,
    approvedOrderTotal,
    verifiedPaid,
    activePending,
    pricingSnapshotApproved,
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
    body.currency !== undefined ||
    body.isPilot !== undefined ||
    body.financialScope !== undefined
  ) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Không được gửi amount, total, discount, tax, currency, isPilot hoặc financialScope từ trình khách.'
    );
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  const rawObligationType = typeof body.obligationType === 'string' ? body.obligationType.trim() : 'initial_payment';
  if (!VALID_OBLIGATION_TYPES.has(rawObligationType as BillingObligationType)) {
    throw new AppError(400, 'INVALID_OBLIGATION_TYPE', `Loại nghĩa vụ thanh toán không được hỗ trợ: ${rawObligationType}`);
  }
  const obligationType = rawObligationType as BillingObligationType;
  const invoiceId = typeof body.invoiceId === 'string' ? body.invoiceId.trim() : null;
  const milestoneId = typeof body.milestoneId === 'string' ? body.milestoneId.trim() : null;

  if (!orderId || !idempotencyKey) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu orderId hoặc idempotencyKey.');
  }

  const db = getDb();
  const merchantAccountId = resolveDefaultMerchantAccountId(providerId, environment);

  // Enforce identical provider readiness policy on direct API calls as checkout eligibility (§12)
  if (environment === 'live' && providerId === 'PAYOS') {
    const { configVersion, record } = await resolveCurrentProviderConfigVersion(db, providerId, merchantAccountId, environment);
    const readiness = validateProviderReadinessPolicy({
      providerId,
      environment,
      merchantAccountId,
      currentConfigVersion: configVersion,
      record,
    });
    if (!readiness.verified) {
      throw new AppError(
        403,
        'PROVIDER_NOT_VERIFIED',
        `Cổng ${providerId} chưa có bản ghi xác minh hợp lệ cho phiên bản cấu hình hiện tại (${readiness.reason}).`
      );
    }
  }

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

  const orgId = typeof order.organizationId === 'string' ? order.organizationId : null;
  const canonicalCurrency = String(order.currency || '').trim().toUpperCase();
  if (!canonicalCurrency) {
    throw new AppError(400, 'INVALID_CURRENCY', 'Đơn hàng thiếu mã tiền tệ chuẩn.');
  }
  const financialScope = deriveCanonicalFinancialScope({
    environment,
    orderIsPilot: order.isPilot === true,
    orderDataScope: typeof order.dataScope === 'string' ? order.dataScope : null,
    orderFinancialScope: typeof order.financialScope === 'string' ? (order.financialScope as FinancialScope) : null,
  });

  // Strict invoice ownership, org, currency, scope, status & balance validation (V3.9.7 §03)
  let invoiceData: Record<string, unknown> | null = null;
  let validatedInvoiceRemaining: number | null = null;
  if (obligationType === 'approved_invoice') {
    if (!invoiceId) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu invoiceId cho nghĩa vụ thanh toán hóa đơn.');
    }
    const invSnap = await db.collection('invoices').doc(invoiceId).get();
    if (!invSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy hóa đơn.');
    invoiceData = invSnap.data() || {};
    const ownership = validateInvoiceObligationOwnership({
      invoice: invoiceData,
      expectedOrderId: orderId,
      expectedOrganizationId: orgId,
      expectedCurrency: canonicalCurrency,
      expectedScope: financialScope,
    });
    if (!ownership.valid) {
      throw new AppError(409, 'INVOICE_OWNERSHIP_INVALID', ownership.reason || 'Hóa đơn không hợp lệ.');
    }
    validatedInvoiceRemaining = ownership.amountRemaining;
  }

  const approvedOrderTotal = readStrictOrderTotal(order, canonicalCurrency);
  const pricingSnapshotApproved = hasImmutablePricingSnapshot(order);

  // Scoped idempotency pre-check key
  const idemScopeKey = computeScopedIdempotencyKey({
    environment,
    providerId,
    merchantAccountId,
    organizationId: orgId,
    customerId: actor.uid,
    operationType: 'create_payment_intent',
    idempotencyKey,
  });

  const idemRef = db.collection('idempotencyKeys').doc(idemScopeKey);

  // ATOMIC transaction: read intents/order/invoice/idempotency/obligationReservation BEFORE ALL WRITES!
  const persisted = await db.runTransaction(async (tx) => {
    const txIdem = await tx.get(idemRef);
    const txOrderSnap = await tx.get(db.collection('orders').doc(orderId));
    if (!txOrderSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Đơn hàng không tồn tại.');
    const txOrder = txOrderSnap.data() || {};

    let txInvRemaining = validatedInvoiceRemaining;
    if (obligationType === 'approved_invoice' && invoiceId) {
      const txInvSnap = await tx.get(db.collection('invoices').doc(invoiceId));
      if (!txInvSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Hóa đơn không tồn tại.');
      const check = validateInvoiceObligationOwnership({
        invoice: txInvSnap.data() || {},
        expectedOrderId: orderId,
        expectedOrganizationId: orgId,
        expectedCurrency: canonicalCurrency,
        expectedScope: financialScope,
      });
      if (!check.valid) {
        throw new AppError(409, 'INVOICE_OWNERSHIP_INVALID', check.reason || 'Hóa đơn không hợp lệ.');
      }
      txInvRemaining = check.amountRemaining;
    }

    // Recompute verified paid strictly inside this financialScope
    const verifiedPaidAmount = isStrictIntegerMinorUnitAmount(
      financialScope === 'LIVE' ? txOrder.verifiedPaidAmount : txOrder[`verifiedPaidAmount_${financialScope}`],
      canonicalCurrency,
      true
    )
      ? Number(financialScope === 'LIVE' ? txOrder.verifiedPaidAmount : txOrder[`verifiedPaidAmount_${financialScope}`])
      : 0;

    const candidateObligation = resolveCanonicalBillingObligation({
      orderId,
      orderStatus: String(txOrder.status || ''),
      currency: canonicalCurrency,
      obligationType,
      invoiceId,
      invoiceStatus: invoiceData ? String(invoiceData.status || '') : null,
      invoiceAmountRemaining: txInvRemaining,
      milestoneId,
      milestoneApproved: Boolean(
        txOrder.milestones?.find?.((m: { id?: string; approved?: boolean }) => m.id === milestoneId)?.approved
      ),
      milestoneAmountRemaining: txOrder.milestones?.find?.(
        (m: { id?: string; amountRemaining?: number }) => m.id === milestoneId
      )?.amountRemaining ?? null,
      pricingSnapshotApproved,
      approvedOrderTotal,
      depositAmount: txOrder.depositAmount ?? null,
      verifiedPaidAmount,
      activePendingAmount: 0,
      partialPaymentApproved: Boolean(txOrder.partialPaymentApproved),
      approvedPartialAmount: txOrder.approvedPartialAmount ?? null,
      renewalDue: Boolean(txOrder.renewalDue),
      renewalAmount: txOrder.renewalAmount ?? null,
    });

    if (!candidateObligation.valid) {
      throw new AppError(400, 'OBLIGATION_INVALID', candidateObligation.reason || 'Nghĩa vụ thanh toán không hợp lệ.');
    }

    const requestFingerprint = buildScopedIdempotencyFingerprint({
      environment,
      providerId,
      merchantAccountId,
      organizationId: orgId,
      customerId: actor.uid,
      orderId,
      obligationId: candidateObligation.obligationId,
      operationType: 'create_payment_intent',
      idempotencyKey,
      amount: candidateObligation.payableAmount,
      currency: candidateObligation.currency,
    });

    if (txIdem.exists) {
      const txIdemData = txIdem.data() || {};
      if (txIdemData.requestFingerprint !== requestFingerprint) {
        throw new AppError(409, 'IDEMPOTENCY_PAYLOAD_MISMATCH', 'idempotencyKey đã được dùng với thông số giao dịch khác.');
      }
      const existingId = String(txIdemData.paymentIntentId || '');
      const existingDoc = await tx.get(db.collection('paymentIntents').doc(existingId));
      if (existingDoc.exists) {
        const existingIntent = existingDoc.data() as PaymentIntentRecord;
        assertResourceAccess(
          actor,
          { ownerUid: existingIntent.customerId, organizationId: existingIntent.organizationId },
          { allowOwner: true, readAllPermission: 'PAYMENT_VIEW' }
        );
        return { intent: existingIntent, deduplicated: true };
      }
    }

    // ATOMIC OBLIGATION RESERVATION (closes concurrent double-reservation across different idempotency keys/providers/sessions!)
    const reservationDocId = buildObligationReservationDocId(financialScope, candidateObligation.obligationId);
    const reservationRef = db.collection('obligationReservations').doc(reservationDocId);
    const reservationSnap = await tx.get(reservationRef);
    if (reservationSnap.exists) {
      const resData = reservationSnap.data() || {};
      if (resData.status === 'RESERVED' || resData.status === 'UNCERTAIN_LOCKED') {
        throw new AppError(
          409,
          'DUPLICATE_ACTIVE_INTENT',
          `Nghĩa vụ thanh toán ${candidateObligation.obligationId} đang được giữ chỗ bởi giao dịch ${String(resData.paymentIntentId || '')}.`,
          { existingPaymentIntentId: resData.paymentIntentId || null }
        );
      }
    }

    const intent = buildValidatedPaymentIntentRecord({
      actorUid: actor.uid,
      organizationId: orgId,
      orderId,
      invoiceId,
      obligationId: candidateObligation.obligationId,
      obligationType: candidateObligation.obligationType,
      providerId,
      merchantAccountId,
      environment,
      financialScope,
      canonicalOrderAmount: candidateObligation.payableAmount,
      canonicalCurrency: candidateObligation.currency,
      canonicalPriceApproved: true,
      idempotencyKey,
      correlationId,
      isPilot: financialScope === 'PILOT',
    });

    const docRef = db.collection('paymentIntents').doc(intent.paymentIntentId);
    const orderCodeKey = `${providerId}_${environment}_${intent.providerOrderCode}`;
    const orderCodeRef = db.collection('providerOrderCodes').doc(orderCodeKey);
    const txCode = await tx.get(orderCodeRef);
    if (txCode.exists) {
      throw new AppError(409, 'CONFLICT', 'Mã orderCode số bị trùng; vui lòng thử lại.');
    }

    const obligationRef = db.collection('billingObligations').doc(reservationDocId);
    const obligationSnap = await tx.get(obligationRef);

    // ===== ALL READS COMPLETE — WRITES BEGIN =====

    tx.set(reservationRef, {
      reservationId: reservationDocId,
      obligationId: candidateObligation.obligationId,
      orderId,
      organizationId: orgId,
      customerId: actor.uid,
      paymentIntentId: intent.paymentIntentId,
      financialScope,
      environment,
      reservedAmount: intent.amount,
      currency: intent.currency,
      status: 'RESERVED',
      createdAt: intent.createdAt,
      updatedAt: intent.createdAt,
    });

    if (!obligationSnap.exists) {
      tx.set(obligationRef, {
        obligationId: candidateObligation.obligationId,
        orderId,
        invoiceId,
        organizationId: orgId,
        customerId: actor.uid,
        obligationType: candidateObligation.obligationType,
        financialScope,
        environment,
        totalAmount: intent.amount,
        verifiedPaidAmount: 0,
        remainingAmount: intent.amount,
        currency: intent.currency,
        status: 'RESERVED',
        activePaymentIntentId: intent.paymentIntentId,
        createdAt: intent.createdAt,
        updatedAt: intent.createdAt,
      });
    } else {
      tx.update(obligationRef, {
        status: 'RESERVED',
        activePaymentIntentId: intent.paymentIntentId,
        updatedAt: intent.createdAt,
      });
    }

    tx.set(idemRef, {
      paymentIntentId: intent.paymentIntentId,
      requestFingerprint,
      providerId,
      environment,
      financialScope,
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
      financialScope,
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
        financialScope,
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
          financialScope,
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

  const docRef = db.collection('paymentIntents').doc(persisted.intent.paymentIntentId);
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
  const reservationDocId = buildObligationReservationDocId(
    intent.financialScope || deriveCanonicalFinancialScope({ environment: intent.environment, orderIsPilot: intent.isPilot }),
    intent.obligationId
  );

  // Never release reservation if provider outcome is uncertain
  const shouldReleaseReservation = !intent.lastErrorUncertain && intent.paymentStatus !== 'RECONCILIATION_REQUIRED';

  await db.runTransaction(async (tx) => {
    const freshSnap = await tx.get(docRef);
    if (!freshSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent.');
    const fresh = freshSnap.data() as PaymentIntentRecord;
    const resRef = db.collection('obligationReservations').doc(reservationDocId);
    const resSnap = await tx.get(resRef);
    const oblRef = db.collection('billingObligations').doc(reservationDocId);
    const oblSnap = await tx.get(oblRef);

    if (!canTransitionPaymentStatus(fresh.paymentStatus, 'CANCELLED')) {
      throw new AppError(409, 'INVALID_STATE_TRANSITION', `Không thể hủy giao dịch ở trạng thái ${fresh.paymentStatus}.`);
    }

    tx.update(docRef, {
      paymentStatus: 'CANCELLED' as PaymentStatus,
      leaseOwner: null,
      leaseExpiresAtMs: null,
      updatedAt: nowIso,
    });

    if (shouldReleaseReservation && resSnap.exists && resSnap.data()?.paymentIntentId === paymentIntentId) {
      tx.update(resRef, {
        status: 'RELEASED',
        releasedAt: nowIso,
        releasedReason: reason || 'User cancelled',
        updatedAt: nowIso,
      });
    }
    if (shouldReleaseReservation && oblSnap.exists && oblSnap.data()?.activePaymentIntentId === paymentIntentId) {
      tx.update(oblRef, {
        status: 'OPEN',
        activePaymentIntentId: null,
        updatedAt: nowIso,
      });
    }

    await appendFinancialAuditLog(
      db,
      {
        actorUid: actor.uid,
        action: 'PAYMENT_INTENT_CANCELLED',
        entityType: 'paymentIntent',
        entityId: paymentIntentId,
        organizationId: intent.organizationId,
        correlationId,
        detail: {
          reason: reason || 'User cancelled',
          previousStatus: fresh.paymentStatus,
          reservationReleased: shouldReleaseReservation,
        },
      },
      tx
    );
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
    let expectedMerchantForWebhook: string | undefined;
    if (params.environment === 'live') {
      const candidate = (params.merchantAccountNumber ?? process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER ?? '').trim();
      if (!isValidPayOsMerchantAccountNumber(candidate)) {
        throw new AppError(
          403,
          'MERCHANT_MISMATCH',
          'Webhook payOS LIVE yêu cầu PAYOS_MERCHANT_ACCOUNT_NUMBER hợp lệ (không chấp nhận fallback COMPANY_BANK_ACCOUNT hoặc payos_default).'
        );
      }
      expectedMerchantForWebhook = candidate;
    } else if (params.merchantAccountNumber) {
      expectedMerchantForWebhook = params.merchantAccountNumber.trim();
    }

    const res = adapter.verifyWebhook({
      rawBody: params.rawBody,
      payload: parsedBody,
      signature: params.signatureHeader || '',
      expectedMerchantAccountNumber: expectedMerchantForWebhook,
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

  // Reject missing currency — NEVER silently default to VND outside verified payOS payloads
  if (!verifiedCurrency || !/^[A-Z]{3}$/.test(verifiedCurrency.toUpperCase())) {
    throw new AppError(400, 'CURRENCY_REQUIRED', 'Webhook thiếu mã tiền tệ hợp lệ.');
  }

  const db = getDb();
  const merchantKey = verifiedMerchantAccount || resolveDefaultMerchantAccountId(providerId, params.environment);
  const txIdentity = verifiedTxRef || `${verifiedOrderCode}_${verifiedAmount}_${paid ? 'paid' : 'fail'}`;
  // Namespaced strictly by provider + merchantAccountId + environment + providerTransactionId
  const namespacedDedupeKey = `${merchantKey}::${params.environment}::${txIdentity}`;

  const claim = await claimWebhookIdempotency(db, {
    idempotencyKey: namespacedDedupeKey,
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

    // STRICT FIRESTORE READ-BEFORE-WRITE TRANSACTION WITH DETERMINISTIC POSTING IDs (V3.9.7 §05 & §06)
    const postingResult = await db.runTransaction(async (tx) => {
      // ===== PHASE 1: READ EVERYTHING FIRST =====
      const fresh = await tx.get(intentDocRef!);
      if (!fresh.exists) throw new AppError(404, 'NOT_FOUND', 'PaymentIntent không tồn tại.');
      const intent = fresh.data() as PaymentIntentRecord;

      const intentScope: FinancialScope =
        intent.financialScope || deriveCanonicalFinancialScope({ environment: intent.environment, orderIsPilot: intent.isPilot });

      if (intent.providerId !== providerId) {
        throw new AppError(409, 'PROVIDER_MISMATCH', 'Nhà cung cấp webhook không khớp PaymentIntent.');
      }
      if (intent.environment !== params.environment) {
        throw new AppError(409, 'ENVIRONMENT_MISMATCH', 'Không chấp nhận webhook sai môi trường (mock/sandbox/live).');
      }
      if (verifiedOrderCode > 0 && intent.providerOrderCode !== verifiedOrderCode) {
        throw new AppError(409, 'ORDER_CODE_MISMATCH', 'providerOrderCode webhook không khớp PaymentIntent.');
      }
      if (intent.currency.toUpperCase() !== verifiedCurrency.toUpperCase()) {
        throw new AppError(409, 'CURRENCY_MISMATCH', 'Tiền tệ webhook không khớp PaymentIntent.');
      }
      if (
        intent.providerPaymentLinkId &&
        providerId === 'PAYOS' &&
        params.environment === 'live' &&
        !verifiedPaymentLinkId
      ) {
        throw new AppError(409, 'PAYMENT_LINK_MISMATCH', 'Thiếu paymentLinkId bắt buộc từ payOS webhook.');
      }
      if (
        verifiedPaymentLinkId &&
        intent.providerPaymentLinkId &&
        intent.providerPaymentLinkId !== verifiedPaymentLinkId
      ) {
        throw new AppError(409, 'CONFLICT', 'paymentLinkId webhook không khớp PaymentIntent.');
      }
      if (params.environment === 'live' && providerId === 'PAYOS') {
        if (
          !verifiedMerchantAccount ||
          !isValidPayOsMerchantAccountNumber(verifiedMerchantAccount) ||
          !isValidPayOsMerchantAccountNumber(intent.merchantAccountId) ||
          intent.merchantAccountId !== verifiedMerchantAccount
        ) {
          throw new AppError(409, 'MERCHANT_MISMATCH', 'Tài khoản merchant nhận tiền không khớp hoặc không hợp lệ cho payOS LIVE.');
        }
      } else if (
        verifiedMerchantAccount &&
        intent.merchantAccountId &&
        params.environment === 'live' &&
        intent.merchantAccountId !== verifiedMerchantAccount
      ) {
        throw new AppError(409, 'MERCHANT_MISMATCH', 'Tài khoản merchant nhận tiền không khớp PaymentIntent.');
      }
      if (!isStrictIntegerMinorUnitAmount(verifiedAmount, intent.currency, false)) {
        throw new AppError(409, 'AMOUNT_MISMATCH', 'Số tiền webhook không phải số nguyên đơn vị nhỏ nhất hợp lệ.');
      }

      const postingIds = buildDeterministicPostingIds({
        financialScope: intentScope,
        providerId,
        merchantAccountId: intent.merchantAccountId,
        paymentIntentId: intent.paymentIntentId,
        providerTransactionIdentity: txIdentity,
        kind: paid && verifiedAmount > intent.amountRemaining ? 'OVERPAYMENT_EXCEPTION' : 'CAPTURE',
      });

      const txDocRef = db.collection('paymentTransactions').doc(postingIds.transactionId);
      const orderRef = db.collection('orders').doc(intent.orderId);
      const invRef = intent.invoiceId ? db.collection('invoices').doc(intent.invoiceId) : null;
      const recRef = db.collection('receivables').doc(`rec_${intentScope}_${intent.orderId}`);
      const legacyRecRef = db.collection('receivables').doc(`rec_${intent.orderId}`);
      const reservationDocId = buildObligationReservationDocId(intentScope, intent.obligationId);
      const reservationRef = db.collection('obligationReservations').doc(reservationDocId);
      const obligationRef = db.collection('billingObligations').doc(reservationDocId);

      // Read all dependent docs BEFORE ANY writes!
      const [
        existingTxSnap,
        orderSnap,
        invSnap,
        recSnap,
        legacyRecSnap,
        reservationSnap,
        obligationSnap,
      ] = await Promise.all([
        tx.get(txDocRef),
        tx.get(orderRef),
        invRef ? tx.get(invRef) : Promise.resolve(null),
        tx.get(recRef),
        tx.get(legacyRecRef),
        tx.get(reservationRef),
        tx.get(obligationRef),
      ]);

      // Idempotent guard against duplicate posting across retries/crash recovery
      if (existingTxSnap.exists) {
        return { outcome: 'DUPLICATE_POSTING_IGNORED' as const, intentId: intent.paymentIntentId };
      }

      const nowIso = new Date().toISOString();

      // ===== PHASE 2: WRITES ONLY =====

      // Overpayment protection: deterministic anomaly tx & RECONCILIATION_REQUIRED
      if (paid && verifiedAmount > intent.amountRemaining) {
        tx.set(txDocRef, {
          transactionId: postingIds.transactionId,
          paymentIntentId: intent.paymentIntentId,
          orderId: intent.orderId,
          organizationId: intent.organizationId,
          providerId,
          merchantAccountId: intent.merchantAccountId,
          providerTransactionReference: verifiedTxRef || null,
          environment: intent.environment,
          financialScope: intentScope,
          amount: verifiedAmount,
          currency: intent.currency,
          type: 'OVERPAYMENT_EXCEPTION',
          status: 'RECONCILIATION_REQUIRED',
          isPilot: intentScope === 'PILOT',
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
            detail: { verifiedAmount, amountRemaining: intent.amountRemaining, currency: intent.currency, financialScope: intentScope },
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
        // 1. Deterministic PaymentTransaction (NOT marked reconciled until bank reconciliation approves!)
        tx.set(txDocRef, {
          transactionId: postingIds.transactionId,
          paymentIntentId: intent.paymentIntentId,
          orderId: intent.orderId,
          invoiceId: intent.invoiceId,
          organizationId: intent.organizationId,
          customerId: intent.customerId,
          providerId,
          merchantAccountId: intent.merchantAccountId,
          providerOrderCode: intent.providerOrderCode,
          providerPaymentLinkId: verifiedPaymentLinkId || intent.providerPaymentLinkId,
          providerTransactionReference: verifiedTxRef || null,
          environment: intent.environment,
          financialScope: intentScope,
          amount: verifiedAmount,
          currency: intent.currency,
          type: isLatePayment ? 'LATE_PAYMENT_CAPTURE' : 'PAYMENT_CAPTURE',
          status: 'VERIFIED_WEBHOOK',
          reconciled: false,
          isPilot: intentScope === 'PILOT',
          createdAt: nowIso,
        });

        // 2. Deterministic PaymentAllocation
        tx.set(db.collection('paymentAllocations').doc(postingIds.allocationId), {
          allocationId: postingIds.allocationId,
          transactionId: postingIds.transactionId,
          paymentIntentId: intent.paymentIntentId,
          orderId: intent.orderId,
          invoiceId: intent.invoiceId,
          obligationId: intent.obligationId,
          financialScope: intentScope,
          environment: intent.environment,
          amount: verifiedAmount,
          currency: intent.currency,
          reversed: false,
          createdAt: nowIso,
        });

        // 3. Deterministic balanced double-entry journal
        tx.set(
          db.collection('financialJournalEntries').doc(postingIds.journalId),
          buildBalancedJournalEntry({
            journalId: postingIds.journalId,
            entryType: 'PAYMENT_RECEIVED',
            organizationId: intent.organizationId,
            referenceId: intent.paymentIntentId,
            currency: intent.currency,
            description: `Verified webhook payment from ${providerId} [${intentScope}]${isLatePayment ? ' (LATE)' : ''}`,
            isPilot: intentScope === 'PILOT',
            createdBy: `webhook:${providerId}`,
            lines: [
              { accountCode: '1121', accountName: 'Cash / Provider Clearing', debit: verifiedAmount, credit: 0, currency: intent.currency },
              { accountCode: '1310', accountName: 'Accounts Receivable', debit: 0, credit: verifiedAmount, currency: intent.currency },
            ],
          })
        );

        // 4. Update billingObligation & settle/update obligationReservation atomically
        if (obligationSnap.exists) {
          const obl = obligationSnap.data() || {};
          const oblPaid = Number(obl.verifiedPaidAmount || 0) + verifiedAmount;
          const oblRem = Math.max(0, Number(obl.totalAmount || intent.amount) - oblPaid);
          tx.update(obligationRef, {
            verifiedPaidAmount: oblPaid,
            remainingAmount: oblRem,
            status: oblRem === 0 ? 'SETTLED' : 'PARTIALLY_PAID',
            activePaymentIntentId: oblRem === 0 ? null : intent.paymentIntentId,
            updatedAt: nowIso,
          });
        }
        if (reservationSnap.exists && reservationSnap.data()?.paymentIntentId === intent.paymentIntentId) {
          tx.update(reservationRef, {
            status: nextRemaining === 0 ? 'SETTLED' : 'RESERVED',
            settledAt: nextRemaining === 0 ? nowIso : null,
            updatedAt: nowIso,
          });
        }

        // 5. Update order payment summary scoped to financialScope
        if (orderSnap.exists) {
          const ord = orderSnap.data() || {};
          const paidField = intentScope === 'LIVE' ? 'verifiedPaidAmount' : `verifiedPaidAmount_${intentScope}`;
          const prevPaid = Number(ord[paidField] || 0);
          const approvedTotal = Number(ord.approvedTotal || ord.totalFirstPayment || intent.amount);
          const newOrderPaid = prevPaid + verifiedAmount;
          const newOrderRem = Math.max(0, approvedTotal - newOrderPaid);
          const orderPatch: Record<string, unknown> = {
            [paidField]: newOrderPaid,
            updatedAt: nowIso,
          };
          if (intentScope === 'LIVE') {
            orderPatch.paymentRemainingAmount = newOrderRem;
            orderPatch.paymentSummaryStatus = newOrderRem === 0 ? 'PAID' : 'PARTIALLY_PAID';
          }
          tx.update(orderRef, orderPatch);

          // 6. Internal partner commission accrual (DISABLED_PRECOMMERCIAL lock, deterministic ID)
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
              tx.set(db.collection('commissions').doc(postingIds.commissionId), {
                commissionId: postingIds.commissionId,
                orderId: intent.orderId,
                transactionId: postingIds.transactionId,
                partnerUid: String(ord.partnerUid),
                amount: comm.accrualDelta,
                currency: intent.currency,
                financialScope: intentScope,
                environment: intent.environment,
                payoutStatus: 'DISABLED_PRECOMMERCIAL',
                isPilot: intentScope === 'PILOT',
                reversal: false,
                createdAt: nowIso,
              });
            }
          }

          // 7. Marketplace supplier payable (INTERNAL_LEDGER_ONLY, deterministic ID)
          if (ord.supplierId) {
            const payable = computeMarketplacePayable({
              grossVerifiedPayment: verifiedAmount,
              platformFeePercent: Number(ord.platformFeePercent || 10),
              commissionAmount: 0,
              currency: intent.currency,
            });
            tx.set(db.collection('supplierPayables').doc(postingIds.supplierPayableId), {
              payableId: postingIds.supplierPayableId,
              supplierId: String(ord.supplierId),
              orderId: intent.orderId,
              transactionId: postingIds.transactionId,
              amount: payable.supplierPayable,
              platformFee: payable.platformFee,
              currency: intent.currency,
              financialScope: intentScope,
              environment: intent.environment,
              settlementMode: 'INTERNAL_LEDGER_ONLY',
              createdAt: nowIso,
            });
          }
        }

        // 8. Update linked invoice
        if (invRef && invSnap && invSnap.exists) {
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

        // 9. Update linked receivable (scoped doc first, fallback to legacy doc only for LIVE)
        const targetRecRef = recSnap.exists ? recRef : intentScope === 'LIVE' && legacyRecSnap.exists ? legacyRecRef : null;
        const targetRecSnap = recSnap.exists ? recSnap : intentScope === 'LIVE' && legacyRecSnap.exists ? legacyRecSnap : null;
        if (targetRecRef && targetRecSnap) {
          const rec = targetRecSnap.data() || {};
          const recRem = Math.max(0, Number(rec.amountRemaining || intent.amount) - verifiedAmount);
          tx.update(targetRecRef, {
            amountRemaining: recRem,
            amountReceived: Number(rec.amountReceived || 0) + verifiedAmount,
            status: recRem === 0 ? 'SETTLED' : 'PARTIALLY_SETTLED',
            updatedAt: nowIso,
          });
        }
      } else {
        // Release reservation only on verified failure
        if (reservationSnap.exists && reservationSnap.data()?.paymentIntentId === intent.paymentIntentId) {
          tx.update(reservationRef, { status: 'RELEASED', releasedAt: nowIso, releasedReason: 'VERIFIED_PROVIDER_FAILURE', updatedAt: nowIso });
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
          financialScope: intentScope,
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
          detail: { targetStatus, verifiedAmount, verifiedCurrency, financialScope: intentScope, isLatePayment },
        },
        tx
      );

      return { outcome: targetStatus, intentId: intent.paymentIntentId };
    });

    // Update webhook state strictly AFTER transaction commit succeeds
    await updateWebhookExecutionState(db, claim.docId, 'SUCCEEDED');
    return {
      accepted: true,
      duplicate: postingResult.outcome === 'DUPLICATE_POSTING_IGNORED',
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
    // ===== PHASE 1: READ EVERYTHING FIRST =====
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

    const rawMatches = Array.isArray(batch.matchedItems) ? batch.matchedItems : [];
    // Bounded transactional batch size (Firestore safe write budget)
    if (rawMatches.length > 100) {
      throw new AppError(
        400,
        'BATCH_TOO_LARGE',
        'Mỗi lô đối soát giao dịch tối đa 100 mục để đảm bảo tính nguyên tử. Vui lòng tách lô nhỏ hơn.'
      );
    }

    const batchScope = String(batch.financialScope || (batch.environment === 'live' ? 'LIVE' : 'MOCK')).toUpperCase();
    const validEntries: Array<{
      bankTxId: string;
      bKey: string;
      paymentIntentId: string;
      amount: number;
      currency: string;
      intent: PaymentIntentRecord;
    }> = [];

    for (const m of rawMatches) {
      if (!m || typeof m.paymentIntentId !== 'string' || typeof m.bankTxId !== 'string') {
        throw new AppError(400, 'VALIDATION_ERROR', 'Mục đối soát thiếu paymentIntentId hoặc bankTxId.');
      }
      const bKey = crypto.createHash('sha256').update(m.bankTxId).digest('hex');
      const [bankSnap, intentSnap, existingRecSnap] = await Promise.all([
        tx.get(db.collection('bankStatementTransactions').doc(bKey)),
        tx.get(db.collection('paymentIntents').doc(m.paymentIntentId)),
        tx.get(db.collection('reconciliationRecords').doc(`rec_${bKey}`)),
      ]);

      // Reject overwriting previously approved bank transaction identity!
      if (bankSnap.exists && bankSnap.data()?.approvedByUid) {
        throw new AppError(
          409,
          'CONFLICT',
          `Giao dịch ngân hàng ${m.bankTxId} đã được phê duyệt đối soát trước đó (không được ghi đè).`
        );
      }
      if (existingRecSnap.exists && existingRecSnap.data()?.status === 'APPROVED') {
        throw new AppError(
          409,
          'CONFLICT',
          `Bản ghi đối soát cho ${m.bankTxId} đã hoàn tất phê duyệt.`
        );
      }
      if (!intentSnap.exists) {
        throw new AppError(404, 'NOT_FOUND', `Không tìm thấy PaymentIntent ${m.paymentIntentId} để đối soát.`);
      }

      const intent = intentSnap.data() as PaymentIntentRecord;
      if (orgId && intent.organizationId !== orgId) {
        throw new AppError(409, 'ORG_MISMATCH', `PaymentIntent ${intent.paymentIntentId} không thuộc tổ chức lô đối soát.`);
      }
      const intentScope = intent.financialScope || deriveCanonicalFinancialScope({ environment: intent.environment, orderIsPilot: intent.isPilot });
      if (intentScope !== batchScope) {
        throw new AppError(409, 'SCOPE_MISMATCH', `PaymentIntent ${intent.paymentIntentId} sai phạm vi tài chính (${intentScope} vs ${batchScope}).`);
      }
      if (intent.currency.toUpperCase() !== String(m.currency || '').toUpperCase()) {
        throw new AppError(409, 'CURRENCY_MISMATCH', `Tiền tệ giao dịch ngân hàng ${m.bankTxId} không khớp PaymentIntent.`);
      }
      if (!isStrictIntegerMinorUnitAmount(m.amount, intent.currency, false)) {
        throw new AppError(400, 'AMOUNT_MISMATCH', `Số tiền đối soát cho ${m.bankTxId} phải là số nguyên dương hợp lệ.`);
      }
      if (intent.amountPaid > 0 && m.amount !== intent.amountPaid && m.amount !== intent.amount) {
        throw new AppError(409, 'AMOUNT_MISMATCH', `Số tiền sao kê (${m.amount}) không khớp PaymentIntent (${intent.amountPaid}).`);
      }
      if (intent.reconciled === true) {
        throw new AppError(409, 'CONFLICT', `PaymentIntent ${intent.paymentIntentId} đã được đối soát trước đó.`);
      }

      validEntries.push({
        bankTxId: m.bankTxId,
        bKey,
        paymentIntentId: m.paymentIntentId,
        amount: m.amount,
        currency: intent.currency,
        intent,
      });
    }

    // ===== PHASE 2: WRITES ONLY =====
    const nowIso = new Date().toISOString();
    tx.update(batchRef, {
      status: 'APPROVED',
      approvedByUid: actor.uid,
      approvedAt: nowIso,
      updatedAt: nowIso,
    });

    for (const entry of validEntries) {
      tx.set(db.collection('bankStatementTransactions').doc(entry.bKey), {
        bankTxId: entry.bankTxId,
        batchId,
        paymentIntentId: entry.paymentIntentId,
        organizationId: orgId,
        merchantAccountId: entry.intent.merchantAccountId,
        financialScope: batchScope,
        environment: entry.intent.environment,
        amount: entry.amount,
        currency: entry.currency,
        status: 'RECONCILED_APPROVED',
        reconciledAt: nowIso,
        approvedByUid: actor.uid,
      });
      tx.set(db.collection('reconciliationRecords').doc(`rec_${entry.bKey}`), {
        recordId: `rec_${entry.bKey}`,
        batchId,
        bankTxId: entry.bankTxId,
        paymentIntentId: entry.paymentIntentId,
        organizationId: orgId,
        financialScope: batchScope,
        amount: entry.amount,
        currency: entry.currency,
        status: 'APPROVED',
        createdByUid: batch.createdByUid,
        approvedByUid: actor.uid,
        approvedAt: nowIso,
      });
      // Reconciliation flag kept strictly separate from order/fulfillment payment status!
      tx.update(db.collection('paymentIntents').doc(entry.paymentIntentId), {
        reconciled: true,
        reconciledAt: nowIso,
        reconciliationBatchId: batchId,
        updatedAt: nowIso,
      });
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
        detail: { matchedCount: validEntries.length, financialScope: batchScope },
      },
      tx
    );
    return { batchId, status: 'APPROVED', matchedCount: validEntries.length, approvedAt: nowIso };
  });
}

export async function createRefundRequest(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  assertActiveAuthenticatedActor(actor);
  const paymentIntentId = typeof body.paymentIntentId === 'string' ? body.paymentIntentId.trim() : '';
  const rawAmount = body.amount;
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!paymentIntentId || !reason) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu paymentIntentId hoặc lý do hoàn tiền.');
  }

  const db = getDb();
  const intentRef = db.collection('paymentIntents').doc(paymentIntentId);

  // Fresh transactional refundable balance check (original verified − confirmed refunds − pending approved reservations)
  return db.runTransaction(async (tx) => {
    const intentSnap = await tx.get(intentRef);
    if (!intentSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent.');
    const intent = intentSnap.data() as PaymentIntentRecord;

    assertResourceAccess(
      actor,
      { ownerUid: intent.customerId, organizationId: intent.organizationId },
      { allowOwner: true, readAllPermission: 'REFUND_REQUEST' }
    );

    if (!isStrictIntegerMinorUnitAmount(rawAmount, intent.currency, false)) {
      throw new AppError(
        400,
        'REFUND_VALIDATION_FAILED',
        `Số tiền hoàn phải là số nguyên dương theo đơn vị nhỏ nhất của ${intent.currency} (không tự làm tròn).`
      );
    }

    const existingRefundsSnap = await tx.get(
      db.collection('refundRequests').where('paymentIntentId', '==', paymentIntentId)
    );
    let pendingReserved = 0;
    for (const d of existingRefundsSnap.docs) {
      const rd = d.data();
      if (rd.status === 'APPROVED' || rd.status === 'PROCESSING') {
        pendingReserved += Math.max(0, Number(rd.amount || 0));
      }
    }

    const balanceCheck = computeFreshRefundableBalance({
      verifiedOriginalPaidAmount: intent.amountPaid,
      confirmedRefundedAmount: intent.amountRefunded || 0,
      pendingApprovedReservations: pendingReserved,
      currency: intent.currency,
    });
    if (!balanceCheck.valid || rawAmount > balanceCheck.refundableBalance) {
      throw new AppError(
        409,
        'REFUND_VALIDATION_FAILED',
        `Số tiền hoàn vượt quá số dư có thể hoàn (${balanceCheck.refundableBalance} ${intent.currency}).`
      );
    }

    const financialScope =
      intent.financialScope || deriveCanonicalFinancialScope({ environment: intent.environment, orderIsPilot: intent.isPilot });
    const refundId = `ref_${crypto.randomBytes(8).toString('hex')}`;
    const nowIso = new Date().toISOString();
    const record = {
      refundId,
      paymentIntentId,
      orderId: intent.orderId,
      invoiceId: intent.invoiceId || null,
      organizationId: intent.organizationId,
      customerId: intent.customerId,
      requestedByUid: actor.uid,
      amount: rawAmount,
      verifiedPaidAmount: intent.amountPaid,
      alreadyRefundedAmount: intent.amountRefunded || 0,
      pendingReservedAtRequest: pendingReserved,
      currency: intent.currency,
      environment: intent.environment,
      financialScope,
      reason,
      status: 'REQUESTED' as RefundStatus,
      evidenceId: null,
      isPilot: financialScope === 'PILOT',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    tx.set(db.collection('refundRequests').doc(refundId), record);
    await appendFinancialAuditLog(
      db,
      {
        actorUid: actor.uid,
        action: 'REFUND_REQUESTED',
        entityType: 'refundRequest',
        entityId: refundId,
        organizationId: intent.organizationId,
        correlationId,
        detail: { paymentIntentId, amount: rawAmount, currency: intent.currency, reason, financialScope },
      },
      tx
    );
    return record;
  });
}

export async function recordVerifiedRefundEvidence(
  actor: AuthenticatedActor,
  body: Record<string, unknown>,
  correlationId: string
) {
  const refundId = typeof body.refundId === 'string' ? body.refundId.trim() : '';
  const bankReference = typeof body.bankReference === 'string' ? body.bankReference.trim() : '';
  const linkedSourceType = (
    body.linkedSourceType === 'BANK_STATEMENT_TX' || body.linkedSourceType === 'PROVIDER_REFUND_TX'
      ? body.linkedSourceType
      : 'NONE'
  ) as 'BANK_STATEMENT_TX' | 'PROVIDER_REFUND_TX' | 'NONE';
  const linkedSourceId = typeof body.linkedSourceId === 'string' ? body.linkedSourceId.trim() : '';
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

  // Verify linked source document when declared
  let linkedSourceExists = false;
  if (linkedSourceType === 'BANK_STATEMENT_TX' && linkedSourceId) {
    const hash = crypto.createHash('sha256').update(linkedSourceId).digest('hex');
    const [byId, byHash] = await Promise.all([
      db.collection('bankStatementTransactions').doc(linkedSourceId).get(),
      db.collection('bankStatementTransactions').doc(hash).get(),
    ]);
    linkedSourceExists = byId.exists || byHash.exists;
  } else if (linkedSourceType === 'PROVIDER_REFUND_TX' && linkedSourceId) {
    const txSnap = await db.collection('paymentTransactions').doc(linkedSourceId).get();
    linkedSourceExists = txSnap.exists;
  }

  const evidenceId = `revi_${crypto.randomBytes(8).toString('hex')}`;
  const nowIso = new Date().toISOString();
  // Evidence starts as SUBMITTED; requires separate verification & linked real source before CONFIRMED!
  const initialStatus: RefundEvidenceStatus =
    linkedSourceExists && body.verifyImmediately === true && actor.uid !== refund.requestedByUid
      ? 'VERIFIED'
      : 'SUBMITTED';

  const record = {
    evidenceId,
    refundId,
    bankReference,
    evidenceType,
    linkedSourceType,
    linkedSourceId: linkedSourceId || null,
    linkedSourceExists,
    status: initialStatus,
    consumedByRefundId: null,
    amount: Number(refund.amount || 0),
    currency: String(refund.currency || 'VND'),
    submittedByUid: actor.uid,
    verifiedByUid: initialStatus === 'VERIFIED' ? actor.uid : null,
    verifiedAt: initialStatus === 'VERIFIED' ? nowIso : null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  await db.collection('refundEvidence').doc(evidenceId).set(record);
  await appendFinancialAuditLog(db, {
    actorUid: actor.uid,
    action: 'REFUND_EVIDENCE_RECORDED',
    entityType: 'refundEvidence',
    entityId: evidenceId,
    organizationId: orgId,
    correlationId,
    detail: { refundId, bankReference, evidenceType, linkedSourceType, linkedSourceExists, status: initialStatus },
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
    // ===== PHASE 1: READ EVERYTHING FIRST (STRICT FIRESTORE ORDER) =====
    const snap = await tx.get(ref);
    if (!snap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy yêu cầu hoàn tiền.');
    const r = snap.data() || {};
    const orgId = typeof r.organizationId === 'string' ? r.organizationId : null;
    assertPaymentPermission(actor, 'REFUND_APPROVE', orgId);

    const intentId = typeof r.paymentIntentId === 'string' ? r.paymentIntentId : '';
    if (!intentId) throw new AppError(409, 'REFUND_VALIDATION_FAILED', 'Thiếu paymentIntentId gốc.');
    const intentRef = db.collection('paymentIntents').doc(intentId);
    const intentSnap = await tx.get(intentRef);
    if (!intentSnap.exists) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy PaymentIntent gốc.');
    const intent = intentSnap.data() as PaymentIntentRecord;

    const intentScope =
      intent.financialScope || deriveCanonicalFinancialScope({ environment: intent.environment, orderIsPilot: intent.isPilot });

    // Read existing refund reservations for fresh concurrency balance check
    const siblingRefundsSnap = await tx.get(
      db.collection('refundRequests').where('paymentIntentId', '==', intentId)
    );
    let pendingReserved = 0;
    for (const d of siblingRefundsSnap.docs) {
      if (d.id === refundId) continue;
      const sd = d.data();
      if (sd.status === 'APPROVED' || sd.status === 'PROCESSING') {
        pendingReserved += Math.max(0, Number(sd.amount || 0));
      }
    }

    const evId = nextStatus === 'CONFIRMED' && typeof body.evidenceId === 'string' ? body.evidenceId.trim() : '';
    const evRef = evId ? db.collection('refundEvidence').doc(evId) : null;
    const orderRef = db.collection('orders').doc(intent.orderId);
    const invRef = intent.invoiceId ? db.collection('invoices').doc(intent.invoiceId) : null;
    const recRef = db.collection('receivables').doc(`rec_${intentScope}_${intent.orderId}`);
    const legacyRecRef = db.collection('receivables').doc(`rec_${intent.orderId}`);

    const revIds = buildDeterministicPostingIds({
      financialScope: intentScope,
      providerId: intent.providerId,
      merchantAccountId: intent.merchantAccountId,
      paymentIntentId: intent.paymentIntentId,
      providerTransactionIdentity: refundId,
      kind: 'REFUND_REVERSAL',
    });
    const revTxRef = db.collection('refundTransactions').doc(revIds.transactionId);

    const [evSnap, orderSnap, invSnap, recSnap, legacyRecSnap, revTxSnap] = await Promise.all([
      evRef ? tx.get(evRef) : Promise.resolve(null),
      tx.get(orderRef),
      invRef ? tx.get(invRef) : Promise.resolve(null),
      tx.get(recRef),
      tx.get(legacyRecRef),
      tx.get(revTxRef),
    ]);

    let verifiedEvidenceId: string | null = null;
    let evidenceSubmittedByUid: string | null = null;
    if (nextStatus === 'CONFIRMED') {
      if (!evId || !evSnap || !evSnap.exists) {
        throw new AppError(400, 'VERIFIED_EVIDENCE_REQUIRED', 'Không thể xác nhận hoàn tiền khi thiếu evidenceId hợp lệ.');
      }
      const ev = evSnap.data() || {};
      evidenceSubmittedByUid = typeof ev.submittedByUid === 'string' ? ev.submittedByUid : null;
      const evCheck = validateEvidenceVerification({
        evidenceStatus: (ev.status || 'SUBMITTED') as RefundEvidenceStatus,
        linkedSourceType: (ev.linkedSourceType || 'NONE') as 'BANK_STATEMENT_TX' | 'PROVIDER_REFUND_TX' | 'NONE',
        linkedSourceExists: ev.linkedSourceExists === true,
        alreadyConsumed: Boolean(ev.consumedByRefundId),
        submittedByUid: evidenceSubmittedByUid || '',
        verifierUid: actor.uid,
        expectedRefundId: refundId,
        evidenceRefundId: String(ev.refundId || ''),
        expectedAmount: Number(r.amount || 0),
        evidenceAmount: Number(ev.amount || 0),
        expectedCurrency: String(r.currency || ''),
        evidenceCurrency: String(ev.currency || ''),
      });
      if (!evCheck.valid) {
        throw new AppError(409, 'EVIDENCE_NOT_VERIFIED', `Bằng chứng hoàn tiền không hợp lệ: ${evCheck.reason}`);
      }
      if (revTxSnap.exists) {
        return { refundId, status: 'CONFIRMED' as RefundStatus, evidenceId: evId, duplicate: true };
      }
      verifiedEvidenceId = evId;
    }

    const decision = validateRefundDecision({
      currentStatus: (r.status || 'REQUESTED') as RefundStatus,
      nextStatus,
      requestedByUid: String(r.requestedByUid || ''),
      actorUid: actor.uid,
      refundAmount: r.amount,
      verifiedPaidAmount: intent.amountPaid,
      alreadyRefundedAmount: intent.amountRefunded || 0,
      pendingReservedAmount: pendingReserved,
      currency: String(r.currency || ''),
      hasVerifiedEvidence: Boolean(verifiedEvidenceId),
      evidenceSubmittedByUid,
    });
    if (!decision.allowed) {
      throw new AppError(409, 'REFUND_VALIDATION_FAILED', decision.reason || 'Refund rejected.');
    }

    // ===== PHASE 2: WRITES ONLY =====
    const nowIso = new Date().toISOString();
    tx.update(ref, {
      status: nextStatus,
      decidedByUid: actor.uid,
      evidenceId: verifiedEvidenceId,
      updatedAt: nowIso,
    });

    if (nextStatus === 'CONFIRMED' && verifiedEvidenceId && evRef) {
      const refundAmount = Number(r.amount);
      const newRefunded = (intent.amountRefunded || 0) + refundAmount;
      const nextIntentStatus: PaymentStatus =
        newRefunded >= intent.amountPaid ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

      // 1. Consume evidence uniquely
      tx.update(evRef, {
        status: 'CONSUMED' as RefundEvidenceStatus,
        consumedByRefundId: refundId,
        confirmedByUid: actor.uid,
        consumedAt: nowIso,
        updatedAt: nowIso,
      });

      // 2. Append-only deterministic refundTransaction
      tx.set(revTxRef, {
        refundTransactionId: revIds.transactionId,
        refundId,
        paymentIntentId: intent.paymentIntentId,
        orderId: intent.orderId,
        organizationId: orgId,
        evidenceId: verifiedEvidenceId,
        financialScope: intentScope,
        environment: intent.environment,
        amount: refundAmount,
        currency: intent.currency,
        type: 'REFUND_REVERSAL',
        status: 'CONFIRMED',
        isPilot: intentScope === 'PILOT',
        createdBy: actor.uid,
        createdAt: nowIso,
      });

      // 3. Reversed allocation record (never deletes original allocation)
      tx.set(db.collection('paymentAllocations').doc(revIds.allocationId), {
        allocationId: revIds.allocationId,
        transactionId: revIds.transactionId,
        paymentIntentId: intent.paymentIntentId,
        orderId: intent.orderId,
        invoiceId: intent.invoiceId,
        obligationId: intent.obligationId,
        financialScope: intentScope,
        amount: -refundAmount,
        currency: intent.currency,
        reversed: true,
        refundId,
        createdAt: nowIso,
      });

      // 4. Update PaymentIntent summary
      tx.update(intentRef, {
        amountRefunded: newRefunded,
        paymentStatus: nextIntentStatus,
        updatedAt: nowIso,
      });

      // 5. Balanced reversal journal entry
      tx.set(
        db.collection('financialJournalEntries').doc(revIds.journalId),
        buildReversalJournalEntry({
          journalId: revIds.journalId,
          originalReferenceId: refundId,
          organizationId: orgId,
          amount: refundAmount,
          currency: intent.currency,
          isPilot: intentScope === 'PILOT',
          createdBy: actor.uid,
          reason: String(r.reason || refundId),
        })
      );

      // 6. Update order summary, commission reversal & supplier payable adjustment
      if (orderSnap.exists) {
        const ord = orderSnap.data() || {};
        const paidField = intentScope === 'LIVE' ? 'verifiedPaidAmount' : `verifiedPaidAmount_${intentScope}`;
        const prevPaid = Number(ord[paidField] || 0);
        const approvedTotal = Number(ord.approvedTotal || ord.totalFirstPayment || intent.amount);
        const patch: Record<string, unknown> = {
          refundedAmount: Number(ord.refundedAmount || 0) + refundAmount,
          updatedAt: nowIso,
        };
        if (intentScope === 'LIVE') {
          patch.paymentRemainingAmount = Math.max(0, approvedTotal - Math.max(0, prevPaid - (Number(ord.refundedAmount || 0) + refundAmount)));
          patch.paymentSummaryStatus = nextIntentStatus;
        }
        tx.update(orderRef, patch);

        if (ord.partnerUid && Number(ord.commissionRatePercent || 0) > 0) {
          const comm = computeProportionalCommission({
            totalOrderAmount: approvedTotal,
            verifiedPaidAmount: prevPaid,
            refundedAmount: Number(ord.refundedAmount || 0) + refundAmount,
            alreadyAccruedAmount: Number(ord.commissionAccruedAmount || 0),
            commissionRatePercent: Number(ord.commissionRatePercent),
            currency: intent.currency,
            hasValidReferral: true,
            partnerMembershipActive: ord.partnerMembershipActive === true,
            ruleApproved: ord.commissionRuleApproved === true,
            productEligible: ord.commissionProductEligible !== false,
          });
          if (comm.reversalAmount > 0) {
            tx.set(db.collection('commissions').doc(revIds.commissionId), {
              commissionId: revIds.commissionId,
              orderId: intent.orderId,
              refundId,
              partnerUid: String(ord.partnerUid),
              amount: comm.reversalAmount,
              currency: intent.currency,
              financialScope: intentScope,
              payoutStatus: 'DISABLED_PRECOMMERCIAL',
              reversal: true,
              createdAt: nowIso,
            });
          }
        }
        if (ord.supplierId) {
          const payable = computeMarketplacePayable({
            grossVerifiedPayment: refundAmount,
            platformFeePercent: Number(ord.platformFeePercent || 10),
            commissionAmount: 0,
            currency: intent.currency,
          });
          tx.set(db.collection('supplierPayables').doc(revIds.supplierPayableId), {
            payableId: revIds.supplierPayableId,
            supplierId: String(ord.supplierId),
            orderId: intent.orderId,
            refundId,
            amount: -payable.supplierPayable,
            currency: intent.currency,
            financialScope: intentScope,
            settlementMode: 'INTERNAL_LEDGER_ONLY',
            reversal: true,
            createdAt: nowIso,
          });
        }
      }

      // 7. Update linked invoice & receivable
      if (invRef && invSnap && invSnap.exists) {
        const inv = invSnap.data() || {};
        const nextInvRem = Math.min(Number(inv.amount || intent.amount), Number(inv.amountRemaining || 0) + refundAmount);
        tx.update(invRef, {
          amountRemaining: nextInvRem,
          status: nextInvRem === 0 ? 'PAID' : 'PARTIALLY_PAID',
          updatedAt: nowIso,
        });
      }
      const targetRecRef = recSnap.exists ? recRef : intentScope === 'LIVE' && legacyRecSnap.exists ? legacyRecRef : null;
      const targetRecSnap = recSnap.exists ? recSnap : intentScope === 'LIVE' && legacyRecSnap.exists ? legacyRecSnap : null;
      if (targetRecRef && targetRecSnap) {
        const rec = targetRecSnap.data() || {};
        const nextRecRem = Number(rec.amountRemaining || 0) + refundAmount;
        tx.update(targetRecRef, {
          amountRemaining: nextRecRem,
          status: 'PARTIALLY_SETTLED',
          updatedAt: nowIso,
        });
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
        detail: { amount: r.amount, currency: r.currency, nextStatus, evidenceId: verifiedEvidenceId, financialScope: intentScope },
      },
      tx
    );
    return { refundId, status: nextStatus, evidenceId: verifiedEvidenceId, updatedAt: nowIso };
  });
}

/**
 * Canonical Finance Overview KPI aggregation (V3.9.7 §11):
 * Sources `totalBilled` from `billingDocuments`, `grossOrderValue` from `orders`,
 * `verifiedCashCollected` from `paymentTransactions`, NEVER from `paymentIntents`.
 * Separates currencies, excludes MOCK/SANDBOX/PILOT, returns `null` when unavailable.
 */
export async function getFinanceOverview(actor: AuthenticatedActor, requestedOrgId?: string | null) {
  const scopedOrgId = resolveScopedOrganizationId(actor, requestedOrgId, {
    allowUnscopedPersonal: isGlobalAdminActor(actor),
  });
  assertPaymentPermission(actor, 'PAYMENT_VIEW', scopedOrgId);
  const db = getDb();

  const loadBounded = async <T>(collectionName: string, cap = 500): Promise<T[] | null> => {
    try {
      let q: FirebaseFirestore.Query = db.collection(collectionName).limit(cap);
      if (scopedOrgId) q = q.where('organizationId', '==', scopedOrgId);
      const snap = await q.get();
      return snap.docs.map((d) => d.data() as T);
    } catch {
      return null;
    }
  };

  const [orders, billingDocuments, paymentTransactions, receivables, refundRequests, commissions, supplierPayables] =
    await Promise.all([
      loadBounded<{ orderId: string; currency: string; approvedTotal: number; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }>('orders'),
      loadBounded<{ documentId: string; currency: string; amount: number; status?: string; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }>('billingDocuments'),
      loadBounded<{ transactionId: string; currency: string; amount: number; type?: string; status?: string; reconciled?: boolean; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }>('paymentTransactions'),
      loadBounded<ReceivableItem & { financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }>('receivables'),
      loadBounded<{ refundId: string; currency: string; amount: number; status?: string; financialScope?: FinancialScope; isPilot?: boolean; environment?: PaymentEnvironmentMode }>('refundRequests'),
      loadBounded<{ currency: string; amount: number; reversal?: boolean; financialScope?: FinancialScope; isPilot?: boolean }>('commissions'),
      loadBounded<{ currency: string; amount: number; financialScope?: FinancialScope; isPilot?: boolean }>('supplierPayables'),
    ]);

  const confirmedRefunds = refundRequests ? refundRequests.filter((r) => r.status === 'CONFIRMED') : null;
  const canonicalVnd = aggregateCanonicalFinanceKpis({
    currency: 'VND',
    orders,
    billingDocuments,
    paymentTransactions,
    receivables,
    confirmedRefunds,
    commissions,
    supplierPayables,
  });

  // Preserve legacy kpis shape derived only from verified transactions when present (never paymentIntents!)
  const txFallbackRecords: FinanceKpiRecord[] = (paymentTransactions || []).map((t) => ({
    currency: t.currency,
    verifiedCashCollected: t.status === 'VERIFIED_WEBHOOK' || t.status === 'RECONCILED' ? t.amount : 0,
    environment: t.environment,
    isPilot: t.isPilot,
    reconciled: Boolean(t.reconciled),
  }));

  return {
    flags: getServerPaymentFeatureFlags(),
    providers: listSafeProviderDescriptors(),
    kpis: aggregateFinanceKpisByCurrency(txFallbackRecords),
    canonicalKpis: { VND: canonicalVnd },
    scannedTransactionCount: paymentTransactions ? paymentTransactions.length : null,
    agingVnd: canonicalVnd.aging,
    ecosystemApps: ECOSYSTEM_PAYMENT_APPS,
    dataPolicy: 'CANONICAL_LEDGER_ONLY_NO_INTENT_BILLING',
  };
}

/**
 * Pilot test-data cleanup DRY RUN ONLY (never auto-deletes any financial history!).
 */
export async function dryRunPilotDataCleanup(actor: AuthenticatedActor) {
  assertPaymentPermission(actor, 'PAYMENT_VIEW', null);
  const db = getDb();
  const collections = [
    'paymentIntents',
    'paymentTransactions',
    'refundRequests',
    'financialJournalEntries',
    'billingObligations',
    'obligationReservations',
  ];
  const counts: Record<string, number> = {};
  for (const name of collections) {
    try {
      const snap = await db.collection(name).where('financialScope', '==', 'PILOT').limit(200).get();
      counts[name] = snap.size;
    } catch {
      counts[name] = -1;
    }
  }
  return {
    dryRun: true,
    deletedCount: 0,
    note: 'Không tự động xóa lịch sử tài chính. Chỉ liệt kê các bản ghi PILOT để quản trị viên xem xét.',
    pilotCountsByCollection: counts,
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
