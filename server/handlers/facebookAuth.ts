import type { Request, Response } from 'express';
import {
  OAUTH_NONCE_COOKIE,
  OAUTH_SESSION_COOKIE,
  consumeOAuthState,
  createMemberSession,
  createOAuthState,
  getAppOrigin,
  getMemberSession,
  getOAuthRedirectUri,
  isAllowedRequestOrigin,
  parseCookieHeader,
  renderOAuthCallbackHtml,
  serializeCookie,
} from '../oauthHelpers.js';
import { applyApiSecurityHeaders } from '../httpUtils.js';

const FB_GRAPH_VERSION = 'v21.0';

function getFacebookConfig(req: Request) {
  const clientId = process.env.FACEBOOK_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.FACEBOOK_CLIENT_SECRET?.trim() || '';
  const redirectUri = getOAuthRedirectUri(req);
  return { clientId, clientSecret, redirectUri };
}

export function facebookStatusHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const { clientId, clientSecret, redirectUri } = getFacebookConfig(req);
  const configured = Boolean(clientId && clientSecret && redirectUri);
  const sessionToken = parseCookieHeader(req, OAUTH_SESSION_COOKIE);
  const profile = getMemberSession(sessionToken);
  res.status(200).json({
    configured,
    connected: Boolean(profile),
    profile: profile || undefined,
    status: configured ? (profile ? 'connected' : 'ready') : 'not_configured',
  });
}

export function facebookUrlHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const { clientId, clientSecret, redirectUri } = getFacebookConfig(req);
  if (!clientId || !clientSecret) {
    res.status(503).json({
      code: 'NOT_CONFIGURED',
      error: 'Facebook OAuth chưa được cấu hình (thiếu FACEBOOK_CLIENT_ID hoặc FACEBOOK_CLIENT_SECRET trên server).',
    });
    return;
  }
  if (!redirectUri) {
    res.status(500).json({
      code: 'APP_URL_MISSING',
      error: 'APP_URL chưa được cấu hình hợp lệ trên máy chủ.',
    });
    return;
  }

  const { state, nonceCookieValue, maxAgeMs } = createOAuthState();
  res.setHeader(
    'Set-Cookie',
    serializeCookie(OAUTH_NONCE_COOKIE, nonceCookieValue, { maxAgeMs })
  );

  const authUrl = new URL(`https://www.facebook.com/${FB_GRAPH_VERSION}/dialog/oauth`);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'public_profile,email');

  res.status(200).json({ url: authUrl.toString() });
}

export async function facebookCallbackHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  if (req.method !== 'GET') {
    res.status(405).end();
    return;
  }

  const targetOrigin = getAppOrigin(req) || '';
  const clearNonceCookie = serializeCookie(OAUTH_NONCE_COOKIE, '', { maxAgeMs: 0, clear: true });
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
  const cookieValue = parseCookieHeader(req, OAUTH_NONCE_COOKIE);

  res.setHeader('Set-Cookie', clearNonceCookie);

  if (oauthError) {
    res
      .status(400)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: 'facebook',
          targetOrigin,
          errorMessage: 'Người dùng đã hủy hoặc Facebook từ chối xác thực.',
        })
      );
    return;
  }

  if (!code || !consumeOAuthState(state, cookieValue)) {
    res
      .status(400)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: 'facebook',
          targetOrigin,
          errorMessage: 'Phiên xác thực không hợp lệ hoặc đã hết hạn (CSRF check).',
        })
      );
    return;
  }

  const { clientId, clientSecret, redirectUri } = getFacebookConfig(req);
  if (!clientId || !clientSecret || !redirectUri) {
    res
      .status(503)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: 'facebook',
          targetOrigin,
          errorMessage: 'Máy chủ chưa cấu hình đầy đủ Facebook OAuth.',
        })
      );
    return;
  }

  try {
    const tokenUrl = new URL(`https://graph.facebook.com/${FB_GRAPH_VERSION}/oauth/access_token`);
    tokenUrl.searchParams.set('client_id', clientId);
    tokenUrl.searchParams.set('client_secret', clientSecret);
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('code', code);

    const tokenResp = await fetch(tokenUrl.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
    });
    const tokenJson = (await tokenResp.json()) as { access_token?: string };
    if (!tokenResp.ok || !tokenJson.access_token) {
      res
        .status(400)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(
          renderOAuthCallbackHtml({
            ok: false,
            provider: 'facebook',
            targetOrigin,
            errorMessage: 'Không thể đổi mã xác thực từ Facebook.',
          })
        );
      return;
    }

    const meUrl = new URL(`https://graph.facebook.com/${FB_GRAPH_VERSION}/me`);
    meUrl.searchParams.set('fields', 'id,name,email,picture.type(large)');
    meUrl.searchParams.set('access_token', tokenJson.access_token);

    const meResp = await fetch(meUrl.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
    });
    const meJson = (await meResp.json()) as {
      id?: string;
      name?: string;
      email?: string;
      picture?: { data?: { url?: string } };
    };

    if (!meResp.ok || !meJson.id) {
      res
        .status(500)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(
          renderOAuthCallbackHtml({
            ok: false,
            provider: 'facebook',
            targetOrigin,
            errorMessage: 'Không thể tải thông tin tài khoản Facebook.',
          })
        );
      return;
    }

    const photoRaw = meJson.picture?.data?.url || '';
    const photoURL = photoRaw.startsWith('https://') ? photoRaw : '';

    const { sessionToken, maxAgeMs } = createMemberSession({
      id: String(meJson.id),
      name: String(meJson.name || 'Thành viên Facebook').slice(0, 120),
      email: String(meJson.email || ''),
      photoURL,
    });

    const sessionCookie = serializeCookie(OAUTH_SESSION_COOKIE, sessionToken, { maxAgeMs });
    res.setHeader('Set-Cookie', [clearNonceCookie, sessionCookie]);
    res
      .status(200)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(renderOAuthCallbackHtml({ ok: true, provider: 'facebook', targetOrigin }));
  } catch {
    res
      .status(500)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        renderOAuthCallbackHtml({
          ok: false,
          provider: 'facebook',
          targetOrigin,
          errorMessage: 'Lỗi kết nối đến Facebook. Vui lòng thử lại.',
        })
      );
  }
}

export function facebookLogoutHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!isAllowedRequestOrigin(req)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  res.setHeader(
    'Set-Cookie',
    serializeCookie(OAUTH_SESSION_COOKIE, '', { maxAgeMs: 0, clear: true })
  );
  res.status(200).json({ ok: true });
}
