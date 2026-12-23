import crypto from 'node:crypto';

function getConfiguredReceiptSecret(): string | null {
  const env = (process.env.SESSION_SECRET || process.env.OAUTH_SESSION_SECRET || '').trim();
  return env.length >= 16 ? env : null;
}

export function hasDurableReceiptSecret(): boolean {
  return getConfiguredReceiptSecret() !== null;
}

export interface OrderReceiptPayload {
  orderId: string;
  orderCode: string;
  exp: number; // epoch ms
}

/**
 * Generates a short-lived HMAC-signed token allowing a guest checkout session
 * to verify its own order status on /order-success without trusting URL params
 * or exposing PII by guessed orderCode alone.
 *
 * V2.0 Security Fix: Never falls back to a random per-instance secret in serverless
 * runtimes. If SESSION_SECRET / OAUTH_SESSION_SECRET is missing, returns null so
 * callers rely on authenticated account ownership instead of issuing an unverifiable token.
 */
export function createOrderReceiptToken(
  orderId: string,
  orderCode: string,
  ttlHours = 24
): string | null {
  const secret = getConfiguredReceiptSecret();
  if (!secret) return null;

  const payload: OrderReceiptPayload = {
    orderId,
    orderCode,
    exp: Date.now() + ttlHours * 3600_000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOrderReceiptToken(token: string | undefined | null): OrderReceiptPayload | null {
  if (!token || typeof token !== 'string') return null;
  const secret = getConfiguredReceiptSecret();
  if (!secret) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');

  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OrderReceiptPayload;
    if (!decoded.orderId || !decoded.orderCode || typeof decoded.exp !== 'number') return null;
    if (Date.now() > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

export interface PaymentAccessPayload {
  paymentIntentId: string;
  orderId: string;
  organizationId: string | null;
  scope: 'payment_read';
  exp: number;
}

export function createPaymentAccessToken(
  params: { paymentIntentId: string; orderId: string; organizationId?: string | null },
  ttlHours = 24
): string | null {
  const secret = getConfiguredReceiptSecret();
  if (!secret) return null;
  const payload: PaymentAccessPayload = {
    paymentIntentId: params.paymentIntentId,
    orderId: params.orderId,
    organizationId: params.organizationId ?? null,
    scope: 'payment_read',
    exp: Date.now() + ttlHours * 3600_000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyPaymentAccessToken(token: string | undefined | null): PaymentAccessPayload | null {
  if (!token || typeof token !== 'string') return null;
  const secret = getConfiguredReceiptSecret();
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as PaymentAccessPayload;
    if (
      decoded.scope !== 'payment_read' ||
      !decoded.paymentIntentId ||
      !decoded.orderId ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}
