import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import domainCheck from './api/domain-check.js';
import { healthHandler } from './server/handlers/health.js';
import { publicConfigHandler } from './server/handlers/publicConfig.js';
import {
  facebookCallbackHandler,
  facebookLogoutHandler,
  facebookStatusHandler,
  facebookUrlHandler,
} from './server/handlers/facebookAuth.js';
import {
  contactHandler,
  leadsHandler,
  ordersHandler,
  quotesHandler,
  ticketsHandler,
} from './server/handlers/businessApis.js';
import { aiRecommendHandler } from './server/handlers/aiRecommend.js';
import { opsHandler } from './server/handlers/opsApi.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cookieParser());
app.use(express.json({ limit: '64kb' }));

// Global safe response headers (omit X-Frame-Options for AI Studio iframe preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Shared serverless-compatible API routes
app.get('/api/health', healthHandler);
app.head('/api/health', healthHandler);
app.get('/api/config/public', publicConfigHandler);
app.get('/api/domain-check', domainCheck);

// Business & precommercial workflow endpoints
app.post('/api/contact', contactHandler);
app.all(['/api/leads', '/api/leads/:id'], leadsHandler);
app.all(['/api/quotes', '/api/quotes/:id'], quotesHandler);
app.all(['/api/orders', '/api/orders/:id'], ordersHandler);
app.all(['/api/tickets', '/api/tickets/:id'], ticketsHandler);

// Dual-mode AI advisor proxy (Gemini server-side or rule-based fallback)
app.post('/api/ai/recommend', aiRecommendHandler);

// Consolidated V2.5 ops router (KPI aggregation, referral verify, automation)
app.all('/api/ops', opsHandler);

// Facebook OAuth 2.0 routes (stateless HMAC-signed cookies)
app.get('/api/auth/facebook/status', facebookStatusHandler);
app.get('/api/auth/facebook/url', facebookUrlHandler);
app.post('/api/auth/facebook/logout', facebookLogoutHandler);
app.get(['/auth/callback', '/auth/callback/', '/api/auth/callback'], facebookCallbackHandler);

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
