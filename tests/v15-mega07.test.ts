import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createOrderReceiptToken, verifyOrderReceiptToken } from '../server/lib/orderReceiptToken';
import { computeGrossMarginSnapshot, resolveWinningPriceRule } from '../server/services/pricingV2';
import { getFirebaseAdminStatus } from '../server/lib/firebaseAdmin';
import {
  BUSINESS_GROUP_TAXONOMY,
  DRAFT_BUNDLE_TEMPLATES,
  EXTENDED_TLD_LIST,
  PRODUCT_ATTRIBUTE_SCHEMAS,
} from '../src/data/productSchemas';

function listFilesRecursive(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(full));
    } else if (entry.isFile() && /\.(ts|js|mjs|cjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('NEXO ONE V1.5 — Mega Implementation Package 07', () => {
  const originalProjectId = process.env.FIREBASE_PROJECT_ID;

  afterEach(() => {
    if (originalProjectId === undefined) {
      delete process.env.FIREBASE_PROJECT_ID;
    } else {
      process.env.FIREBASE_PROJECT_ID = originalProjectId;
    }
  });

  it('creates and verifies signed order receipt tokens and rejects tampering/expiry/missing secret', () => {
    const prevSecret = process.env.SESSION_SECRET;
    try {
      delete process.env.SESSION_SECRET;
      expect(createOrderReceiptToken('ord_no_secret', 'NEXO-ORD-2026-000000', 1)).toBeNull();

      process.env.SESSION_SECRET = 'test-session-secret-v20-minimum-length';
      const token = createOrderReceiptToken('ord_123', 'NEXO-ORD-2026-000123', 1);
      expect(token).not.toBeNull();
      const verified = verifyOrderReceiptToken(token);
      expect(verified).not.toBeNull();
      expect(verified?.orderId).toBe('ord_123');
      expect(verified?.orderCode).toBe('NEXO-ORD-2026-000123');

      // Tampered signature must fail
      const [payload] = token!.split('.');
      expect(verifyOrderReceiptToken(`${payload}.invalidsig`)).toBeNull();
      expect(verifyOrderReceiptToken('malformed')).toBeNull();
      expect(verifyOrderReceiptToken(undefined)).toBeNull();

      // Expired token must fail
      const expired = createOrderReceiptToken('ord_exp', 'NEXO-ORD-2026-000999', -1);
      expect(expired).not.toBeNull();
      expect(verifyOrderReceiptToken(expired)).toBeNull();
    } finally {
      if (prevSecret === undefined) {
        delete process.env.SESSION_SECRET;
      } else {
        process.env.SESSION_SECRET = prevSecret;
      }
    }
  });

  it('resolves winning price rule by precedence and rejects draft/expired/future rules', () => {
    const nowMs = Date.parse('2026-12-21T00:00:00Z');
    const result = resolveWinningPriceRule(
      [
        {
          id: 'R-RETAIL',
          tier: 'retail',
          currency: 'VND',
          unitPrice: 1_000_000,
          approvalStatus: 'approved',
        },
        {
          id: 'R-PROMO',
          tier: 'promotional',
          currency: 'VND',
          unitPrice: 800_000,
          approvalStatus: 'approved',
          effectiveFrom: '2026-12-01T00:00:00Z',
          expiresAt: '2027-01-01T00:00:00Z',
        },
        {
          id: 'R-CONTRACT-DRAFT',
          tier: 'contract',
          currency: 'VND',
          unitPrice: 500_000,
          approvalStatus: 'draft',
        },
        {
          id: 'R-CONTRACT-EXPIRED',
          tier: 'contract',
          currency: 'VND',
          unitPrice: 600_000,
          approvalStatus: 'approved',
          expiresAt: '2026-11-01T00:00:00Z',
        },
        {
          id: 'R-CONTRACT-FUTURE',
          tier: 'contract',
          currency: 'VND',
          unitPrice: 550_000,
          approvalStatus: 'approved',
          effectiveFrom: '2027-02-01T00:00:00Z',
        },
      ],
      { nowMs }
    );

    expect(result.rule?.id).toBe('R-PROMO');
    expect(result.rejectedReasons).toHaveLength(3);
  });

  it('computes gross margin warnings accurately', () => {
    const zeroCost = computeGrossMarginSnapshot(1_000_000, {});
    expect(zeroCost.warnings.some((w) => w.includes('Chưa cập nhật giá vốn'))).toBe(true);

    const risky = computeGrossMarginSnapshot(
      800_000,
      { supplierCost: 700_000, commissionCost: 200_000 },
      { minMarginPct: 15, maxDiscountPct: 10, appliedDiscountPct: 20, priceListExpired: true }
    );
    expect(risky.grossProfit).toBe(-100_000);
    expect(risky.requiresExceptionApproval).toBe(true);
    expect(risky.warnings.length).toBeGreaterThanOrEqual(4);
  });

  it('maintains Product Master Data V2 invariants (38 groups, 9 schemas, 5 draft zero-price bundles, 23+ TLDs)', () => {
    expect(BUSINESS_GROUP_TAXONOMY).toHaveLength(38);
    expect(Object.keys(PRODUCT_ATTRIBUTE_SCHEMAS)).toHaveLength(9);
    expect(DRAFT_BUNDLE_TEMPLATES).toHaveLength(5);
    expect(DRAFT_BUNDLE_TEMPLATES.every((b) => b.status === 'draft' && b.commercialPrice === null && b.requiresApproval)).toBe(true);
    expect(EXTENDED_TLD_LIST.length).toBeGreaterThanOrEqual(23);
  });

  it('stays within Vercel Hobby 12 Serverless Functions limit and rewrites consolidated facebook auth routes', () => {
    const apiFiles = listFilesRecursive(path.resolve(process.cwd(), 'api'));
    expect(apiFiles.length).toBeLessThanOrEqual(12);

    const vercelRaw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
    const vercelCfg = JSON.parse(vercelRaw) as { rewrites?: Array<{ source: string; destination: string }> };
    const rewrites = vercelCfg.rewrites || [];
    expect(rewrites.some((r) => r.source === '/api/auth/facebook/status' && r.destination === '/api/auth/facebook?action=status')).toBe(true);
    expect(rewrites.some((r) => r.source === '/api/auth/facebook/url' && r.destination === '/api/auth/facebook?action=url')).toBe(true);
    expect(rewrites.some((r) => r.source === '/api/auth/facebook/logout' && r.destination === '/api/auth/facebook?action=logout')).toBe(true);
  });

  it('detects FIREBASE_PROJECT_ID mismatch against firebase-applet-config.json', () => {
    process.env.FIREBASE_PROJECT_ID = 'different-project-id-check';
    const status = getFirebaseAdminStatus();
    expect(status.projectMismatchWarning).not.toBeNull();
    expect(status.projectMismatchWarning).toContain('different-project-id-check');
  });
});
