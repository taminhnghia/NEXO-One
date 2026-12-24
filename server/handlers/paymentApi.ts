import type { Request, Response } from 'express';
import { getServerPaymentFeatureFlags } from '../envConfig.js';
import { checkRateLimit, getClientIp, parseJsonBody } from '../httpUtils.js';
import { requireAuth } from '../lib/auth.js';
import { rejectSpoofedRoleClaim } from '../lib/authorization.js';
import { AppError, sendSuccess } from '../lib/errors.js';
import {
  ECOSYSTEM_PAYMENT_APPS,
  OWNER_PAYMENT_SETUP_STEPS_VI,
  PAYMENT_PLATFORM_VERSION,
  type PaymentEnvironmentMode,
} from '../../src/data/paymentCore.js';
import { listSafeProviderDescriptors } from '../services/paymentProviders.js';
import {
  approveReconciliationBatch,
  approveRefundRequest,
  cancelPaymentIntent,
  createRefundRequest,
  createServerPaymentIntent,
  dryRunPilotDataCleanup,
  getFinanceOverview,
  getPaymentIntentStatusForViewer,
  listAuditLogsForActor,
  listCheckoutEligibleMethods,
  listPaymentIntentsForActor,
  listTransactionsForActor,
  processVerifiedPaymentWebhook,
  recordVerifiedRefundEvidence,
  recoverPaymentIntent,
  resolveOrderObligationsForActor,
  runReconciliationCsvDryRun,
  validateEcosystemPaymentRequestWithDb,
} from '../services/paymentService.js';

/**
 * Handles payment_* actions routed through the existing /api/ops.ts serverless function
 * to strictly preserve the 12-function Vercel Hobby deployment budget.
 */
