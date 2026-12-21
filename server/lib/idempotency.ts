import crypto from 'node:crypto';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { AppError } from './errors.js';

function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  const obj = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(obj).sort()) {
    sorted[key] = canonicalize(obj[key]);
  }
  return sorted;
}

export function hashPayload(payload: unknown): string {
  const canonical = JSON.stringify(canonicalize(payload));
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function makeIdempotencyDocId(scope: string, key: string): string {
  return crypto.createHash('sha256').update(`${scope}:${key}`).digest('hex').slice(0, 48);
}

export interface IdempotencyCheckResult<T> {
  replayed: boolean;
  response?: T;
}

/**
 * Persistent Firestore-backed atomic idempotency runner.
 * - Throws 503 if caller didn't pass a real Firestore handle (never falls back to RAM Map).
 * - If same key + same payload fingerprint already completed: returns replayed response.
 * - If same key + different payload fingerprint: throws 409 IDEMPOTENCY_CONFLICT.
 */
export async function executeIdempotentTransaction<T extends Record<string, unknown>>(
  db: Firestore,
  params: {
    scope: string;
    key: string | undefined;
    payload: unknown;
    actorUid: string;
    ttlHours?: number;
    run: (tx: FirebaseFirestore.Transaction) => Promise<T>;
  }
): Promise<IdempotencyCheckResult<T> & { response: T }> {
  const { scope, key, payload, actorUid, ttlHours = 24, run } = params;

  if (!key) {
    const result = await db.runTransaction(async (tx) => run(tx));
    return { replayed: false, response: result };
  }

  const docId = makeIdempotencyDocId(scope, key);
  const fingerprint = hashPayload(payload);
  const ref = db.collection('idempotencyKeys').doc(docId);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists) {
      const existing = snap.data() || {};
      if (existing.requestHash !== fingerprint) {
        throw new AppError(
          409,
          'IDEMPOTENCY_CONFLICT',
          'Idempotency-Key đã được sử dụng với nội dung yêu cầu khác.'
        );
      }
      if (existing.status === 'completed' && existing.response) {
        return {
          replayed: true,
          response: existing.response as T,
        };
      }
      throw new AppError(
        409,
        'CONFLICT',
        'Yêu cầu tương tự đang được xử lý. Vui lòng thử lại sau giây lát.'
      );
    }

    const result = await run(tx);
    const expiresAt = new Date(Date.now() + ttlHours * 3600_000).toISOString();

    tx.set(ref, {
      scope,
      keyHash: docId,
      requestHash: fingerprint,
      actorUid: actorUid || 'anonymous',
      status: 'completed',
      response: result,
      createdAt: FieldValue.serverTimestamp(),
      expiresAt,
    });

    return {
      replayed: false,
      response: result,
    };
  });
}
