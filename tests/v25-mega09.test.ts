import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  computePricingFromCatalogRecords,
  type ServerCatalogProduct,
} from '../server/services/pricingService.js';
import {
  AUTOMATION_WORKFLOW_TEMPLATES_20,
  aggregateExecutiveKpis,
  evaluateAutomationExecution,
  verifyReferralAttribution,
  type KpiOrderFixture,
} from '../server/services/opsService.js';
import { createOrderRecord } from '../server/services/businessService.js';
import { hasPermission } from '../server/lib/permissions.js';
import {
  calculateTransparentLeadScore,
  recommendCrossSellProducts,
  runCatalogDataQualityScan,
} from '../src/services/v25Operations.js';
import { sanitizeReferralCode } from '../src/pages/public/ReferralRedirectPage.js';
import type { Product } from '../src/types/index.js';

const ROOT = process.cwd();

function makeValidProduct(overrides: Partial<ServerCatalogProduct> = {}): ServerCatalogProduct {
  return {
    id: 'PRD-HOST-1',
    code: 'HOST-PRO',
    name: 'Cloud Hosting Pro',
    status: 'active',
    requiresQuote: false,
    priceApproved: true,
    effectiveFrom: '2025-01-01T00:00:00.000Z',
    expiresAt: '2030-01-01T00:00:00.000Z',
    unitPrice: 1_000_000,
    renewalPrice: 1_000_000,
    setupFee: 200_000,
    taxRate: 8,
    currency: 'VND',
    addons: [{ id: 'ADD-SSL', name: 'Wildcard SSL', price: 300_000, status: 'active' }],
    ...overrides,
  };
}

describe('V2.5 P0 Behavioral Tests — Pricing Engine Edge Cases', () => {
  it('accepts approved VND catalog product with valid add-on', () => {
    const map = new Map([['PRD-HOST-1', makeValidProduct()]]);
    const res = computePricingFromCatalogRecords({
      items: [{ productId: 'PRD-HOST-1', quantity: 2, billingCycle: 'one_time', addonIds: ['ADD-SSL'] }],
      productsById: map,
    });
    expect(res.currency).toBe('VND');
    expect(res.subtotalFirstPayment).toBe(2_600_000);
    expect(res.setupFeesTotal).toBe(400_000);
    expect(res.totalFirstPayment).toBeGreaterThan(3_000_000);
  });

  it('rejects priceApproved=false', () => {
    const map = new Map([['PRD-HOST-1', makeValidProduct({ priceApproved: false })]]);
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'one_time' }],
        productsById: map,
      })
    ).toThrow(/PRICE_NOT_APPROVED|phê duyệt/i);
  });

  it('rejects missing priceApproved field', () => {
    const prod = makeValidProduct();
    delete (prod as { priceApproved?: boolean }).priceApproved;
    const map = new Map([['PRD-HOST-1', prod]]);
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'one_time' }],
        productsById: map,
      })
    ).toThrow(/phê duyệt|PRICE_NOT_APPROVED/i);
  });

  it('rejects expired price rule', () => {
    const map = new Map([['PRD-HOST-1', makeValidProduct({ expiresAt: '2020-01-01T00:00:00.000Z' })]]);
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'one_time' }],
        productsById: map,
      })
    ).toThrow(/hết hiệu lực/i);
  });

  it('rejects future effectiveFrom price rule', () => {
    const map = new Map([['PRD-HOST-1', makeValidProduct({ effectiveFrom: '2099-01-01T00:00:00.000Z' })]]);
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'one_time' }],
        productsById: map,
      })
    ).toThrow(/chưa đến ngày hiệu lực/i);
  });

  it('rejects non-VND currency', () => {
    const map = new Map([['PRD-HOST-1', makeValidProduct({ currency: 'USD' })]]);
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'one_time' }],
        productsById: map,
      })
    ).toThrow(/tiền tệ|USD/i);
  });

  it('rejects invalid add-on id', () => {
    const map = new Map([['PRD-HOST-1', makeValidProduct()]]);
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'one_time', addonIds: ['FAKE-ADDON'] }],
        productsById: map,
      })
    ).toThrow(/Tiện ích mở rộng|không hợp lệ/i);
  });

  it('rejects invalid quantity (<=0)', () => {
    const map = new Map([['PRD-HOST-1', makeValidProduct()]]);
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-HOST-1', quantity: 0, billingCycle: 'one_time' }],
        productsById: map,
      })
    ).toThrow(/số lượng/i);
  });
});

