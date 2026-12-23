import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  createImmutablePricingSnapshot,
  resolveWinningPriceRule,
  type PriceListRuleCandidate,
} from '../server/services/pricingV2';
import {
  computePricingFromCatalogRecords,
  type ServerCatalogProduct,
} from '../server/services/pricingService';
import {
  isApprovedPublicProductPrice,
  isPubliclyEligibleRecord,
  resolvePublicProductDisplayPrice,
  type ProductPricingApprovalInput,
} from '../src/services/publicSearchProjection';
import {
  buildNamespacedWebhookKey,
  computeWebhookSignature,
  verifyWebhookSignatureAndEnvelope,
} from '../server/lib/webhookSecurity';
import { classifyDbProbeError } from '../server/handlers/health';
import {
  aggregateCommercialRevenue,
  isCommercialRevenueEligible,
} from '../src/data/businessEngineV35';
import { CLIENT_ENV } from '../src/config/env';

function makeProduct(overrides: Partial<ProductPricingApprovalInput> = {}): ProductPricingApprovalInput {
  return {
    id: 'PRD-M15',
    code: 'M15-01',
    name: 'Cloud Server M15',
    nameEn: 'Cloud Server M15',
    slug: 'cloud-server-m15',
    categoryId: 'cat-cloud',
    subcategory: 'VPS',
    serviceType: 'CLOUD_SERVER',
    pricingModel: 'monthly',
    shortDescription: 'Cloud Server',
    description: 'Cloud Server',
    basePrice: 500_000,
    setupFee: 0,
    renewalPrice: 500_000,
    requiresQuote: false,
    isFeatured: false,
    isPublished: true,
    status: 'published',
    costPrice: 200_000,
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

describe('Mega 15 §03 — Canonical Pricing Rule Authorization & Validation', () => {
  const nowMs = Date.parse('2026-12-23T08:00:00Z');

  const mixedRules: PriceListRuleCandidate[] = [
    {
      id: 'R-CONTRACT',
      tier: 'contract',
      currency: 'VND',
      unitPrice: 100_000,
      approvalStatus: 'approved',
      customerId: 'cust-vip',
      organizationId: 'org-vip',
    },
    {
      id: 'R-PARTNER',
      tier: 'partner',
      currency: 'VND',
      unitPrice: 200_000,
      approvalStatus: 'approved',
    },
    {
      id: 'R-RESELLER',
      tier: 'reseller',
      currency: 'VND',
      unitPrice: 250_000,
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

  it('never leaks contract, partner, or reseller rules to anonymous callers', () => {
    const anon = resolveWinningPriceRule(mixedRules, { nowMs, publicDisplayOnly: true });
    expect(anon.rule?.id).toBe('R-RETAIL');

    const noRetail = resolveWinningPriceRule(mixedRules.slice(0, 3), { nowMs });
    expect(noRetail.rule).toBeNull();
  });

  it('grants partner price ONLY to authenticated active authorized partners and contract price ONLY to matching identity', () => {
    const partner = resolveWinningPriceRule(mixedRules, {
      nowMs,
      isAuthenticated: true,
      activeAuthorizedPartner: true,
    });
    expect(partner.rule?.id).toBe('R-PARTNER');

    const wrongCustomer = resolveWinningPriceRule(mixedRules, {
      nowMs,
      isAuthenticated: true,
      customerId: 'cust-other',
      organizationId: 'org-other',
    });
    expect(wrongCustomer.rule?.id).toBe('R-RETAIL');

    const matchingContract = resolveWinningPriceRule(mixedRules, {
      nowMs,
      isAuthenticated: true,
      customerId: 'cust-vip',
    });
    expect(matchingContract.rule?.id).toBe('R-CONTRACT');
  });

  it('rejects unknown tier, invalid currency, invalid dates, NaN, Infinity, negative prices, and conflicting rules', () => {
    const badRules: PriceListRuleCandidate[] = [
      { id: 'BAD-TIER', tier: 'secret_vip' as PriceListRuleCandidate['tier'], currency: 'VND', unitPrice: 100, approvalStatus: 'approved' },
      { id: 'BAD-CURR', tier: 'retail', currency: 'ZZZ', unitPrice: 100, approvalStatus: 'approved' },
      { id: 'BAD-DATE', tier: 'retail', currency: 'VND', unitPrice: 100, approvalStatus: 'approved', effectiveFrom: 'not-a-date' },
      { id: 'BAD-NAN', tier: 'retail', currency: 'VND', unitPrice: Number.NaN, approvalStatus: 'approved' },
      { id: 'BAD-INF', tier: 'retail', currency: 'VND', unitPrice: Number.POSITIVE_INFINITY, approvalStatus: 'approved' },
      { id: 'BAD-NEG', tier: 'retail', currency: 'VND', unitPrice: -500, approvalStatus: 'approved' },
    ];
    expect(resolveWinningPriceRule(badRules, { nowMs }).rule).toBeNull();

    const conflict = resolveWinningPriceRule(
      [
        { id: 'C1', tier: 'retail', currency: 'VND', unitPrice: 300_000, ruleVersion: 1, approvalStatus: 'approved' },
        { id: 'C2', tier: 'retail', currency: 'VND', unitPrice: 350_000, ruleVersion: 1, approvalStatus: 'approved' },
      ],
      { nowMs }
    );
    expect(conflict.rule).toBeNull();
    expect(conflict.conflictDetected).toBe(true);
  });

  it('breaks ties deterministically by higher ruleVersion and latest effectiveFrom, and freezes snapshots', () => {
    const res = resolveWinningPriceRule(
      [
        { id: 'R-V1', tier: 'retail', currency: 'VND', unitPrice: 500_000, ruleVersion: 1, effectiveFrom: '2026-01-01T00:00:00Z', approvalStatus: 'approved' },
        { id: 'R-V2-OLD', tier: 'retail', currency: 'VND', unitPrice: 480_000, ruleVersion: 2, effectiveFrom: '2026-06-01T00:00:00Z', approvalStatus: 'approved' },
        { id: 'R-V2-NEW', tier: 'retail', currency: 'VND', unitPrice: 450_000, ruleVersion: 2, effectiveFrom: '2026-10-01T00:00:00Z', approvalStatus: 'approved' },
      ],
      { nowMs }
    );
    expect(res.rule?.id).toBe('R-V2-NEW');

    const snap = createImmutablePricingSnapshot({
      ruleId: 'R-V2-NEW',
      ruleVersion: 2,
      tier: 'retail',
      productId: 'P1',
      planId: 'PL1',
      unitPrice: 450_000,
      setupFee: 0,
      currency: 'VND',
      billingCycle: 'monthly',
      quantity: 1,
      taxRate: 8,
      lineSubtotal: 450_000,
      resolvedAtMs: nowMs,
    });
    expect(Object.isFrozen(snap)).toBe(true);
  });

  it('does not multiply billing cycle twice when winning rule is already scoped to annually', () => {
    const productsById = new Map<string, ServerCatalogProduct>([
      [
        'P-ANNUAL',
        {
          id: 'P-ANNUAL',
          code: 'ANN-1',
          name: 'Domain Annual',
          status: 'published',
          priceApproved: true,
          unitPrice: 100_000,
          setupFee: 0,
          taxRate: 8,
          currency: 'VND',
          billingCycleMultipliers: { monthly: 1, annually: 12 },
          priceRules: [
            {
              id: 'R-ANNUAL',
              tier: 'retail',
              currency: 'VND',
              unitPrice: 1_000_000,
              billingCycle: 'annually',
              approvalStatus: 'approved',
            },
          ],
        },
      ],
    ]);

    const priced = computePricingFromCatalogRecords({
      items: [{ productId: 'P-ANNUAL', billingCycle: 'annually', quantity: 1 }],
      productsById,
      nowMs,
    });
    expect(priced.items[0].unitPrice).toBe(1_000_000);
    expect(priced.items[0].pricingSnapshot?.ruleId).toBe('R-ANNUAL');
  });
});

describe('Mega 15 §02 & §04 — Public Search Allowlist & Required Currency', () => {
  const nowMs = Date.parse('2026-12-23T08:00:00Z');

  it('uses explicit allowlist for visibility and status and rejects conflicting metadata', () => {
    expect(isPubliclyEligibleRecord({ status: 'published', visibility: 'custom_internal' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'published', visibility: 'unlisted' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'staging', isPublished: true })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'draft', isPublished: true })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'published', visibility: 'public' })).toBe(true);
  });

  it('rejects missing currency and non-public pricing tiers in public pricing projection', () => {
    expect(isApprovedPublicProductPrice(makeProduct({ currency: '' }), nowMs)).toBe(false);
    expect(isApprovedPublicProductPrice(makeProduct({ currency: undefined }), nowMs)).toBe(false);
    expect(isApprovedPublicProductPrice(makeProduct({ priceTier: 'partner' }), nowMs)).toBe(false);
    expect(isApprovedPublicProductPrice(makeProduct({ priceTier: 'contract' }), nowMs)).toBe(false);
    expect(isApprovedPublicProductPrice(makeProduct({ priceTier: 'reseller' }), nowMs)).toBe(false);

    const quoteFallback = resolvePublicProductDisplayPrice(
      makeProduct({ currency: '', approvedUnitPrice: null }),
      nowMs,
      { requireCanonicalRulePrice: true }
    );
    expect(quoteFallback.priceStatus).toBe('CONTACT_FOR_QUOTE');
    expect(quoteFallback.displayPrice).toBeNull();

    const canonical = resolvePublicProductDisplayPrice(
      makeProduct({ currency: 'VND', priceTier: 'retail', approvedUnitPrice: 450_000, priceRuleId: 'R-RET-1' }),
      nowMs,
      { requireCanonicalRulePrice: true }
    );
    expect(canonical.priceStatus).toBe('APPROVED_PRICE');
    expect(canonical.displayPrice).toBe(450_000);
    expect(canonical.priceRuleId).toBe('R-RET-1');
  });
});

