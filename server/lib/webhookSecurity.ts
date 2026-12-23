import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';

export interface WebhookVerificationInput {
  rawBody: string | Buffer;
  signatureHeader: string | null | undefined;
  timestampHeader: string | null | undefined;
  idempotencyKey: string | null | undefined;
  correlationId?: string | null | undefined;
  secret: string | null | undefined;
  maxSkewSeconds?: number;
  nowMs?: number;
}

export interface WebhookVerificationResult {
  valid: boolean;
  code:
    | 'OK'
    | 'SECRET_NOT_CONFIGURED'
    | 'MISSING_SIGNATURE'
    | 'INVALID_TIMESTAMP'
    | 'TIMESTAMP_OUT_OF_WINDOW'
    | 'MISSING_IDEMPOTENCY_KEY'
    | 'INVALID_SIGNATURE'
    | 'REPLAY_DETECTED';
  reason?: string;
}

/**
 * Computes canonical HMAC-SHA256 signature over `${timestamp}.${rawBody}`.
 */
export function computeWebhookSignature(
  timestamp: string,
  rawBody: string | Buffer,
  secret: string
): string {
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8');
  const h = crypto.createHmac('sha256', secret);
  h.update(`${timestamp}.`, 'utf8');
  h.update(payload);
  return `sha256=${h.digest('hex')}`;
}

/**
 * Real server-side webhook verification (V3.9.1 Phase A04):
 * - Requires trusted server webhook secret (never trusts client secrets).
 * - Verifies HMAC-SHA256 over `${timestamp}.${rawBody}` using timing-safe comparison.
 * - Rejects arbitrary `sha256=...` values and modified bodies.
 * - Enforces replay timestamp skew window and minimum idempotency key length.
 */
export function verifyWebhookSignatureAndEnvelope(
  input: WebhookVerificationInput
): WebhookVerificationResult {
  const secret = (input.secret || '').trim();
  if (!secret || secret.length < 16) {
    return {
      valid: false,
      code: 'SECRET_NOT_CONFIGURED',
      reason: 'Webhook signing secret is not configured on the server.',
    };
  }

  const sig = (input.signatureHeader || '').trim();
  if (!/^sha256=[a-f0-9]{64}$/i.test(sig)) {
    return {
      valid: false,
      code: 'MISSING_SIGNATURE',
      reason: 'Missing or malformed sha256 HMAC signature header.',
    };
  }

  const idem = (input.idempotencyKey || '').trim();
  if (idem.length < 8 || idem.length > 128) {
    return {
      valid: false,
      code: 'MISSING_IDEMPOTENCY_KEY',
      reason: 'Valid X-Nexo-Idempotency-Key header (8..128 chars) is required.',
    };
  }

  const tsRaw = (input.timestampHeader || '').trim();
  const tsMs = Date.parse(tsRaw);
  if (!Number.isFinite(tsMs)) {
    return {
      valid: false,
      code: 'INVALID_TIMESTAMP',
      reason: 'Invalid X-Nexo-Timestamp header.',
    };
  }

  const maxSkewMs = (input.maxSkewSeconds ?? 300) * 1000;
  const now = input.nowMs ?? Date.now();
  if (Math.abs(now - tsMs) > maxSkewMs) {
    return {
      valid: false,
      code: 'TIMESTAMP_OUT_OF_WINDOW',
      reason: 'Webhook timestamp is outside the permitted replay window.',
    };
  }

  const expected = computeWebhookSignature(tsRaw, input.rawBody, secret);
  const actualBuf = Buffer.from(sig.toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expected.toLowerCase(), 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return {
      valid: false,
      code: 'INVALID_SIGNATURE',
      reason: 'HMAC-SHA256 signature verification failed.',
    };
  }

  return { valid: true, code: 'OK' };
}

/**
 * Persists and claims a webhook idempotency key inside Firestore transaction.
 * Fails closed on duplicate replay so replayed events are never processed twice.
 */
export async function claimWebhookIdempotency(
  db: Firestore,
  params: {
    idempotencyKey: string;
    eventType: string;
    correlationId?: string | null;
    source?: string;
  }
): Promise<{ claimed: boolean; code: 'OK' | 'REPLAY_DETECTED' }> {
  const safeDocId = crypto.createHash('sha256').update(params.idempotencyKey).digest('hex');
  const ref = db.collection('webhookIdempotency').doc(safeDocId);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists) {
      return { claimed: false, code: 'REPLAY_DETECTED' };
    }
    tx.set(ref, {
      idempotencyKeyHash: safeDocId,
      eventType: params.eventType,
      correlationId: params.correlationId || null,
      source: params.source || 'external_webhook',
      receivedAt: new Date().toISOString(),
    });
    return { claimed: true, code: 'OK' };
  });
}