describe('V2.5 P0 Behavioral Tests — Server KPI Aggregation (>100 records)', () => {
  const buildOrders = (count: number, org = 'ORG-A'): KpiOrderFixture[] =>
    Array.from({ length: count }, (_, idx) => ({
      id: `ORD-${idx + 1}`,
      organizationId: idx % 5 === 0 ? 'ORG-B' : org,
      orderStatus: idx % 10 === 0 ? 'cancelled' : 'confirmed',
      paymentStatus: idx % 2 === 0 ? 'paid' : 'unpaid',
      totalFirstPayment: 1_000_000,
    }));

  it.each([0, 1, 99, 100, 101, 1000])('accurately aggregates %i orders separating globalTotal from pageCount=100', (n) => {
    const orders = buildOrders(n);
    const res = aggregateExecutiveKpis({
      orders,
      leads: Array.from({ length: n }, (_, i) => ({ id: `L-${i}`, organizationId: 'ORG-A' })),
      tickets: Array.from({ length: Math.min(n, 5) }, (_, i) => ({
        id: `T-${i}`,
        organizationId: 'ORG-A',
        status: 'open',
      })),
      subscriptions: [{ id: 'SUB-1', organizationId: 'ORG-A', status: 'active', monthlyRecurringAmount: 500_000 }],
      commissions: [{ id: 'C-1', organizationId: 'ORG-A', status: 'approved', amount: 150_000 }],
      pageLimit: 100,
    });
    expect(res.globalTotalOrders).toBe(n);
    expect(res.pageCount).toBe(Math.min(n, 100));
    if (n > 100) {
      expect(res.globalTotalOrders).toBeGreaterThan(res.pageCount);
    }
    expect(res.mrrExclSetup).toBe(500_000);
    expect(res.collectedRevenue).toBeLessThanOrEqual(res.confirmedOrderValue + 1_000_000 * n);
  });

  it('isolates organization scope and excludes cancelled orders from confirmedOrderValue', () => {
    const orders: KpiOrderFixture[] = [
      { id: 'O1', organizationId: 'ORG-A', orderStatus: 'confirmed', paymentStatus: 'paid', totalFirstPayment: 2_000_000 },
      { id: 'O2', organizationId: 'ORG-A', orderStatus: 'cancelled', paymentStatus: 'unpaid', totalFirstPayment: 9_000_000 },
      { id: 'O3', organizationId: 'ORG-A', orderStatus: 'confirmed', paymentStatus: 'unpaid', totalFirstPayment: 3_000_000 },
      { id: 'O4', organizationId: 'ORG-B', orderStatus: 'confirmed', paymentStatus: 'paid', totalFirstPayment: 7_000_000 },
    ];
    const orgA = aggregateExecutiveKpis({ orders, leads: [], tickets: [], organizationId: 'ORG-A' });
    expect(orgA.filteredTotalOrders).toBe(3);
    expect(orgA.globalTotalOrders).toBeNull(); // V3.0 security fix: never leak global total to org scope
    expect(orgA.confirmedOrderValue).toBe(5_000_000);
    expect(orgA.collectedRevenue).toBe(2_000_000);
    expect(orgA.outstandingReceivables).toBe(3_000_000);

    const globalAdminOrgA = aggregateExecutiveKpis({
      orders,
      leads: [],
      tickets: [],
      organizationId: 'ORG-A',
      canViewGlobalTotal: true,
    });
    expect(globalAdminOrgA.globalTotalOrders).toBe(4);
  });
});

