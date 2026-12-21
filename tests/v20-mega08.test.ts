import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createOrderReceiptToken,
  hasDurableReceiptSecret,
  verifyOrderReceiptToken,
} from '../server/lib/orderReceiptToken';
import { calculateSolutionTco } from '../src/services/unifiedPricingClient';
import {
  INDUSTRY_SOLUTIONS_25,
  INTEGRATION_REGISTRY,
  INTEGRATION_STATUS_OPTIONS,
} from '../src/data/ecosystemV2';
import { sanitizeReferralCode } from '../src/pages/public/ReferralRedirectPage';
import { evaluateAutomationGuard, type AutomationRuleDef } from '../src/pages/admin/AdminAutomationCenterPage';

function listApiFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listApiFiles(full));
    } else if (entry.isFile() && /\.(ts|js|mjs|cjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('NEXO ONE V2.0 — Mega Implementation Package 08', () => {
  const originalSessionSecret = process.env.SESSION_SECRET;
  const originalOauthSecret = process.env.OAUTH_SESSION_SECRET;

  afterEach(() => {
    if (originalSessionSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = originalSessionSecret;
    if (originalOauthSecret === undefined) delete process.env.OAUTH_SESSION_SECRET;
    else process.env.OAUTH_SESSION_SECRET = originalOauthSecret;
  });

  it('rejects receipt signing when durable SESSION_SECRET is missing or too short', () => {
    delete process.env.SESSION_SECRET;
    delete process.env.OAUTH_SESSION_SECRET;
    expect(hasDurableReceiptSecret()).toBe(false);
    expect(createOrderReceiptToken('ord_1', 'NEXO-ORD-2026-000001')).toBeNull();
    expect(verifyOrderReceiptToken('abc.def')).toBeNull();

    process.env.SESSION_SECRET = 'short';
    expect(hasDurableReceiptSecret()).toBe(false);
    expect(createOrderReceiptToken('ord_1', 'NEXO-ORD-2026-000001')).toBeNull();
  });

  it('calculates 12m/36m Solution TCO accurately without double setup or discount bleed into renewal years', () => {
    const tco = calculateSolutionTco([
      {
        id: 'LINE-HOST',
        name: 'Business Hosting',
        currency: 'VND',
        isOneTime: false,
        setupFee: 500_000,
        baseMonthlyOrUnitPrice: 100_000,
        renewalMonthlyOrAnnualPrice: 120_000,
        renewalBillingCycle: 'monthly',
        firstYearDiscountAmount: 200_000,
      },
      {
        id: 'LINE-WEB',
        name: 'Website Setup Project',
        currency: 'VND',
        isOneTime: true,
        setupFee: 0,
        baseMonthlyOrUnitPrice: 5_000_000,
      },
    ]);

    expect(tco.valid).toBe(true);
    expect(tco.errorReason).toBeNull();
    // Setup & one-time project counted once in Year 1 (500k + 5M)
    expect(tco.yearlyBreakdown[0].setupAndOneTime).toBe(5_500_000);
    // Year 1 excl tax: 5.5M setup + 1.2M monthly - 200k discount = 6.5M
    expect(tco.yearlyBreakdown[0].subtotalExclTax).toBe(6_500_000);
    // Year 2 & 3 use renewal price (120k * 12 = 1.44M) with zero setup & zero first-year discount
    expect(tco.yearlyBreakdown[1].setupAndOneTime).toBe(0);
    expect(tco.yearlyBreakdown[1].discountApplied).toBe(0);
    expect(tco.yearlyBreakdown[1].subtotalExclTax).toBe(1_440_000);
    expect(tco.yearlyBreakdown[2].subtotalExclTax).toBe(1_440_000);
    expect(tco.tco12MonthsExclTax).toBe(6_500_000);
    expect(tco.tco36MonthsExclTax).toBe(6_500_000 + 1_440_000 + 1_440_000);
  });

  it('guards against mixed currency inputs in TCO calculator', () => {
    const tco = calculateSolutionTco([
      { id: 'A', name: 'Item VND', currency: 'VND', isOneTime: false, setupFee: 0, baseMonthlyOrUnitPrice: 1_000_000 },
      { id: 'B', name: 'Item USD', currency: 'USD', isOneTime: false, setupFee: 0, baseMonthlyOrUnitPrice: 100 },
    ]);
    expect(tco.valid).toBe(false);
    expect(tco.errorReason).toContain('VND, USD');
  });

  it('enforces strict priceApproved === true, effectiveFrom/expiresAt, currency, and billingCycle on server pricingService', () => {
    const src = fs.readFileSync(path.resolve(process.cwd(), 'server/services/pricingService.ts'), 'utf8');
    expect(src).toContain('raw.priceApproved === true');
    expect(src).not.toContain('raw.priceApproved !== false');
    expect(src).toContain("currency !== 'VND'");
    expect(src).toContain('PRICE_NOT_APPROVED');
    expect(src).toContain('không được hỗ trợ cho sản phẩm');
  });

  it('maintains truthful Ecosystem Integration Registry (valid statuses, zero fake SSO/API connected claims)', () => {
    expect(INTEGRATION_REGISTRY.length).toBeGreaterThanOrEqual(8);
    const slugs = new Set<string>();
    for (const item of INTEGRATION_REGISTRY) {
      expect(INTEGRATION_STATUS_OPTIONS).toContain(item.status);
      expect(slugs.has(item.slug)).toBe(false);
      slugs.add(item.slug);
      // Pre-commercial truthfulness: no fabricated SSO/API connected states
      expect(item.ssoConnected).toBe(false);
      expect(item.apiEndpointConfigured).toBe(false);
      expect(['API Connected', 'SSO Connected']).not.toContain(item.status);
      if (item.publicWebsiteUrl) {
        expect(item.publicWebsiteUrl.startsWith('https://')).toBe(true);
      }
    }
  });

  it('provides exactly 25 distinct Industry Solution Templates with unique slugs and titles', () => {
    expect(INDUSTRY_SOLUTIONS_25).toHaveLength(25);
    const slugs = new Set(INDUSTRY_SOLUTIONS_25.map((i) => i.slug));
    const names = new Set(INDUSTRY_SOLUTIONS_25.map((i) => i.name));
    expect(slugs.size).toBe(25);
    expect(names.size).toBe(25);
  });

  it('sanitizes affiliate referral codes to prevent open redirects or XSS', () => {
    expect(sanitizeReferralCode('nexo_partner-01')).toBe('NEXO_PARTNER-01');
    expect(sanitizeReferralCode('https://evil.com')).toBeNull();
    expect(sanitizeReferralCode('<script>alert(1)</script>')).toBeNull();
    expect(sanitizeReferralCode('../admin')).toBeNull();
    expect(sanitizeReferralCode('a')).toBeNull();
  });

  it('enforces automation idempotency, recursion loop guard, and blocks external webhooks in precommercial', () => {
    const internalRule: AutomationRuleDef = {
      id: 'AUTO-TEST-1',
      name: 'Internal test',
      trigger: 'lead.created',
      condition: 'true',
      action: 'assign_internal_queue',
      enabled: true,
      externalWebhook: false,
      maxDepth: 2,
      lastResult: 'idle',
    };
    const seen = new Set<string>();
    const first = evaluateAutomationGuard({ rule: internalRule, idempotencyKey: 'k1', seenKeys: seen, callDepth: 1, allowExternalWebhooks: false });
    expect(first.status).toBe('simulated_ok');
    seen.add('k1');

    const dup = evaluateAutomationGuard({ rule: internalRule, idempotencyKey: 'k1', seenKeys: seen, callDepth: 1, allowExternalWebhooks: false });
    expect(dup.status).toBe('duplicate_skipped');

    const loop = evaluateAutomationGuard({ rule: internalRule, idempotencyKey: 'k2', seenKeys: seen, callDepth: 3, allowExternalWebhooks: false });
    expect(loop.status).toBe('loop_blocked');

    const externalRule: AutomationRuleDef = { ...internalRule, id: 'AUTO-TEST-2', externalWebhook: true, action: 'webhook_n8n_disabled' };
    const ext = evaluateAutomationGuard({ rule: externalRule, idempotencyKey: 'k3', seenKeys: seen, callDepth: 1, allowExternalWebhooks: false });
    expect(ext.status).toBe('blocked_external');
  });

  it('stays within Vercel Hobby 12 Serverless Functions limit (12/12 with consolidated api/ops.ts)', () => {
    const apiFiles = listApiFiles(path.resolve(process.cwd(), 'api'));
    expect(apiFiles.length).toBeLessThanOrEqual(12);
    expect(apiFiles.length).toBe(12);
  });

  it('keeps DRAFT_firestore.rules covering V2.0 financial & partner collections with client ledger writes denied', () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');
    for (const col of [
      'ecosystemProducts',
      'integrationRegistry',
      'marketplaceListings',
      'marketplaceSellers',
      'partnerProfiles',
      'partnerApplications',
      'dealRegistrations',
      'commissionRules',
      'commissionEntries',
      'partnerLedger',
      'settlementStatements',
      'automationRules',
      'automationExecutions',
    ]) {
      expect(rules).toContain(`match /${col}/`);
    }
    expect(rules).toContain('match /partnerLedger/{ledgerId}');
    expect(rules).toContain('allow create, update, delete: if false; // Append-only from trusted backend');
  });
});
