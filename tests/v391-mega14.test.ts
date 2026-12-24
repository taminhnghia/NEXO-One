import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeWebhookSignature,
  verifyWebhookSignatureAndEnvelope,
} from '../server/lib/webhookSecurity';
import {
  computePricingFromCatalogRecords,
  type ServerCatalogProduct,
} from '../server/services/pricingService';
import { healthHandler } from '../server/handlers/health';
import { INTEGRATION_REGISTRY } from '../src/data/ecosystemV2';
import { CLIENT_ENV } from '../src/config/env';

describe('V3.9.1 Phase A04 — Real Server HMAC-SHA256 Webhook Verification', () => {
  const secret = 'test-webhook-signing-secret-v391-xyz';
  const now = Date.parse('2026-12-23T08:00:00.000Z');
  const ts = '2026-12-23T07:59:00.000Z';
  const rawBody = JSON.stringify({ event: 'order.confirmed', orderId: 'ORD-100' });

  it('accepts valid HMAC-SHA256 signature within replay window', () => {
    const idem = 'idem-v391-0001';
    const sig = computeWebhookSignature(ts, rawBody, secret, idem);
    const res = verifyWebhookSignatureAndEnvelope({
      rawBody,
      signatureHeader: sig,
      timestampHeader: ts,
      idempotencyKey: idem,
      expectedProvider: 'vnpay',
      secret,
      nowMs: now,
    });
    expect(res.valid).toBe(true);
    expect(res.code).toBe('OK');
  });

  it('rejects arbitrary sha256= values and modified request bodies', () => {
    const arbitrary = verifyWebhookSignatureAndEnvelope({
      rawBody,
      signatureHeader: `sha256=${'a'.repeat(64)}`,
      timestampHeader: ts,
      idempotencyKey: 'idem-v391-0002',
      expectedProvider: 'vnpay',
      secret,
      nowMs: now,
    });
    expect(arbitrary.valid).toBe(false);
    expect(arbitrary.code).toBe('INVALID_SIGNATURE');

    const idem = 'idem-v391-0003';
    const validSig = computeWebhookSignature(ts, rawBody, secret, idem);
    const tampered = verifyWebhookSignatureAndEnvelope({
      rawBody: rawBody.replace('ORD-100', 'ORD-999'),
      signatureHeader: validSig,
      timestampHeader: ts,
      idempotencyKey: idem,
      expectedProvider: 'vnpay',
      secret,
      nowMs: now,
    });
    expect(tampered.valid).toBe(false);
    expect(tampered.code).toBe('INVALID_SIGNATURE');
  });

  it('rejects missing secret and stale timestamp replay attempts', () => {
    const idem = 'idem-v391-0004';
    const sig = computeWebhookSignature(ts, rawBody, secret, idem);
    expect(
      verifyWebhookSignatureAndEnvelope({
        rawBody,
        signatureHeader: sig,
        timestampHeader: ts,
        idempotencyKey: idem,
        expectedProvider: 'vnpay',
        secret: '',
        nowMs: now,
      }).code
    ).toBe('SECRET_NOT_CONFIGURED');

    expect(
      verifyWebhookSignatureAndEnvelope({
        rawBody,
        signatureHeader: sig,
        timestampHeader: '2026-12-23T06:00:00.000Z',
        idempotencyKey: 'idem-v391-0005',
        expectedProvider: 'vnpay',
        secret,
        nowMs: now,
      }).code
    ).toBe('TIMESTAMP_OUT_OF_WINDOW');
  });
});

describe('V3.9.1 Phase A01 — Canonical Server Pricing Rules', () => {
  it('resolves winning approved priceRules and rejects missing currency or unapproved rules', () => {
    const productsById = new Map<string, ServerCatalogProduct>([
      [
        'P-APPROVED',
        {
          id: 'P-APPROVED',
          code: 'PRD-A',
          name: 'Hosting Approved',
          status: 'published',
          priceApproved: true,
          unitPrice: 999999, // overridden by winning approved rule
          setupFee: 0,
          taxRate: 8,
          currency: 'VND',
          priceRules: [
            {
              id: 'RULE-RETAIL',
              tier: 'retail',
              currency: 'VND',
              unitPrice: 200000,
              approvalStatus: 'approved',
            },
            {
              id: 'RULE-PROMO',
              tier: 'promotional',
              currency: 'VND',
              unitPrice: 150000,
              approvalStatus: 'approved',
            },
            {
              id: 'RULE-DRAFT',
              tier: 'contract',
              currency: 'VND',
              unitPrice: 50000,
              approvalStatus: 'draft',
            },
          ],
        },
      ],
      [
        'P-NO-CURR',
        {
          id: 'P-NO-CURR',
          code: 'PRD-B',
          name: 'Missing Currency',
          status: 'published',
          priceApproved: true,
          unitPrice: 100000,
          setupFee: 0,
          taxRate: 8,
          currency: '',
        },
      ],
    ]);

    const ok = computePricingFromCatalogRecords({
      items: [{ productId: 'P-APPROVED', billingCycle: 'monthly', quantity: 1 }],
      productsById,
    });
    expect(ok.items[0].unitPrice).toBe(150000);
    expect(ok.totalFirstPayment).toBe(162000);

    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'P-NO-CURR', billingCycle: 'monthly', quantity: 1 }],
        productsById,
      })
    ).toThrow();
  });
});

describe('V3.9.1 Phase B02 — Honest Health DB State & BIZBOX Registry Update', () => {
  it('returns truthful databaseState in /api/health without exposing secrets', async () => {
    let statusCode = 0;
    let body: Record<string, unknown> = {};
    const req = { method: 'GET', query: {} } as Parameters<typeof healthHandler>[0];
    const res = {
      setHeader: () => res,
      status: (code: number) => {
        statusCode = code;
        return res;
      },
      json: (payload: Record<string, unknown>) => {
        body = payload;
        return res;
      },
    } as unknown as Parameters<typeof healthHandler>[1];

    await healthHandler(req, res);
    expect(statusCode).toBe(200);
    expect(body.version).toBe('V3.9.7');
    expect([
      'NOT_CONFIGURED',
      'CONFIGURED_NOT_VERIFIED',
      'READ_VERIFIED',
      'WRITE_VERIFIED',
      'PERMISSION_DENIED',
      'CONNECTION_FAILED',
      'TIMEOUT',
      'UNAVAILABLE',
    ]).toContain(body.databaseState);
    expect(JSON.stringify(body)).not.toContain('private_key');
  });

  it('includes BIZBOX live URL https://bizbox-nine.vercel.app/ with zero fake API/SSO claims', () => {
    const bizbox = INTEGRATION_REGISTRY.find((e) => e.slug === 'bizbox');
    expect(bizbox).toBeDefined();
    expect(bizbox?.publicWebsiteUrl).toBe('https://bizbox-nine.vercel.app/');
    expect(bizbox?.status).toBe('External Link');
    expect(bizbox?.apiEndpointConfigured).toBe(false);
    expect(bizbox?.ssoConnected).toBe(false);
    expect(CLIENT_ENV.version).toBe('V3.9.7');
  });

  it('keeps Vercel Hobby /api/ file count <= 12', () => {
    const apiDir = path.resolve(process.cwd(), 'api');
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });
    expect(walk(apiDir).length).toBeLessThanOrEqual(12);
  });
});
