import type { Request, Response } from 'express';

export function applyApiSecurityHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const g = globalThis as typeof globalThis & {
  __nexoRateBuckets?: Map<string, RateBucket>;
  __nexoIdempotency?: Map<string, { createdAt: number; response: unknown }>;
  __nexoCodeSeq?: Record<string, number>;
};

const rateBuckets = g.__nexoRateBuckets ?? new Map<string, RateBucket>();
g.__nexoRateBuckets = rateBuckets;

const idempotencyStore = g.__nexoIdempotency ?? new Map<string, { createdAt: number; response: unknown }>();
g.__nexoIdempotency = idempotencyStore;

const codeSeq = g.__nexoCodeSeq ?? {};
g.__nexoCodeSeq = codeSeq;

export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetInSec: number } {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, resetInSec: Math.ceil(windowMs / 1000) };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetInSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetInSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function getCachedIdempotency<T>(scope: string, key: string | undefined): T | null {
  if (!key) return null;
  const fullKey = `${scope}:${key}`;
  const entry = idempotencyStore.get(fullKey);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > 15 * 60_000) {
    idempotencyStore.delete(fullKey);
    return null;
  }
  return entry.response as T;
}

export function saveIdempotency(scope: string, key: string | undefined, response: unknown): void {
  if (!key) return;
  if (idempotencyStore.size > 2000) {
    const oldest = idempotencyStore.keys().next().value;
    if (oldest) idempotencyStore.delete(oldest);
  }
  idempotencyStore.set(`${scope}:${key}`, { createdAt: Date.now(), response });
}

export function sanitizeIdempotencyKey(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim();
  if (!cleaned || cleaned.length > 128) return undefined;
  if (!/^[a-zA-Z0-9_\-:.]+$/.test(cleaned)) return undefined;
  return cleaned;
}

export function generateBusinessCode(
  prefix: 'ORD' | 'QT' | 'LEAD' | 'TKT',
  explicitSequence?: number
): string {
  const year = new Date().getUTCFullYear();
  const bucketKey = `${prefix}-${year}`;
  const next =
    typeof explicitSequence === 'number' && Number.isInteger(explicitSequence) && explicitSequence > 0
      ? explicitSequence
      : (codeSeq[bucketKey] || 0) + 1;
  codeSeq[bucketKey] = Math.max(codeSeq[bucketKey] || 0, next);
  return `NEXO-${prefix}-${year}-${String(next).padStart(6, '0')}`;
}

export function parseJsonBody(req: Request): Record<string, unknown> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      const parsed = JSON.parse(req.body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}
