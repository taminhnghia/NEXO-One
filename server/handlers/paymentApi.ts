import type { Request, Response } from 'express';
import { getServerPaymentFeatureFlags } from '../envConfig.js';
import { checkRateLimit, getClientIp, parseJsonBody } from '../httpUtils.js';
import { requireAuth } from '../lib/auth.js';
import { rejectSpoofedRoleClaim } from '../lib/authorization.js';
import { AppError, sendSuccess } from '../lib/errors.js';
import { ECOSYSTEM_PAYMENT_APPS, OWNER_PAYMENT_SETUP_STEPS_VI } from '../../src/data/paymentCore.js';
import { listSafeProviderDescriptors } from '../services/paymentProviders.js';
import {
  approveRefundRequest,
  createServerPaymentIntent,
  getFinanceOverview,
  listPaymentIntentsForActor,
  processVerifiedPaymentWebhook,
  runReconciliationCsvDryRun,
  validateEcosystemPaymentRequest,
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
        version: 'V3.9.5',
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
    sendSuccess(res, 201, result, requestId);
    return true;
  }

  if (action === 'payment_intents_list') {
    if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const actor = await requireAuth(req);
    const orgId = typeof req.query?.organizationId === 'string' ? req.query.organizationId : null;
    const items = await listPaymentIntentsForActor(actor, orgId);
    sendSuccess(res, 200, { items }, requestId);
    return true;
  }

  if (action === 'payment_webhook') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const expectedProvider = typeof req.query?.provider === 'string' ? req.query.provider : '';
    const rawBody =
      typeof (req as unknown as { rawBody?: unknown }).rawBody === 'string' ||
      Buffer.isBuffer((req as unknown as { rawBody?: unknown }).rawBody)
        ? ((req as unknown as { rawBody: string | Buffer }).rawBody)
        : typeof req.body === 'string'
          ? req.body
          : JSON.stringify(req.body || {});
    const envMode = req.query?.env === 'live' ? 'live' : 'sandbox';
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

  if (action === 'payment_ecosystem_validate') {
    if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    const body = parseJsonBody(req);
    const result = validateEcosystemPaymentRequest({
      appId: String(body.appId || ''),
      organizationId: String(body.organizationId || ''),
      correlationId: String(body.correlationId || requestId),
      idempotencyKey: String(body.idempotencyKey || ''),
      signature: String(body.signature || ''),
      hasConsent: body.hasConsent === true,
    });
    sendSuccess(res, 200, result, requestId);
    return true;
  }

  throw new AppError(400, 'VALIDATION_ERROR', `Hành động thanh toán không hợp lệ: ${action}`);
}