describe('V2.5 P0 Behavioral Tests — Guest Receipt Signing Guard', () => {
  const prevSession = process.env.SESSION_SECRET;
  const prevOauth = process.env.OAUTH_SESSION_SECRET;

  afterEach(() => {
    if (prevSession === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = prevSession;
    if (prevOauth === undefined) delete process.env.OAUTH_SESSION_SECRET;
    else process.env.OAUTH_SESSION_SECRET = prevOauth;
  });

  it('blocks guest checkout BEFORE DB transaction when SESSION_SECRET is absent', async () => {
    delete process.env.SESSION_SECRET;
    delete process.env.OAUTH_SESSION_SECRET;

    await expect(
      createOrderRecord({
        actor: {
          uid: '',
          email: '',
          displayName: 'Guest Test',
          role: 'guest',
          isAuthenticated: false,
          emailVerified: false,
          isSuperAdmin: false,
          organizationId: null,
        },
        input: {
          customerType: 'personal',
          fullName: 'Guest Test',
          email: 'guest@example.com',
          phone: '0901234567',
          paymentMethod: 'bank_transfer',
          items: [{ productId: 'PRD-HOST-1', quantity: 1, billingCycle: 'one_time' }],
          expectedTotalFirstPayment: 1_000_000,
        },
      })
    ).rejects.toMatchObject({ status: 503, code: 'RECEIPT_SIGNING_NOT_CONFIGURED' });
  });
});

describe('V2.5 Behavioral Tests — Automation Engine (WF001-WF020)', () => {
  it('defines all 20 unique workflow templates WF001–WF020', () => {
    expect(AUTOMATION_WORKFLOW_TEMPLATES_20).toHaveLength(20);
    const codes = new Set(AUTOMATION_WORKFLOW_TEMPLATES_20.map((t) => t.code));
    expect(codes.size).toBe(20);
    expect(codes.has('WF001')).toBe(true);
    expect(codes.has('WF020')).toBe(true);
  });

  it('skips duplicate idempotency keys', () => {
    const res = evaluateAutomationExecution({
      workflowCode: 'WF001',
      idempotencyKey: 'KEY-1',
      existingStateByKey: { 'KEY-1': 'COMPLETED' },
      businessMode: 'precommercial',
    });
    expect(res.state).toBe('SKIPPED');
    expect(res.duplicateBlocked).toBe(true);
  });

  it('retries transient failure then sends to DEAD_LETTER on max retries', () => {
    const retry = evaluateAutomationExecution({
      workflowCode: 'WF001',
      idempotencyKey: 'KEY-R',
      attempt: 1,
      maxRetries: 3,
      simulateFailure: true,
      businessMode: 'precommercial',
    });
    expect(retry.state).toBe('RETRYING');
    expect(retry.nextAttempt).toBe(2);

    const dlq = evaluateAutomationExecution({
      workflowCode: 'WF001',
      idempotencyKey: 'KEY-R',
      attempt: 3,
      maxRetries: 3,
      simulateFailure: true,
      businessMode: 'precommercial',
    });
    expect(dlq.state).toBe('DEAD_LETTER');
    expect(dlq.shouldCreateDeadLetterTask).toBe(true);
  });

  it('blocks recursive depth >= maxDepth', () => {
    const res = evaluateAutomationExecution({
      workflowCode: 'WF001',
      idempotencyKey: 'KEY-LOOP',
      depth: 3,
      maxDepth: 3,
      businessMode: 'precommercial',
    });
    expect(res.state).toBe('DEAD_LETTER');
    expect(res.reason).toContain('RECURSION_DEPTH_EXCEEDED');
  });

  it('locks external messaging and financial settlement workflows in precommercial', () => {
    const ext = evaluateAutomationExecution({
      workflowCode: 'WF008',
      idempotencyKey: 'KEY-EXT',
      businessMode: 'precommercial',
    });
    expect(ext.state).toBe('SKIPPED');
    expect(ext.blockedByPrecommercialPolicy).toBe(true);

    const fin = evaluateAutomationExecution({
      workflowCode: 'WF017',
      idempotencyKey: 'KEY-FIN',
      businessMode: 'precommercial',
    });
    expect(fin.state).toBe('SKIPPED');
    expect(fin.reason).toBe('BLOCKED_PRECOMMERCIAL_FINANCIAL_ACTION');
  });
});

describe('V2.5 Behavioral Tests — Affiliate Referral Verification', () => {
  const partners = [
    { id: 'P-1', referralCode: 'NEXO10', status: 'active' as const, ownerUid: 'U-1', campaignId: 'C-1', campaignActive: true, displayName: 'Partner Alpha' },
    { id: 'P-2', referralCode: 'SUSP99', status: 'suspended' as const, ownerUid: 'U-2', displayName: 'Suspended Partner' },
  ];

  it('accepts valid active partner code and rejects malformed or open-redirect codes', () => {
    expect(sanitizeReferralCode('https://evil.com')).toBeNull();
    expect(sanitizeReferralCode('nexo10')).toBe('NEXO10');
    const ok = verifyReferralAttribution({ rawCode: 'nexo10', partners, actorUid: 'CUST-1' });
    expect(ok.valid).toBe(true);
    expect(ok.partnerId).toBe('P-1');
  });

  it('blocks suspended partner, self-referral, and preserves existing partner ownership', () => {
    expect(verifyReferralAttribution({ rawCode: 'SUSP99', partners }).valid).toBe(false);
    expect(verifyReferralAttribution({ rawCode: 'NEXO10', partners, actorUid: 'U-1' }).reason).toBe('SELF_REFERRAL_BLOCKED');
    const preserve = verifyReferralAttribution({
      rawCode: 'NEXO10',
      partners,
      actorUid: 'CUST-1',
      existingCustomerPartnerId: 'ORIG-PARTNER',
    });
    expect(preserve.valid).toBe(false);
    expect(preserve.preserveExistingOwner).toBe(true);
    expect(preserve.partnerId).toBe('ORIG-PARTNER');
  });
});

describe('V2.5 Behavioral Tests — CRM Lead Scoring, Cross-Sell & Data Quality', () => {
  it('computes transparent lead score with reasons', () => {
    const res = calculateTransparentLeadScore({
      email: 'ceo@acme.vn',
      phone: '0909123456',
      companyName: 'Acme Vietnam',
      taxCode: '0312345678',
      budgetVnd: 80_000_000,
      hasRequestedQuote: true,
    });
    expect(res.band).toBe('HOT');
    expect(res.score).toBeGreaterThanOrEqual(70);
    expect(res.reasons.length).toBeGreaterThan(3);
  });

  it('recommends complementary products while excluding owned products and never auto-adding to cart', () => {
    const catalog = [
      { id: '1', code: 'DOM-VN', name: 'Tên miền .vn', slug: 'ten-mien-vn', subcategory: 'DOMAIN', serviceType: 'DOMAIN' },
      { id: '2', code: 'HOST-1', name: 'Hosting Pro', slug: 'hosting-pro', subcategory: 'HOSTING', serviceType: 'HOSTING' },
      { id: '3', code: 'MAIL-1', name: 'Business Email', slug: 'business-email', subcategory: 'EMAIL', serviceType: 'EMAIL' },
    ] as unknown as Product[];

    const recs = recommendCrossSellProducts({
      catalog,
      ownedProductIds: ['1'],
      currentCategoryHints: ['DOMAIN'],
    });
    expect(recs.every((r) => r.productId !== '1')).toBe(true);
    expect(recs.every((r) => r.autoAddToCart === false)).toBe(true);
  });

  it('detects duplicate SKU/slug and missing pricing in Data Quality Scanner', () => {
    const report = runCatalogDataQualityScan({
      products: [
        { id: '1', code: 'DUP', slug: 'same-slug', name: 'A', plans: [{ salePrice: 100000 }] },
        { id: '2', code: 'DUP', slug: 'same-slug', name: 'B', plans: [{ salePrice: 0 }] },
      ],
      domainExtensions: [{ id: 't1', tld: '.io', registrationPrice: 0, renewalPrice: 0 }],
    });
    expect(report.criticalCount).toBeGreaterThanOrEqual(2);
    expect(report.warningCount).toBeGreaterThanOrEqual(2);
  });
});

describe('V2.5 Structural Guardrails — Indexes, Rules, Permissions & API Limit', () => {
  it('stays within Vercel Hobby 12 serverless API file cap', () => {
    const apiDir = path.join(ROOT, 'api');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else files.push(full);
      }
    };
    walk(apiDir);
    expect(files.length).toBeLessThanOrEqual(12);
  });

  it('includes valid multi-org composite indexes in database/firestore.indexes.json', () => {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'database/firestore.indexes.json'), 'utf8')) as {
      indexes: Array<{ collectionGroup: string; fields: Array<{ fieldPath: string }> }>;
    };
    const hasOrgOrderIdx = raw.indexes.some(
      (i) => i.collectionGroup === 'orders' && i.fields.some((f) => f.fieldPath === 'organizationId')
    );
    const hasPartnerWoIdx = raw.indexes.some(
      (i) => i.collectionGroup === 'workOrders' && i.fields.some((f) => f.fieldPath === 'partnerId')
    );
    expect(hasOrgOrderIdx).toBe(true);
    expect(hasPartnerWoIdx).toBe(true);
  });

  it('grants new V2.5 RBAC permissions to super_admin and denies guest', () => {
    expect(hasPermission('super_admin', 'analytics:read')).toBe(true);
    expect(hasPermission('super_admin', 'automation:manage')).toBe(true);
    expect(hasPermission('guest', 'analytics:read')).toBe(false);
    expect(hasPermission('guest', 'automation:manage')).toBe(false);
  });

  it('includes V2.5 draft rules collections without modifying live firestore.rules', () => {
    const draft = fs.readFileSync(path.join(ROOT, 'DRAFT_firestore.rules'), 'utf8');
    expect(draft).toContain('match /automationVersions/{verId}');
    expect(draft).toContain('match /automationFailures/{failId}');
    expect(draft).toContain('match /cmsItems/{itemId}');
    expect(draft).toContain('match /leadScores/{scoreId}');
    expect(draft).toContain('match /onboardingChecklists/{listId}');
  });
});
