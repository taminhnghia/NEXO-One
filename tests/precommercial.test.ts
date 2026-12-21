import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getClientEnvConfig, isPlaceholderContactValue } from '../src/config/env';
import { FEATURE_FLAG_REGISTRY, getDefaultFeatureFlags } from '../src/config/featureFlags';
import { isVerifiedSuperAdminEmail } from '../src/contexts/AuthContext';
import {
  consumeOAuthState,
  createMemberSession,
  createOAuthState,
  getMemberSession,
} from '../server/oauthHelpers';
import { getPublicRuntimeConfig, getServerFeatureFlags } from '../server/envConfig';
import { checkRateLimit, sanitizeIdempotencyKey } from '../server/httpUtils';
import { formatCode } from '../server/lib/firestore';
import { hashPayload, makeIdempotencyDocId } from '../server/lib/idempotency';
import { computePricingFromCatalogRecords, type ServerCatalogProduct } from '../server/services/pricingService';
import { contactHandler, ordersHandler } from '../server/handlers/businessApis';
import { runRuleBasedRecommendations } from '../server/handlers/aiRecommend';

function createMockRes() {
  const headers: Record<string, string | string[]> = {};
  let statusCode = 200;
  let body: unknown = null;
  return {
    setHeader(k: string, v: string | string[]) {
      headers[k.toLowerCase()] = v;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      body = payload;
      return this;
    },
    send(payload: unknown) {
      body = payload;
      return this;
    },
    end() {
      return this;
    },
    getStatus: () => statusCode,
    getBody: () => body as Record<string, unknown>,
    getHeaders: () => headers,
  };
}