describe('Mega 15 §05 — Signed Event ID Binding & Provider-Namespaced Replay Protection', () => {
  const secret = 'mega15-webhook-signing-secret-12345';
  const now = Date.parse('2026-12-23T08:00:00Z');
  const ts = '2026-12-23T07:59:30Z';
  const rawBody = JSON.stringify({ event: 'order.paid', id: 'evt_1' });

  it('rejects swapping X-Nexo-Idempotency-Key on a signed webhook body', () => {
    const sig = computeWebhookSignature(ts, rawBody, secret, 'evt-original-001');
    const swapped = verifyWebhookSignatureAndEnvelope({
      rawBody,
      signatureHeader: sig,
      timestampHeader: ts,
      idempotencyKey: 'evt-swapped-999',
      provider: 'vnpay',
      secret,
      nowMs: now,
    });
    expect(swapped.valid).toBe(false);
    expect(swapped.code).toBe('INVALID_SIGNATURE');
  });

  it('namespaces replay keys per provider', () => {
    const k1 = buildNamespacedWebhookKey('payos', 'evt-same-12345');
    const k2 = buildNamespacedWebhookKey('vnpay', 'evt-same-12345');
    expect(k1).not.toBe(k2);
  });
});

describe('Mega 15 §06 & §16 — Honest DB Probe Classification & Pilot Isolation', () => {
  it('never classifies DB probe errors as CONNECTED', () => {
    expect(classifyDbProbeError(new Error('7 PERMISSION_DENIED: missing perms'))).toBe('PERMISSION_DENIED');
    expect(classifyDbProbeError(new Error('TIMEOUT'))).toBe('TIMEOUT');
    expect(classifyDbProbeError(new Error('ECONNREFUSED 127.0.0.1:443'))).toBe('UNAVAILABLE');
    expect(classifyDbProbeError(new Error('Unknown socket reset'))).toBe('CONNECTION_FAILED');
  });

  it('excludes pilot, demo, test, and invalid records from commercial revenue aggregation', () => {
    expect(isCommercialRevenueEligible({ isPilot: true, amount: 1_000_000, currency: 'VND' })).toBe(false);
    expect(isCommercialRevenueEligible({ dataScope: 'pilot', amount: 1_000_000, currency: 'VND' })).toBe(false);
    expect(isCommercialRevenueEligible({ dataScope: 'demo', amount: 1_000_000, currency: 'VND' })).toBe(false);
    expect(isCommercialRevenueEligible({ amount: -10, currency: 'VND' })).toBe(false);

    const agg = aggregateCommercialRevenue([
      { dataScope: 'commercial', amount: 500_000, currency: 'VND' },
      { isPilot: true, amount: 999_999, currency: 'VND' },
      { dataScope: 'test', amount: 200_000, currency: 'VND' },
      { dataScope: 'commercial', amount: 100, currency: 'USD' },
    ]);
    expect(agg.total).toBe(500_000);
    expect(agg.includedCount).toBe(1);
    expect(agg.excludedPilotOrInvalidCount).toBe(3);
  });

  it('maintains V3.9.2 policy locks, noindex/nofollow, and Vercel /api/ <= 12', () => {
    expect(CLIENT_ENV.version).toBe('V3.9.2');
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');
    const apiDir = path.resolve(process.cwd(), 'api');
    const count = (dir: string): number =>
      fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, e) => {
        const full = path.join(dir, e.name);
        return acc + (e.isDirectory() ? count(full) : 1);
      }, 0);
    expect(count(apiDir)).toBeLessThanOrEqual(12);
  });
});
