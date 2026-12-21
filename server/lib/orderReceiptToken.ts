import crypto from 'node:crypto';

const EPHEMERAL_RECEIPT_KEY = crypto.randomBytes(32).toString('hex');

function getReceiptSecret(): string {
  const env = (process.env.SESSION_SECRET || process.env.OAUTH_SESSION_SECRET || '').trim();
  return env.length >= 16 ? env : EPHEMERAL_RECEIPT_KEY;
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
 */
export function createOrderReceiptToken(orderId: string, orderCode: string, ttlHours = 24): string {
  const payload: OrderReceiptPayload = {
    orderId,
    orderCode,
    exp: Date.now() + ttlHours * 3600_000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getReceiptSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOrderReceiptToken(token: string | undefined | null): OrderReceiptPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getReceiptSecret())
    .update(encoded)
    .digest('base64url');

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
