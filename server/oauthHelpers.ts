import crypto from 'node:crypto';
import type { CookieOptions, Request } from 'express';

export interface FacebookMemberProfile {
  id: string;
  name: string;
  email: string;
  photoURL: string;
}

interface SignedStatePayload {
  state: string;
  nonce: string;
  exp: number;
}

interface SignedSessionPayload {
  profile: FacebookMemberProfile;
  exp: number;
}

const STATE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const OAUTH_NONCE_COOKIE = 'oauth_state_nonce';
export const OAUTH_SESSION_COOKIE = 'oauth_session';

const g = globalThis as typeof globalThis & { __nexoEphemeralSecret?: string };

function getSigningSecret(): string {
  const configured = (
    process.env.SESSION_SECRET ||
    process.env.OAUTH_SESSION_SECRET ||
    process.env.FACEBOOK_CLIENT_SECRET ||
    ''
  ).trim();
  if (configured && configured.length >= 12) return configured;
  if (!g.__nexoEphemeralSecret) {
    g.__nexoEphemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return g.__nexoEphemeralSecret;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string | null {
  try {
    return Buffer.from(input, 'base64url').toString('utf8');
  } catch {
    return null;
  }
}

function signToken<T>(payload: T): string {
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyToken<T>(token: string | undefined): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  if (!safeEqualString(sig, expectedSig)) return null;
  const decoded = base64UrlDecode(encoded);
  if (!decoded) return null;
  try {
    return JSON.parse(decoded) as T;
  } catch {
    return null;
  }
}

export function getAppOrigin(req?: Request): string | null {
  const raw = process.env.APP_URL?.trim();
  if (raw) {
    try {
      const url = new URL(raw);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin;
    } catch {
      // fall through
    }
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  if (req) {
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
      .toString()
      .split(',')[0]
      .trim();
    const proto = (req.headers['x-forwarded-proto'] || 'https')
      .toString()
      .split(',')[0]
      .trim();
    if (
      host &&
      (host.includes('localhost') ||
        host.includes('127.0.0.1') ||
        host.endsWith('.vercel.app') ||
        host === 'nexoone.asia' ||
        host === 'www.nexoone.asia')
    ) {
      return `${proto === 'http' ? 'http' : 'https'}://${host}`;
    }
  }
  return null;
}

export function getOAuthRedirectUri(req?: Request): string | null {
  const origin = getAppOrigin(req);
  if (!origin) return null;
  return `${origin}/auth/callback`;
}

export function getCookieOptions(maxAgeMs: number): CookieOptions {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function parseCookieHeader(req: Request, name: string): string | undefined {
  const cookies = (req as Request & { cookies?: Record<string, string> }).cookies;
  if (cookies && typeof cookies[name] === 'string') {
    return cookies[name];
  }
  const rawHeader = req.headers.cookie;
  if (!rawHeader || typeof rawHeader !== 'string') return undefined;
  const segments = rawHeader.split(';');
  for (const seg of segments) {
    const eqIdx = seg.indexOf('=');
    if (eqIdx === -1) continue;
    const k = seg.slice(0, eqIdx).trim();
    if (k === name) {
      return decodeURIComponent(seg.slice(eqIdx + 1).trim());
    }
  }
  return undefined;
}

export function serializeCookie(
  name: string,
  value: string,
  options: { maxAgeMs: number; clear?: boolean }
): string {
  const maxAgeSec = options.clear ? 0 : Math.max(0, Math.floor(options.maxAgeMs / 1000));
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ];
  return parts.join('; ');
}

export function isAllowedRequestOrigin(req: Request): boolean {
  const originHeader = req.headers.origin;
  if (!originHeader || typeof originHeader !== 'string') return false;
  let parsedOrigin: string;
  try {
    parsedOrigin = new URL(originHeader).origin;
  } catch {
    return false;
  }
  const allowedOrigin = getAppOrigin(req);
  if (allowedOrigin && parsedOrigin === allowedOrigin) return true;
  const staticAllowed = new Set([
    'https://nexoone.asia',
    'https://www.nexoone.asia',
    'https://nexo-one-drab.vercel.app',
  ]);
  return staticAllowed.has(parsedOrigin);
}

export function createOAuthState(): { state: string; nonceCookieValue: string; maxAgeMs: number } {
  const state = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(24).toString('hex');
  const payload: SignedStatePayload = {
    state,
    nonce,
    exp: Date.now() + STATE_TTL_MS,
  };
  return {
    state,
    nonceCookieValue: signToken(payload),
    maxAgeMs: STATE_TTL_MS,
  };
}

export function consumeOAuthState(state: string, cookieValue: string | undefined): boolean {
  if (!state || !cookieValue) return false;
  const payload = verifyToken<SignedStatePayload>(cookieValue);
  if (!payload) return false;
  if (payload.exp <= Date.now()) return false;
  return safeEqualString(payload.state, state);
}

export function createMemberSession(profile: FacebookMemberProfile): {
  sessionToken: string;
  maxAgeMs: number;
} {
  const payload: SignedSessionPayload = {
    profile,
    exp: Date.now() + SESSION_TTL_MS,
  };
  return {
    sessionToken: signToken(payload),
    maxAgeMs: SESSION_TTL_MS,
  };
}

export function getMemberSession(sessionToken: string | undefined): FacebookMemberProfile | null {
  const payload = verifyToken<SignedSessionPayload>(sessionToken);
  if (!payload) return null;
  if (payload.exp <= Date.now()) return null;
  if (!payload.profile?.id) return null;
  return payload.profile;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderOAuthCallbackHtml(options: {
  ok: boolean;
  provider: 'facebook';
  targetOrigin?: string;
  errorMessage?: string;
}): string {
  const targetOrigin = options.targetOrigin || getAppOrigin() || '';
  const payload = options.ok
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: options.provider }
    : {
        type: 'OAUTH_AUTH_ERROR',
        provider: options.provider,
        error: options.errorMessage || 'Đăng nhập không thành công. Vui lòng thử lại.',
      };

  const safePayload = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeTargetOrigin = JSON.stringify(targetOrigin).replace(/</g, '\\u003c');
  const heading = options.ok ? 'Đăng nhập thành công' : 'Đăng nhập không thành công';
  const bodyText = options.ok
    ? 'Bạn có thể đóng cửa sổ này và quay lại NEXO ONE.'
    : escapeHtml(options.errorMessage || 'Vui lòng đóng cửa sổ và thử lại.');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(heading)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #F7F9FC; color: #081B33; }
    .card { background: #fff; border: 1px solid #E4E7EC; border-radius: 10px; padding: 24px 28px; max-width: 380px; text-align: center; }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 13px; color: #667085; margin: 0; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(heading)}</h1>
    <p>${bodyText}</p>
  </div>
  <script>
    (function () {
      try {
        var targetOrigin = ${safeTargetOrigin};
        if (window.opener && targetOrigin) {
          window.opener.postMessage(${safePayload}, targetOrigin);
        }
      } catch (e) {}
      setTimeout(function () { window.close(); }, 300);
    })();
  </script>
</body>
</html>`;
}
