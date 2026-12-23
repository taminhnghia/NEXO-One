import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  executePublicSearch,
  isApprovedPublicProductPrice,
  resolvePublicProductDisplayPrice,
  type ProductPricingApprovalInput,
} from '../src/services/publicSearchProjection';
import { rejectSpoofedRoleClaim } from '../server/lib/authorization';
import { resolveWinningPriceRule, type PriceListRuleCandidate } from '../server/services/pricingV2';
import {
  computeWebhookSignature,
  evaluateWebhookLeaseTransition,
  verifyWebhookSignatureAndEnvelope,
} from '../server/lib/webhookSecurity';
import { aggregateExecutiveKpis } from '../server/services/opsService';
import { healthHandler } from '../server/handlers/health';
import { CLIENT_ENV } from '../src/config/env';

function makeBaseProduct(overrides: Partial<ProductPricingApprovalInput> = {}): ProductPricingApprovalInput {
  return {
    id: 'PRD-M16',
    code: 'M16-01',
    name: 'NEXO Hosting M16',
    nameEn: 'NEXO Hosting M16',
    slug: 'nexo-hosting-m16',
    categoryId: 'cat-1',
    subcategory: 'Hosting',
    serviceType: 'HOSTING',
    pricingModel: 'monthly',
    shortDescription: 'Managed Hosting',
    description: 'Managed Hosting',
    basePrice: 350_000,
    setupFee: 0,
    renewalPrice: 350_000,
    requiresQuote: false,
    isFeatured: false,
    isPublished: true,
    status: 'published',
    costPrice: 120_000,
    currency: 'VND',
    priceApproved: true,
    priceRuleStatus: 'APPROVED',
    features: [],
    plans: [],
    addons: [],
    tags: [],
    updatedAt: '2026-12-23T00:00:00Z',
    ...overrides,
  } as ProductPricingApprovalInput;
}