describe('NEXO ONE Pre-Commercial Production Suite (TEST 01–15)', () => {
  it('TEST 01: Central client env defaults to precommercial with noindex SEO policy', () => {
    const cfg = getClientEnvConfig();
    expect(['development', 'preview', 'production']).toContain(cfg.appEnv);
    expect(['demo', 'precommercial', 'commercial']).toContain(cfg.businessMode);
    if (cfg.businessMode !== 'commercial') {
      expect(cfg.allowSeoIndexing).toBe(false);
    }
  });

  it('TEST 02: Placeholder detector hides unconfigured public contacts', () => {
    expect(isPlaceholderContactValue('support@example.com')).toBe(true);
    expect(isPlaceholderContactValue('Chưa cấu hình (Demo)')).toBe(true);
    expect(isPlaceholderContactValue('Thông tin địa chỉ cấu hình tại Admin > System Settings')).toBe(true);
    expect(isPlaceholderContactValue('1900 1234')).toBe(false);
    expect(isPlaceholderContactValue('contact@nexo-one.vn')).toBe(false);
  });

  it('TEST 03: Feature Flag Registry exposes exactly 24 managed flags with honest defaults', () => {
    expect(FEATURE_FLAG_REGISTRY.length).toBe(24);
    const defaults = getDefaultFeatureFlags();
    expect(defaults.domain_lookup_live).toBe('enabled');
    expect(defaults.online_payment_vnpay).toBe('not_configured');
    expect(defaults.online_payment_payos).toBe('not_configured');
    expect(defaults.tax_invoice_einvoice).toBe('not_configured');
    expect(defaults.seo_public_indexing).toBe('disabled');
  });

  it('TEST 04: Public runtime config never leaks secret values', () => {
    const pub = getPublicRuntimeConfig();
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain('GEMINI_API_KEY');
    expect(serialized).not.toContain('FACEBOOK_CLIENT_SECRET');
    expect(serialized).not.toContain('FIREBASE_SERVICE_ACCOUNT');
    expect(pub.runtime).toBeDefined();
    expect(pub.featureFlags.domain_lookup_live).toBe('enabled');
  });

  it('TEST 05: Stateless HMAC OAuth state validates genuine token and rejects tampering', () => {
    const { state, nonceCookieValue } = createOAuthState();
    expect(consumeOAuthState(state, nonceCookieValue)).toBe(true);
    expect(consumeOAuthState('wrong-state', nonceCookieValue)).toBe(false);
    expect(consumeOAuthState(state, `${nonceCookieValue}tamper`)).toBe(false);
    expect(consumeOAuthState(state, undefined)).toBe(false);
  });

  it('TEST 06: Stateless HMAC session cookie round-trips profile and rejects tampering', () => {
    const { sessionToken } = createMemberSession({
      id: 'fb-123456',
      name: 'Nguyen Van A',
      email: 'member@nexo.test',
      photoURL: 'https://example.org/avatar.png',
    });
    const decoded = getMemberSession(sessionToken);
    expect(decoded?.id).toBe('fb-123456');
    expect(decoded?.name).toBe('Nguyen Van A');
    expect(getMemberSession(`${sessionToken}bad`)).toBeNull();
  });

  it('TEST 07: Super Admin email guard rejects unverified email spoofing', () => {
    expect(isVerifiedSuperAdminEmail('taminhnghia.com@gmail.com', true)).toBe(true);
    expect(isVerifiedSuperAdminEmail('taminhnghia.com@gmail.com', false)).toBe(false);
    expect(isVerifiedSuperAdminEmail('taminhnghia.com@gmail.com', undefined)).toBe(false);
    expect(isVerifiedSuperAdminEmail('attacker@gmail.com', true)).toBe(false);
  });

  it('TEST 08: Dynamic business code formatter builds ORD/QT/LEAD/TKT consistently', () => {
    const year = new Date().getUTCFullYear();
    expect(formatCode('ORD', year, 1)).toBe(`NEXO-ORD-${year}-000001`);
    expect(formatCode('QT', year, 42)).toBe(`NEXO-QT-${year}-000042`);
    expect(formatCode('LEAD', year, 7)).toBe(`NEXO-LEAD-${year}-000007`);
    expect(formatCode('TKT', year, 99)).toBe(`NEXO-TKT-${year}-000099`);
  });

  it('TEST 09: Authoritative pricing engine calculates from approved catalog records', () => {
    const catalog = new Map<string, ServerCatalogProduct>([
      [
        'PRD-HOST-1',
        {
          id: 'PRD-HOST-1',
          code: 'HOST-01',
          name: 'Hosting Basic',
          status: 'active',
          priceApproved: true,
          unitPrice: 1_000_000,
          setupFee: 200_000,
          taxRate: 8,
          currency: 'VND',
        },
      ],
      [
        'PRD-SSL-1',
        {
          id: 'PRD-SSL-1',
          code: 'SSL-01',
          name: 'SSL Standard',
          status: 'published',
          priceApproved: true,
          unitPrice: 500_000,
          setupFee: 0,
          taxRate: 8,
          currency: 'VND',
        },
      ],
    ]);

    const pricing = computePricingFromCatalogRecords({
      items: [
        { productId: 'PRD-HOST-1', quantity: 2 },
        { productId: 'PRD-SSL-1', quantity: 1 },
      ],
      productsById: catalog,
      taxEnabled: true,
    });
    expect(pricing.subtotalFirstPayment).toBe(2_500_000);
    expect(pricing.setupFeesTotal).toBe(400_000);
    expect(pricing.taxAmount).toBe(232_000);
    expect(pricing.totalFirstPayment).toBe(3_132_000);
  });

  it('TEST 10: Idempotency key sanitization and canonical payload hashing are deterministic', () => {
    expect(sanitizeIdempotencyKey('bad key with spaces')).toBeUndefined();
    const key = sanitizeIdempotencyKey('order-key-001');
    expect(key).toBe('order-key-001');
    const docIdA = makeIdempotencyDocId('orders', key!);
    const docIdB = makeIdempotencyDocId('orders', key!);
    expect(docIdA).toBe(docIdB);
    expect(hashPayload({ b: 2, a: { y: 1, x: 2 } })).toBe(hashPayload({ a: { x: 2, y: 1 }, b: 2 }));
    expect(hashPayload({ items: [{ qty: 1 }] })).not.toBe(hashPayload({ items: [{ qty: 2 }] }));
  });

  it('TEST 11: Rate limiter enforces max requests per window', () => {
    const scope = `test-rl-${Date.now()}`;
    expect(checkRateLimit(scope, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(scope, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(scope, 2, 60_000).allowed).toBe(false);
  });

  it('TEST 12: /api/orders blocks fake demo_sim payment in precommercial mode', async () => {
    const prevMode = process.env.BUSINESS_MODE;
    process.env.BUSINESS_MODE = 'precommercial';
    try {
      const res = createMockRes();
      await ordersHandler(
        {
          method: 'POST',
          headers: {},
          socket: { remoteAddress: '127.0.0.10' },
          body: {
            customerType: 'business',
            fullName: 'Test Buyer',
            email: 'buyer@nexo-test.vn',
            phone: '0901234567',
            paymentMethod: 'demo_sim',
            items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'annually' }],
          },
        } as never,
        res as never
      );
      expect(res.getStatus()).toBe(409);
      expect(res.getBody().code).toBe('PAYMENT_GATEWAY_NOT_CONFIGURED');
    } finally {
      process.env.BUSINESS_MODE = prevMode;
    }
  });

  it('TEST 13: /api/contact drops honeypot bots and NEVER fakes 201 when server DB is unconfigured', async () => {
    const botRes = createMockRes();
    await contactHandler(
      {
        method: 'POST',
        headers: {},
        socket: { remoteAddress: '127.0.0.20' },
        body: { website: 'https://spam.example' },
      } as never,
      botRes as never
    );
    expect(botRes.getStatus()).toBe(200);
    expect(botRes.getBody().leadCode).toBeUndefined();

    const dbRes = createMockRes();
    await contactHandler(
      {
        method: 'POST',
        headers: {},
        socket: { remoteAddress: '127.0.0.21' },
        body: {
          fullName: 'Nguyen Van B',
          email: 'b@nexo-test.vn',
          phone: '0909888777',
          subject: 'Tư vấn NEXO ERP',
          message: 'Cần tư vấn triển khai cho 30 nhân sự.',
        },
      } as never,
      dbRes as never
    );
    // Without Firebase Admin service account credentials, must honestly return 503 — never fake 201!
    expect(dbRes.getStatus()).toBe(503);
    expect(dbRes.getBody().ok).toBe(false);
    expect(dbRes.getBody().code).toBe('SERVER_DB_NOT_CONFIGURED');
  });

  it('TEST 14: Rule-based AI advisor fallback works without GEMINI_API_KEY', () => {
    const res = runRuleBasedRecommendations({
      industry: 'Coffee & Beverage',
      scale: 'sme',
      employees: 30,
      budget: 'medium',
      goals: ['website', 'erp', 'ai'],
      freeText: 'Cần chatbot bán hàng',
    });
    expect(res.recommendedIds).toContain('PRD-005');
    expect(res.recommendedIds).toContain('PRD-031');
    expect(res.recommendedIds).toContain('PRD-051');
    expect(res.recommendedIds).toContain('PRD-061');
    expect(res.summary.length).toBeGreaterThan(20);
  });

  it('TEST 15: Vercel routing sends /auth/callback to serverless function before SPA catch-all', () => {
    const vercelJsonPath = path.resolve(process.cwd(), 'vercel.json');
    const cfg = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf8')) as {
      rewrites: Array<{ source: string; destination: string }>;
    };
    const cbIdx = cfg.rewrites.findIndex((r) => r.source === '/auth/callback');
    const spaIdx = cfg.rewrites.findIndex((r) => r.destination === '/index.html');
    expect(cbIdx).toBeGreaterThanOrEqual(0);
    expect(cbIdx).toBeLessThan(spaIdx);
    expect(cfg.rewrites[cbIdx].destination).toBe('/api/auth/callback');
    expect(getServerFeatureFlags().demo_role_switcher).toBe('disabled');
  });
});
