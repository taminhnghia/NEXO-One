import express from 'express';
import cookieParser from 'cookie-parser';
import domainCheck from './api/domain-check.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OAUTH_NONCE_COOKIE,
  OAUTH_SESSION_COOKIE,
  consumeOAuthState,
  createMemberSession,
  createOAuthState,
  deleteMemberSession,
  getCookieOptions,
  getMemberSession,
  getOAuthRedirectUri,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
} from './server/oauthHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cookieParser());
app.use(express.json({ limit: '64kb' }));

app.get('/api/domain-check', domainCheck);

const FB_GRAPH_VERSION = 'v21.0';

function getFacebookConfig() {
  const clientId = process.env.FACEBOOK_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.FACEBOOK_CLIENT_SECRET?.trim() || '';
  const redirectUri = getOAuthRedirectUri();
  return { clientId, clientSecret, redirectUri };
}

app.get('/api/auth/facebook/status', (req, res) => {
  const { clientId, clientSecret, redirectUri } = getFacebookConfig();
  const configured = Boolean(clientId && clientSecret && redirectUri);
  const sessionId = req.cookies?.[OAUTH_SESSION_COOKIE] as string | undefined;
  const profile = getMemberSession(sessionId);
  res.json({
    configured,
    connected: Boolean(profile),
    profile: profile || undefined,
  });
});

app.get('/api/auth/facebook/url', (_req, res) => {
  const { clientId, clientSecret, redirectUri } = getFacebookConfig();
  if (!clientId || !clientSecret) {
    res.status(503).json({
      error: 'Chưa cấu hình FACEBOOK_CLIENT_ID hoặc FACEBOOK_CLIENT_SECRET trong Settings > Secrets.',
    });
    return;
  }
  if (!redirectUri) {
    res.status(500).json({
      error: 'APP_URL chưa được cấu hình hợp lệ trên máy chủ.',
    });
    return;
  }

  const { state, nonce, maxAgeMs } = createOAuthState();
  res.cookie(OAUTH_NONCE_COOKIE, nonce, getCookieOptions(maxAgeMs));

  const authUrl = new URL(`https://www.facebook.com/${FB_GRAPH_VERSION}/dialog/oauth`);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'public_profile,email');

  res.json({ url: authUrl.toString() });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const clearNonceOpts = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    path: '/',
  };
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
  const cookieNonce = req.cookies?.[OAUTH_NONCE_COOKIE] as string | undefined;

  res.clearCookie(OAUTH_NONCE_COOKIE, clearNonceOpts);

  if (oauthError) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml({ ok: false, provider: 'facebook', errorMessage: 'Người dùng đã hủy hoặc Facebook từ chối xác thực.' }));
    return;
  }

  if (!code || !consumeOAuthState(state, cookieNonce)) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml({ ok: false, provider: 'facebook', errorMessage: 'Phiên xác thực không hợp lệ hoặc đã hết hạn (CSRF check).' }));
    return;
  }

  const { clientId, clientSecret, redirectUri } = getFacebookConfig();
  if (!clientId || !clientSecret || !redirectUri) {
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml({ ok: false, provider: 'facebook', errorMessage: 'Máy chủ chưa cấu hình đầy đủ Facebook OAuth.' }));
    return;
  }

  try {
    const tokenUrl = new URL(`https://graph.facebook.com/${FB_GRAPH_VERSION}/oauth/access_token`);
    tokenUrl.searchParams.set('client_id', clientId);
    tokenUrl.searchParams.set('client_secret', clientSecret);
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('code', code);

    const tokenResp = await fetch(tokenUrl.toString(), { method: 'GET' });
    const tokenJson = (await tokenResp.json()) as { access_token?: string; error?: { message?: string } };
    if (!tokenResp.ok || !tokenJson.access_token) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml({ ok: false, provider: 'facebook', errorMessage: 'Không thể đổi mã xác thực từ Facebook.' }));
      return;
    }

    const meUrl = new URL(`https://graph.facebook.com/${FB_GRAPH_VERSION}/me`);
    meUrl.searchParams.set('fields', 'id,name,email,picture.type(large)');
    meUrl.searchParams.set('access_token', tokenJson.access_token);

    const meResp = await fetch(meUrl.toString(), { method: 'GET' });
    const meJson = (await meResp.json()) as {
      id?: string;
      name?: string;
      email?: string;
      picture?: { data?: { url?: string } };
    };

    if (!meResp.ok || !meJson.id) {
      res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml({ ok: false, provider: 'facebook', errorMessage: 'Không thể tải thông tin tài khoản Facebook.' }));
      return;
    }

    const photoRaw = meJson.picture?.data?.url || '';
    const photoURL = photoRaw.startsWith('https://') ? photoRaw : '';

    const { sessionId, maxAgeMs } = createMemberSession({
      id: String(meJson.id),
      name: String(meJson.name || 'Thành viên Facebook').slice(0, 120),
      email: String(meJson.email || ''),
      photoURL,
    });

    res.cookie(OAUTH_SESSION_COOKIE, sessionId, getCookieOptions(maxAgeMs));
    res.status(200).type('html').send(renderOAuthCallbackHtml({ ok: true, provider: 'facebook' }));
  } catch {
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml({ ok: false, provider: 'facebook', errorMessage: 'Lỗi kết nối đến Facebook. Vui lòng thử lại.' }));
  }
});

app.post('/api/auth/facebook/logout', (req, res) => {
  if (!isAllowedRequestOrigin(req)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  const sessionId = req.cookies?.[OAUTH_SESSION_COOKIE] as string | undefined;
  deleteMemberSession(sessionId);
  res.clearCookie(OAUTH_SESSION_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
  });
  res.json({ ok: true });
});


const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXO ONE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
