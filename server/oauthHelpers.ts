import crypto from 'node:crypto';
import type { CookieOptions, Request } from 'express';

export interface FacebookMemberProfile {
  id: string;
  name: string;
  email: string;
  photoURL: string;
}

interface PendingStateEntry {
  nonce: string;
  expiresAt: number;
}

interface SessionEntry {
  profile: FacebookMemberProfile;
  expiresAt: number;
}

const STATE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_STORE_SIZE = 1000;

export const OAUTH_NONCE_COOKIE = 'oauth_state_nonce';
export const OAUTH_SESSION_COOKIE = 'oauth_session';

const globalStore = globalThis as typeof globalThis & {
  __nexoOAuthStates?: Map<string, PendingStateEntry>;
  __nexoOAuthSessions?: Map<string, SessionEntry>;
};

const pendingStates = globalStore.__nexoOAuthStates ?? new Map<string, PendingStateEntry>();
globalStore.__nexoOAuthStates = pendingStates;

const sessions = globalStore.__nexoOAuthSessions ?? new Map<string, SessionEntry>();
globalStore.__nexoOAuthSessions = sessions;

function pruneExpired<T extends { expiresAt: number }>(map: Map<string, T>) {
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if (v.expiresAt <= now) {
      map.delete(k);
    }
  }
  while (map.size >= MAX_STORE_SIZE) {
    const oldestKey = map.keys().next().value;
    if (!oldestKey) break;
    map.delete(oldestKey);
  }
}

export function getAppOrigin(): string | null {
  const raw = process.env.APP_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getOAuthRedirectUri(): string | null {
  const origin = getAppOrigin();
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

export function isAllowedRequestOrigin(req: Request): boolean {
  const allowedOrigin = getAppOrigin();
  if (!allowedOrigin) return false;
  const originHeader = req.get('origin');
  if (!originHeader) return false;
  try {
    return new URL(originHeader).origin === allowedOrigin;
  } catch {
    return false;
  }
}

export function createOAuthState(): { state: string; nonce: string; maxAgeMs: number } {
  pruneExpired(pendingStates);
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, { nonce, expiresAt: Date.now() + STATE_TTL_MS });
  return { state, nonce, maxAgeMs: STATE_TTL_MS };
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function consumeOAuthState(state: string, cookieNonce: string | undefined): boolean {
  if (!state || !cookieNonce) return false;
  const entry = pendingStates.get(state);
  pendingStates.delete(state); // single-use regardless of outcome
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) return false;
  return safeEqualHex(entry.nonce, cookieNonce);
}

export function createMemberSession(profile: FacebookMemberProfile): { sessionId: string; maxAgeMs: number } {
  pruneExpired(sessions);
  const sessionId = crypto.randomBytes(32).toString('hex');
  sessions.set(sessionId, { profile, expiresAt: Date.now() + SESSION_TTL_MS });
  return { sessionId, maxAgeMs: SESSION_TTL_MS };
}

export function getMemberSession(sessionId: string | undefined): FacebookMemberProfile | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry.profile;
}

export function deleteMemberSession(sessionId: string | undefined): void {
  if (!sessionId) return;
  sessions.delete(sessionId);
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
  errorMessage?: string;
}): string {
  const targetOrigin = getAppOrigin() || '';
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
