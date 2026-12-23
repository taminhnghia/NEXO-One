import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';

export type WebhookExecutionState =
  | 'RECEIVED'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED_RETRYABLE'
  | 'FAILED_FINAL'
  | 'DEAD_LETTER';

export interface WebhookVerificationInput {
  rawBody: string | Buffer;
  signatureHeader: string | null | undefined;
  timestampHeader: string | null | undefined;
  idempotencyKey: string | null | undefined;
  /** REQUIRED trusted provider identity configured by the server route (NEVER from arbitrary client header). */
  expectedProvider: string;
  /** Optional provider header checked ONLY for match against expectedProvider. */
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
    | 'INVALID_PROVIDER'
    | 'INVALID_EVENT_PAYLOAD'
    | 'INVALID_SIGNATURE'
    | 'REPLAY_DETECTED';
  signedEventId?: string;
  provider?: string;
  reason?: string;
}

function normalizeProvider(raw: string | null | undefined): string {
  return (raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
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
 * Real server-side webhook verification (V3.9.4 Mini 17B):
 * - Requires trusted server webhook secret (never trusts client secrets).
 * - Requires route-configured `expectedProvider` (fail-closed; rejects missing or mismatched provider headers).
 * - Binds `idempotencyKey` (signed event ID) directly inside HMAC-SHA256 payload.
 * - Uses timing-safe comparison and rejects tampered bodies or swapped headers.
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

  const trustedProvider = normalizeProvider(input.expectedProvider);
  if (!trustedProvider) {
    return {
      valid: false,
      code: 'INVALID_PROVIDER',
      reason: 'Trusted route expectedProvider configuration is required (fail-closed).',
    };
  }
  const headerProvider = normalizeProvider(input.provider);
  if (headerProvider && headerProvider !== trustedProvider) {
    return {
      valid: false,
      code: 'INVALID_PROVIDER',
      reason: 'Webhook provider header does not match trusted route configuration.',
    };
  }
  const provider = trustedProvider;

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

/**
 * Requires a trusted, non-empty normalized provider identity and event ID.
 * Fails closed (throws) instead of falling back to an untrusted generic namespace.
 */
export function buildNamespacedWebhookKey(provider: string, signedEventId: string): string {
  const safeProvider = normalizeProvider(provider);
  if (!safeProvider) {
    throw new Error('INVALID_PROVIDER: Trusted webhook provider identity is required.');
  }
  const safeEventId = (signedEventId || '').trim();
  if (!safeEventId) {
    throw new Error('MISSING_IDEMPOTENCY_KEY: Signed webhook event ID is required.');
  }
  return crypto.createHash('sha256').update(`${safeProvider}::${safeEventId}`).digest('hex');
}

export interface WebhookLeaseSnapshot {
  state: WebhookExecutionState;
  attempts: number;
  maxAttempts: number;
  leaseExpiresAtMs: number | null;
}

/**
 * Pure webhook execution lease & recovery evaluator (Mega 16 §06).
 * Handles atomic claim, concurrent active lease rejection, expired lease recovery,
 * bounded retries, and dead-letter locking.
 */
export function evaluateWebhookLeaseTransition(
  existing: WebhookLeaseSnapshot | null,
  nowMs: number
): {
  canClaim: boolean;
  nextState: WebhookExecutionState;
  nextAttempts: number;
  code: 'OK' | 'REPLAY_DETECTED' | 'LEASE_ACTIVE' | 'DEAD_LETTERED';
  isLeaseRecovery: boolean;
} {
  if (!existing) {
    return { canClaim: true, nextState: 'PROCESSING', nextAttempts: 1, code: 'OK', isLeaseRecovery: false };
  }
  if (existing.state === 'SUCCEEDED' || existing.state === 'FAILED_FINAL') {
    return { canClaim: false, nextState: existing.state, nextAttempts: existing.attempts, code: 'REPLAY_DETECTED', isLeaseRecovery: false };
  }
  if (existing.state === 'DEAD_LETTER') {
    return { canClaim: false, nextState: 'DEAD_LETTER', nextAttempts: existing.attempts, code: 'DEAD_LETTERED', isLeaseRecovery: false };
  }
  if (existing.state === 'PROCESSING' || existing.state === 'RECEIVED') {
    const expired = existing.leaseExpiresAtMs !== null && existing.leaseExpiresAtMs <= nowMs;
    if (!expired) {
      return { canClaim: false, nextState: existing.state, nextAttempts: existing.attempts, code: 'LEASE_ACTIVE', isLeaseRecovery: false };
    }
    if (existing.attempts >= existing.maxAttempts) {
      return { canClaim: false, nextState: 'DEAD_LETTER', nextAttempts: existing.attempts, code: 'DEAD_LETTERED', isLeaseRecovery: true };
    }
    return { canClaim: true, nextState: 'PROCESSING', nextAttempts: existing.attempts + 1, code: 'OK', isLeaseRecovery: true };
  }
  // FAILED_RETRYABLE
  if (existing.attempts >= existing.maxAttempts) {
    return { canClaim: false, nextState: 'DEAD_LETTER', nextAttempts: existing.attempts, code: 'DEAD_LETTERED', isLeaseRecovery: false };
  }
  return { canClaim: true, nextState: 'PROCESSING', nextAttempts: existing.attempts + 1, code: 'OK', isLeaseRecovery: true };
}

/**
 * Claims a provider-namespaced webhook delivery in Firestore transaction with a processing lease.
 * Recovers stuck `RECEIVED`/`PROCESSING` events once their lease expires up to `maxAttempts`.
 */
export async function claimWebhookIdempotency(
  db: Firestore,
  params: {
    idempotencyKey: string;
    eventType: string;
    /** Route-bound trusted provider identity. */
    provider: string;
    correlationId?: string | null;
    source?: string;
    leaseOwner?: string;
    leaseDurationMs?: number;
    maxAttempts?: number;
    nowMs?: number;
  }
): Promise<{
  claimed: boolean;
  docId: string;
  code: 'OK' | 'REPLAY_DETECTED' | 'LEASE_ACTIVE' | 'DEAD_LETTERED';
  state: WebhookExecutionState;
  attempts: number;
  isLeaseRecovery: boolean;
}> {
  const provider = normalizeProvider(params.provider);
  if (!provider) {
    throw new Error('INVALID_PROVIDER: Trusted webhook provider identity is required for persistence.');
  }
  const safeDocId = buildNamespacedWebhookKey(provider, params.idempotencyKey);
  const ref = db.collection('webhookIdempotency').doc(safeDocId);
  const nowMs = params.nowMs ?? Date.now();
  const leaseMs = Math.max(5_000, params.leaseDurationMs ?? 60_000);
  const maxAttempts = Math.max(1, Math.min(10, params.maxAttempts ?? 3));
  const leaseOwner = params.leaseOwner || `worker_${process.pid}`;

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const nowIso = new Date(nowMs).toISOString();
    const existingData = snap.exists ? snap.data() || {} : null;
    const transition = evaluateWebhookLeaseTransition(
      existingData
        ? {
            state: (existingData.state as WebhookExecutionState) || 'RECEIVED',
            attempts: typeof existingData.attempts === 'number' ? existingData.attempts : 1,
            maxAttempts: typeof existingData.maxAttempts === 'number' ? existingData.maxAttempts : maxAttempts,
            leaseExpiresAtMs:
              typeof existingData.leaseExpiresAtMs === 'number' ? existingData.leaseExpiresAtMs : null,
          }
        : null,
      nowMs
    );

    if (!transition.canClaim) {
      if (snap.exists && transition.nextState === 'DEAD_LETTER' && existingData?.state !== 'DEAD_LETTER') {
        tx.update(ref, {
          state: 'DEAD_LETTER',
          deadLetteredAt: nowIso,
          updatedAt: nowIso,
          lastError: 'MAX_ATTEMPTS_EXCEEDED_AFTER_LEASE_EXPIRY',
        });
      }
      return {
        claimed: false,
        docId: safeDocId,
        code: transition.code,
        state: transition.nextState,
        attempts: transition.nextAttempts,
        isLeaseRecovery: transition.isLeaseRecovery,
      };
    }

    if (!snap.exists) {
      tx.set(ref, {
        idempotencyKeyHash: safeDocId,
        provider,
        eventType: params.eventType,
        correlationId: params.correlationId || null,
        source: normalizeProvider(params.source) || provider,
        state: 'PROCESSING' as WebhookExecutionState,
        attempts: 1,
        maxAttempts,
        leaseOwner,
        leaseExpiresAtMs: nowMs + leaseMs,
        receivedAt: nowIso,
        updatedAt: nowIso,
      });
    } else {
      tx.update(ref, {
        state: 'PROCESSING' as WebhookExecutionState,
        attempts: transition.nextAttempts,
        leaseOwner,
        leaseExpiresAtMs: nowMs + leaseMs,
        updatedAt: nowIso,
        recoveredFromLease: transition.isLeaseRecovery,
      });
    }

    return {
      claimed: true,
      docId: safeDocId,
      code: 'OK',
      state: 'PROCESSING',
      attempts: transition.nextAttempts,
      isLeaseRecovery: transition.isLeaseRecovery,
    };
  });
}

