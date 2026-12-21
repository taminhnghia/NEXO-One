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
import {
  checkRateLimit,
  generateBusinessCode,
  getCachedIdempotency,
  sanitizeIdempotencyKey,
  saveIdempotency,
} from '../server/httpUtils';
import { contactHandler, ordersHandler, recalculateServerPricing } from '../server/handlers/businessApis';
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

describe('NEXO ONE V1.0 Pre-Commercial Production Suite (TEST 01–15)', () => {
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

  it('TEST 08: Dynamic business code generator formats ORD/QT/LEAD/TKT consistently', () => {
    const year = new Date().getUTCFullYear();
    expect(generateBusinessCode('ORD', 1)).toBe(`NEXO-ORD-${year}-000001`);
    expect(generateBusinessCode('QT', 42)).toBe(`NEXO-QT-${year}-000042`);
    expect(generateBusinessCode('LEAD', 7)).toBe(`NEXO-LEAD-${year}-000007`);
    expect(generateBusinessCode('TKT', 99)).toBe(`NEXO-TKT-${year}-000099`);
  });

  it('TEST 09: Server-side pricing recalculates totals and enforces tax boundaries', () => {
    const pricing = recalculateServerPricing(
      [
        { quantity: 2, unitPrice: 1_000_000, setupFee: 200_000 },
        { quantity: 1, unitPrice: 500_000, setupFee: 0 },
      ],
      true,
      8
    );
    expect(pricing.subtotalFirstPayment).toBe(2_500_000);
    expect(pricing.setupFeesTotal).toBe(400_000);
    expect(pricing.taxAmount).toBe(232_000);
    expect(pricing.totalFirstPayment).toBe(3_132_000);
  });

  it('TEST 10: Idempotency helper stores/replays valid keys and rejects invalid chars', () => {
    expect(sanitizeIdempotencyKey('bad key with spaces')).toBeUndefined();
    const key = sanitizeIdempotencyKey('order-key-001');
    expect(key).toBe('order-key-001');
    saveIdempotency('orders', key, { ok: true, orderCode: 'NEXO-ORD-2026-000100' });
    const hit = getCachedIdempotency<{ ok: boolean; orderCode: string }>('orders', key);
    expect(hit?.orderCode).toBe('NEXO-ORD-2026-000100');
  });

  it('TEST 11: Rate limiter enforces max requests per window', () => {
    const scope = `test-rl-${Date.now()}`;
    expect(checkRateLimit(scope, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(scope, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(scope, 2, 60_000).allowed).toBe(false);
  });

  it('TEST 12: /api/orders blocks fake demo_sim payment in precommercial mode', () => {
    const prevMode = process.env.BUSINESS_MODE;
    process.env.BUSINESS_MODE = 'precommercial';
    try {
      const res = createMockRes();
      ordersHandler(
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
            items: [{ name: 'Hosting Basic', quantity: 1, unitPrice: 500000, billingCycle: 'annually' }],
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

  it('TEST 13: /api/contact validates inputs and silently drops honeypot bots', () => {
    const botRes = createMockRes();
    contactHandler(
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

    const okRes = createMockRes();
    contactHandler(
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
      okRes as never
    );
    expect(okRes.getStatus()).toBe(201);
    expect(String(okRes.getBody().leadCode)).toMatch(/^NEXO-LEAD-\d{4}-\d{6}$/);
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