export async function handlePaymentAction(
  action: string,
  req: Request,
  res: Response,
  requestId: string
): Promise<boolean> {
  if (!action.startsWith('payment_')) return false;

  if (action === 'payment_flags') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    sendSuccess(
      res,
      200,
      {
        version: PAYMENT_PLATFORM_VERSION,
        flags: getServerPaymentFeatureFlags(),
        providers: listSafeProviderDescriptors(),
        ecosystemApps: ECOSYSTEM_PAYMENT_APPS,
        ownerSetupSteps: OWNER_PAYMENT_SETUP_STEPS_VI,
      },
      requestId
    );
    return true;
  }

  if (action === 'payment_providers') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    sendSuccess(res, 200, { providers: listSafeProviderDescriptors() }, requestId);
    return true;
  }

  if (action === 'payment_eligibility') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const currency = typeof req.query?.currency === 'string' ? req.query.currency.toUpperCase() : 'VND';
    const rawEnv = typeof req.query?.env === 'string' ? req.query.env.toLowerCase() : 'mock';
    const env: PaymentEnvironmentMode = rawEnv === 'live' ? 'live' : rawEnv === 'sandbox' ? 'sandbox' : 'mock';
    sendSuccess(res, 200, { currency, environment: env, methods: listCheckoutEligibleMethods(currency, env) }, requestId);
    return true;
  }

  if (action === 'payment_obligations') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const orderId = typeof req.query?.orderId === 'string' ? req.query.orderId.trim() : '';
    const rawEnv = typeof req.query?.env === 'string' ? req.query.env.toLowerCase() : 'live';
    const env: PaymentEnvironmentMode = rawEnv === 'mock' ? 'mock' : rawEnv === 'sandbox' ? 'sandbox' : 'live';
    if (!orderId) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu orderId.');
    const result = await resolveOrderObligationsForActor(actor, orderId, env);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_intent_create') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const ip = getClientIp(req);
    const rl = checkRateLimit(`pay_intent:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.resetInSec));
      throw new AppError(429, 'RATE_LIMITED', 'Bạn thao tác thanh toán quá nhanh.');
    }
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const result = await createServerPaymentIntent(actor, body, requestId);
    sendSuccess(res, result.deduplicated ? 200 : 201, result, requestId);
    return true;
  }

  if (action === 'payment_intent_status') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const paymentIntentId =
      typeof req.query?.intentId === 'string'
        ? req.query.intentId.trim()
        : typeof req.query?.paymentIntentId === 'string'
          ? req.query.paymentIntentId.trim()
          : '';
    if (!paymentIntentId) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu paymentIntentId.');
    const accessToken =
      typeof req.query?.token === 'string'
        ? req.query.token
        : typeof req.headers['x-payment-access-token'] === 'string'
          ? req.headers['x-payment-access-token']
          : null;
    let actor = null;
    if (req.headers.authorization) {
      actor = await requireAuth(req);
    }
    const result = await getPaymentIntentStatusForViewer({ paymentIntentId, actor, accessToken });
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_intent_cancel') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const paymentIntentId = String(body.paymentIntentId || '').trim();
    const reason = String(body.reason || 'Customer cancelled').trim();
    if (!paymentIntentId) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu paymentIntentId.');
    const result = await cancelPaymentIntent(actor, paymentIntentId, reason, requestId);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_intent_recover') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const paymentIntentId = String(body.paymentIntentId || '').trim();
    if (!paymentIntentId) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu paymentIntentId.');
    const result = await recoverPaymentIntent(actor, paymentIntentId, requestId);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_intents_list') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const orgId = typeof req.query?.organizationId === 'string' ? req.query.organizationId : null;
    const limit = typeof req.query?.limit === 'string' ? Number(req.query.limit) : undefined;
    const cursor = typeof req.query?.cursor === 'string' ? req.query.cursor : null;
    const result = await listPaymentIntentsForActor(actor, { organizationId: orgId, limit, cursor });
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_transactions_list') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const orgId = typeof req.query?.organizationId === 'string' ? req.query.organizationId : null;
    const limit = typeof req.query?.limit === 'string' ? Number(req.query.limit) : undefined;
    const result = await listTransactionsForActor(actor, { organizationId: orgId, limit });
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_audit_logs') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const orgId = typeof req.query?.organizationId === 'string' ? req.query.organizationId : null;
    const limit = typeof req.query?.limit === 'string' ? Number(req.query.limit) : undefined;
    const result = await listAuditLogsForActor(actor, { organizationId: orgId, limit });
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_webhook') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const expectedProvider = typeof req.query?.provider === 'string' ? req.query.provider : '';
    const rawBody =
      typeof (req as unknown as { rawBody?: unknown }).rawBody === 'string' ||
      Buffer.isBuffer((req as unknown as { rawBody?: unknown }).rawBody)
        ? (req as unknown as { rawBody: string | Buffer }).rawBody
        : typeof req.body === 'string'
          ? req.body
          : JSON.stringify(req.body || {});
    const rawEnv = typeof req.query?.env === 'string' ? req.query.env.toLowerCase() : 'mock';
    const envMode: PaymentEnvironmentMode = rawEnv === 'live' ? 'live' : rawEnv === 'sandbox' ? 'sandbox' : 'mock';
    const result = await processVerifiedPaymentWebhook({
      expectedProvider,
      headerProvider: typeof req.headers['x-nexo-provider'] === 'string' ? req.headers['x-nexo-provider'] : null,
      rawBody,
      signatureHeader:
        typeof req.headers['x-nexo-signature'] === 'string'
          ? req.headers['x-nexo-signature']
          : typeof req.headers['x-payos-signature'] === 'string'
            ? req.headers['x-payos-signature']
            : null,
      timestampHeader:
        typeof req.headers['x-nexo-timestamp'] === 'string' ? req.headers['x-nexo-timestamp'] : null,
      idempotencyKey:
        typeof req.headers['x-nexo-idempotency-key'] === 'string'
          ? req.headers['x-nexo-idempotency-key']
          : null,
      environment: envMode,
      correlationId: requestId,
    });
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_reconcile_csv') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const result = await runReconciliationCsvDryRun(actor, body);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_reconcile_approve') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const result = await approveReconciliationBatch(actor, body, requestId);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_refund_create') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const result = await createRefundRequest(actor, body, requestId);
    sendSuccess(res, 201, result, requestId);
    return true;
  }

  if (action === 'payment_refund_evidence') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const result = await recordVerifiedRefundEvidence(actor, body, requestId);
    sendSuccess(res, 201, result, requestId);
    return true;
  }

  if (action === 'payment_refund_approve') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const body = parseJsonBody(req);
    rejectSpoofedRoleClaim(body);
    const result = await approveRefundRequest(actor, body, requestId);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_finance_kpis') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const orgId = typeof req.query?.organizationId === 'string' ? req.query.organizationId : null;
    const result = await getFinanceOverview(actor, orgId);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_pilot_cleanup_dry_run') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const result = await dryRunPilotDataCleanup(actor);
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  if (action === 'payment_ecosystem_validate') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const body = parseJsonBody(req);
    const result = await validateEcosystemPaymentRequestWithDb({
      appId: String(body.appId || ''),
      organizationId: String(body.organizationId || ''),
      correlationId: String(body.correlationId || requestId),
      idempotencyKey: String(body.idempotencyKey || ''),
      timestampIso: String(
        req.headers['x-ecosystem-timestamp'] || body.timestampIso || ''
      ),
      rawPayload: JSON.stringify(body.payload ?? body),
      signature: String(
        req.headers['x-ecosystem-signature'] || body.signature || ''
      ),
    });
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  throw new AppError(400, 'VALIDATION_ERROR', `Hành động thanh toán không hợp lệ: ${action}`);
}