describe('Mega 16 (V3.9.3) — T51 to T60 Behavioral Acceptance Suite', () => {
  const nowMs = Date.parse('2026-12-23T09:00:00Z');

  it('T51: never falls back to raw product.basePrice publicly', () => {
    const prod = makeBaseProduct({ basePrice: 350_000, approvedUnitPrice: undefined });
    expect(isApprovedPublicProductPrice(prod, nowMs)).toBe(false);
    const resolved = resolvePublicProductDisplayPrice(prod, nowMs);
    expect(resolved.priceStatus).toBe('CONTACT_FOR_QUOTE');
    expect(resolved.displayPrice).toBeNull();

    const approved = makeBaseProduct({
      basePrice: 999_999, // raw field must be ignored
      approvedUnitPrice: 299_000,
      priceRuleId: 'RULE-M16-PUB',
    });
    const ok = resolvePublicProductDisplayPrice(approved, nowMs);
    expect(ok.priceStatus).toBe('APPROVED_PRICE');
    expect(ok.displayPrice).toBe(299_000);
    expect(ok.priceRuleId).toBe('RULE-M16-PUB');
  });

  it('T52: returns empty packages and UNAVAILABLE status when persistent solutionPackages are absent', () => {
    const res = executePublicSearch({
      query: 'startup',
      products: [],
      categories: [],
      knowledgeArticles: [],
      blogPosts: [],
      nowMs,
    });
    expect(res.solutionPackagesStatus).toBe('UNAVAILABLE');
    expect(res.packages).toEqual([]);
  });

  it('T53: rejects forged client pricing actorContext and pilot overrides', () => {
    for (const key of [
      'actorContext',
      'isAuthenticated',
      'activeAuthorizedPartner',
      'contractIds',
      'publicDisplayOnly',
      'isPilot',
      'dataScope',
      'excludeFromCommercialRevenue',
      'pricingSnapshot',
    ]) {
      expect(() => rejectSpoofedRoleClaim({ [key]: true })).toThrow();
    }
  });

  it('T54: rejects unauthorized organization contract price', () => {
    const rules: PriceListRuleCandidate[] = [
      {
        id: 'R-ORG-A',
        tier: 'contract',
        currency: 'VND',
        unitPrice: 120_000,
        organizationId: 'org-a',
        approvalStatus: 'approved',
      },
      {
        id: 'R-RETAIL',
        tier: 'retail',
        currency: 'VND',
        unitPrice: 500_000,
        approvalStatus: 'approved',
        publicDisplayEligible: true,
      },
    ];
    const orgB = resolveWinningPriceRule(rules, {
      nowMs,
      isAuthenticated: true,
      customerId: 'user-b',
      organizationId: 'org-b',
    });
    expect(orgB.rule?.id).toBe('R-RETAIL');

    const orgA = resolveWinningPriceRule(rules, {
      nowMs,
      isAuthenticated: true,
      customerId: 'user-a',
      organizationId: 'org-a',
    });
    expect(orgA.rule?.id).toBe('R-ORG-A');
  });

  it('T55: enforces trusted route expectedProvider and rejects spoofed provider headers', () => {
    const secret = 'mega16-webhook-signing-secret-xyz987';
    const ts = '2026-12-23T08:59:30Z';
    const body = JSON.stringify({ event: 'payment.verified' });
    const idem = 'evt-m16-provider-001';
    const sig = computeWebhookSignature(ts, body, secret, idem);

    const spoofed = verifyWebhookSignatureAndEnvelope({
      rawBody: body,
      signatureHeader: sig,
      timestampHeader: ts,
      idempotencyKey: idem,
      expectedProvider: 'payos',
      provider: 'vnpay',
      secret,
      nowMs,
    });
    expect(spoofed.valid).toBe(false);
    expect(spoofed.code).toBe('INVALID_PROVIDER');

    const matched = verifyWebhookSignatureAndEnvelope({
      rawBody: body,
      signatureHeader: sig,
      timestampHeader: ts,
      idempotencyKey: idem,
      expectedProvider: 'payos',
      provider: 'payos',
      secret,
      nowMs,
    });
    expect(matched.valid).toBe(true);
    expect(matched.provider).toBe('payos');
  });

  it('T56: handles concurrent active lease rejection, expired lease recovery, and dead-lettering', () => {
    const active = evaluateWebhookLeaseTransition(
      { state: 'PROCESSING', attempts: 1, maxAttempts: 3, leaseExpiresAtMs: nowMs + 10_000 },
      nowMs
    );
    expect(active.canClaim).toBe(false);
    expect(active.code).toBe('LEASE_ACTIVE');

    const expiredRecoverable = evaluateWebhookLeaseTransition(
      { state: 'PROCESSING', attempts: 1, maxAttempts: 3, leaseExpiresAtMs: nowMs - 1_000 },
      nowMs
    );
    expect(expiredRecoverable.canClaim).toBe(true);
    expect(expiredRecoverable.isLeaseRecovery).toBe(true);
    expect(expiredRecoverable.nextAttempts).toBe(2);

    const exhausted = evaluateWebhookLeaseTransition(
      { state: 'PROCESSING', attempts: 3, maxAttempts: 3, leaseExpiresAtMs: nowMs - 1_000 },
      nowMs
    );
    expect(exhausted.canClaim).toBe(false);
    expect(exhausted.nextState).toBe('DEAD_LETTER');
    expect(exhausted.code).toBe('DEAD_LETTERED');
  });

  it('T57 & T58: excludes pilot orders from commercial KPI revenue and accounts legitimate negative refunds', () => {
    const summary = aggregateExecutiveKpis({
      orders: [
        { id: 'O-COM', orderStatus: 'confirmed', paymentStatus: 'paid', currency: 'VND', totalFirstPayment: 1_000_000, dataScope: 'commercial' },
        { id: 'O-PILOT', orderStatus: 'confirmed', paymentStatus: 'paid', currency: 'VND', totalFirstPayment: 5_000_000, isPilot: true, dataScope: 'pilot' },
        { id: 'O-REFUND', orderStatus: 'refunded', paymentStatus: 'refunded', currency: 'VND', totalFirstPayment: -200_000, dataScope: 'commercial' },
      ],
      leads: [],
      tickets: [],
      canViewGlobalTotal: true,
    });
    expect(summary.excludedPilotOrdersCount).toBe(1);
    expect(summary.pilotOrderValue).toBe(5_000_000);
    expect(summary.confirmedOrderValue).toBe(1_000_000);
    expect(summary.refundedAmount).toBe(200_000);
    expect(summary.collectedRevenue).toBe(800_000);
  });

  it('T59: confirms public/assets/aistudio temp directory is removed', () => {
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio'))).toBe(false);
  });

  it('reports honest CONFIGURED_NOT_VERIFIED / writeVerified: false and V3.9.5 on /api/health', async () => {
    let body: Record<string, unknown> = {};
    const req = { method: 'GET', query: {} } as Parameters<typeof healthHandler>[0];
    const res = {
      setHeader: () => res,
      status: () => res,
      json: (payload: Record<string, unknown>) => {
        body = payload;
        return res;
      },
    } as unknown as Parameters<typeof healthHandler>[1];
    await healthHandler(req, res);
    expect(body.version).toBe('V3.9.5');
    expect(CLIENT_ENV.version).toBe('V3.9.5');
    const meta = body.databaseMeta as Record<string, unknown>;
    expect(meta.writeVerified).toBe(false);
    expect(body.databaseState).not.toBe('CONNECTED');
  });
});