/**
 * Transitions webhook execution state ONLY after real processing finishes.
 * Automatically moves exhausted retryable failures into `DEAD_LETTER`.
 */
export async function updateWebhookExecutionState(
  db: Firestore,
  docId: string,
  nextState: Exclude<WebhookExecutionState, 'RECEIVED'>,
  options?: { errorMessage?: string; attempts?: number; maxAttempts?: number; nowMs?: number }
): Promise<WebhookExecutionState> {
  if (!docId || !docId.trim()) {
    throw new Error('MISSING_IDEMPOTENCY_KEY: Valid webhook docId is required.');
  }
  const ref = db.collection('webhookIdempotency').doc(docId);
  const nowMs = options?.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const resolvedState: WebhookExecutionState =
    nextState === 'FAILED_RETRYABLE' &&
    typeof options?.attempts === 'number' &&
    typeof options?.maxAttempts === 'number' &&
    options.attempts >= options.maxAttempts
      ? 'DEAD_LETTER'
      : nextState;

  await ref.update({
    state: resolvedState,
    leaseOwner: resolvedState === 'PROCESSING' ? undefined : null,
    leaseExpiresAtMs: resolvedState === 'PROCESSING' ? undefined : null,
    lastError: options?.errorMessage ? options.errorMessage.slice(0, 300) : null,
    updatedAt: nowIso,
    ...(resolvedState === 'SUCCEEDED' ? { completedAt: nowIso } : {}),
    ...(resolvedState === 'DEAD_LETTER' ? { deadLetteredAt: nowIso } : {}),
  });
  return resolvedState;
}

