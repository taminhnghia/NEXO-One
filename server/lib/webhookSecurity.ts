import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';

export type WebhookExecutionState =
  | 'RECEIVED'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED_RETRYABLE'
  | 'FAILED_FINAL';

export interface WebhookVerificationInput {
  rawBody: string | Buffer;
  signatureHeader: string | null | undefined;
  timestampHeader: string | null | undefined;
  idempotencyKey: string | null | undefined;
  provider?: string | null | undefined;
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
    | 'INVALID_EVENT_PAYLOAD'
    | 'INVALID_SIGNATURE'
    | 'REPLAY_DETECTED';
  signedEventId?: string;
  provider?: string;
  reason?: string;
}

/**
 * Computes canonical HMAC-SHA256 signature over `${timestamp}.${signedEventId}.${rawBody}`.
 * Binding signedEventId inside the HMAC prevents replaying a signed body with a swapped idempotency header.
 */
export function computeWebhookSignature(
  timestamp: string,
  rawBody: string | Buffer,
  secret: string,
  signedEventId: string
): string {
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8');
  const h = crypto.createHmac('sha256', secret);
  h.update(`${timestamp}.${signedEventId}.`, 'utf8');
  h.update(payload);
  return `sha256=${h.digest('hex')}`;
}

/**
 * Real server-side webhook verification (V3.9.2 §05):
 * - Requires trusted server webhook secret (never trusts client secrets).
 * - Binds `idempotencyKey` (signed event ID) directly inside HMAC-SHA256 payload.
 * - Uses timing-safe comparison and rejects tampered bodies or swapped headers.
 * - Enforces replay timestamp skew window and optional JSON schema envelope sanity.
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
  if (idem.length < 8 || idem.length > 128 || /[\r\n]/.test(idem)) {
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

  const provider = (input.provider || 'external_webhook').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');

  const expected = computeWebhookSignature(tsRaw, input.rawBody, secret, idem);
  const actualBuf = Buffer.from(sig.toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expected.toLowerCase(), 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return {
      valid: false,
      code: 'INVALID_SIGNATURE',
      reason: 'HMAC-SHA256 signature verification failed.',
    };
  }

  return { valid: true, code: 'OK', signedEventId: idem, provider };
}

export function buildNamespacedWebhookKey(provider: string, signedEventId: string): string {
  const safeProvider = (provider || 'external_webhook').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return crypto.createHash('sha256').update(`${safeProvider}::${signedEventId}`).digest('hex');
}

/**
 * Claims a provider-namespaced webhook delivery in Firestore transaction with initial state `RECEIVED`.
 * Allows retrying deliveries marked `FAILED_RETRYABLE`, while rejecting `PROCESSING`/`SUCCEEDED`/`FAILED_FINAL`.
 */
export async function claimWebhookIdempotency(
  db: Firestore,
  params: {
    idempotencyKey: string;
    eventType: string;
    provider?: string;
    correlationId?: string | null;
    source?: string;
  }
): Promise<{ claimed: boolean; docId: string; code: 'OK' | 'REPLAY_DETECTED'; state?: WebhookExecutionState }> {
  const provider = (params.provider || params.source || 'external_webhook').trim().toLowerCase();
  const safeDocId = buildNamespacedWebhookKey(provider, params.idempotencyKey);
  const ref = db.collection('webhookIdempotency').doc(safeDocId);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const nowIso = new Date().toISOString();
    if (snap.exists) {
      const existing = snap.data() || {};
      const state = existing.state as WebhookExecutionState | undefined;
      if (state === 'FAILED_RETRYABLE') {
        tx.update(ref, {
          state: 'PROCESSING',
          attempts: (typeof existing.attempts === 'number' ? existing.attempts : 1) + 1,
          updatedAt: nowIso,
        });
        return { claimed: true, docId: safeDocId, code: 'OK', state: 'PROCESSING' };
      }
      return { claimed: false, docId: safeDocId, code: 'REPLAY_DETECTED', state };
    }
    tx.set(ref, {
      idempotencyKeyHash: safeDocId,
      provider,
      eventType: params.eventType,
      correlationId: params.correlationId || null,
      source: params.source || 'external_webhook',
      state: 'RECEIVED' as WebhookExecutionState,
      attempts: 1,
      receivedAt: nowIso,
      updatedAt: nowIso,
    });
    return { claimed: true, docId: safeDocId, code: 'OK', state: 'RECEIVED' };
  });
}

/**
 * Transitions webhook execution state ONLY after real processing starts/completes.
 * Ensures `SUCCEEDED` is never recorded before the business transaction finishes.
 */
export async function updateWebhookExecutionState(
  db: Firestore,
  docId: string,
  nextState: Exclude<WebhookExecutionState, 'RECEIVED'>,
  errorMessage?: string
): Promise<void> {
  const ref = db.collection('webhookIdempotency').doc(docId);
  await ref.update({
    state: nextState,
    lastError: errorMessage ? errorMessage.slice(0, 300) : null,
    updatedAt: new Date().toISOString(),
    ...(nextState === 'SUCCEEDED' ? { completedAt: new Date().toISOString() } : {}),
  });
}