/**
 * Manual authorized replay of a DEAD_LETTER webhook delivery (records audit trail metadata).
 * Fails closed if the persisted delivery record lacks a trusted provider identity.
 */
export async function replayDeadLetterWebhook(
  db: Firestore,
  params: { docId: string; actorUid: string; reason: string; expectedProvider?: string; nowMs?: number }
): Promise<{ replayed: boolean; state: WebhookExecutionState }> {
  if (!params.docId || !params.docId.trim()) {
    throw new Error('MISSING_IDEMPOTENCY_KEY: Valid webhook docId is required.');
  }
  const ref = db.collection('webhookIdempotency').doc(params.docId);
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      throw new Error('WEBHOOK_DELIVERY_NOT_FOUND');
    }
    const data = snap.data() || {};
    const storedProvider = normalizeProvider(typeof data.provider === 'string' ? data.provider : '');
    if (!storedProvider) {
      throw new Error('INVALID_PROVIDER: Stored webhook record lacks a trusted provider identity.');
    }
    if (params.expectedProvider !== undefined) {
      const trustedExpected = normalizeProvider(params.expectedProvider);
      if (!trustedExpected || trustedExpected !== storedProvider) {
        throw new Error('INVALID_PROVIDER: Webhook provider does not match expected route provider.');
      }
    }
    if (data.state !== 'DEAD_LETTER') {
      return { replayed: false, state: data.state as WebhookExecutionState };
    }
    tx.update(ref, {
      state: 'FAILED_RETRYABLE',
      attempts: 0,
      leaseOwner: null,
      leaseExpiresAtMs: null,
      lastReplayBy: params.actorUid,
      lastReplayReason: params.reason.slice(0, 240),
      lastReplayAt: nowIso,
      updatedAt: nowIso,
    });
    return { replayed: true, state: 'FAILED_RETRYABLE' };
  });
}
