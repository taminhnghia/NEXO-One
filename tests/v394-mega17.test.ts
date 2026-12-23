import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildNamespacedWebhookKey,
  claimWebhookIdempotency,
  computeWebhookSignature,
  replayDeadLetterWebhook,
  verifyWebhookSignatureAndEnvelope,
} from '../server/lib/webhookSecurity';
import { executePublicSearch } from '../src/services/publicSearchProjection';
import { runDryRunMigrationV36ToV39 } from '../src/data/businessEngineV35';
import { rejectSpoofedRoleClaim } from '../server/lib/authorization';
import { resolveWinningPriceRule, type PriceListRuleCandidate } from '../server/services/pricingV2';
import { aggregateExecutiveKpis } from '../server/services/opsService';
import { INTEGRATION_REGISTRY } from '../src/data/ecosystemV2';
import { CLIENT_ENV } from '../src/config/env';

describe('Mega 17 (V3.9.4) — Live Readiness & Policy Lock Regression Suite', () => {
  const nowMs = Date.parse('2026-12-23T09:30:00Z');

  it('T66: fails closed with INVALID_PROVIDER when expectedProvider is missing or blank', () => {
    const secret = 'mega17-webhook-secret-999999';
    const ts = '2026-12-23T09:29:30Z';
    const rawBody = JSON.stringify({ event: 'order.paid', id: 'evt_m17' });
    const idempotencyKey = 'evt-m17-001';
    const sig = computeWebhookSignature(ts, rawBody, secret, idempotencyKey);

    const missing = verifyWebhookSignatureAndEnvelope({
      rawBody,
      signatureHeader: sig,
      timestampHeader: ts,
      idempotencyKey,
      expectedProvider: '',
      provider: 'vnpay',
      secret,
      nowMs,
    });
    expect(missing.valid).toBe(false);
    expect(missing.code).toBe('INVALID_PROVIDER');

    const whitespace = verifyWebhookSignatureAndEnvelope({
      rawBody,
      signatureHeader: sig,
      timestampHeader: ts,
      idempotencyKey,
      expectedProvider: '   ',
      provider: 'payos',
      secret,
      nowMs,
    });
    expect(whitespace.valid).toBe(false);
    expect(whitespace.code).toBe('INVALID_PROVIDER');

    const ok = verifyWebhookSignatureAndEnvelope({
      rawBody,
      signatureHeader: sig,
      timestampHeader: ts,
      idempotencyKey,
      expectedProvider: 'vnpay',
      provider: 'vnpay',
      secret,
      nowMs,
    });
    expect(ok.valid).toBe(true);
    expect(ok.provider).toBe('vnpay');
  });

  it('T67: returns empty solutionPackages and UNAVAILABLE when persistent packages are missing', () => {
    const res = executePublicSearch({
      query: 'bizbox',
      products: [],
      categories: [],
      knowledgeArticles: [],
      blogPosts: [],
      nowMs,
    });
    expect(res.solutionPackagesStatus).toBe('UNAVAILABLE');
    expect(res.packages).toEqual([]);
  });

  it('T68: dry-run Master Data migration detects duplicate IDs and missing category references safely', () => {
    const report = runDryRunMigrationV36ToV39({
      entityType: 'products',
      existingRecords: [{ id: 'PRD-EXIST', categoryId: 'CAT-1', modifiedByAdmin: true }],
      targetRecords: [
        { id: 'PRD-EXIST', categoryId: 'CAT-1' },
        { id: 'PRD-NEW', categoryId: 'CAT-1' },
        { id: 'PRD-NEW', categoryId: 'CAT-1' },
        { id: 'PRD-ORPHAN', categoryId: 'CAT-MISSING' },
      ],
      validCategoryIds: new Set(['CAT-1']),
    });
    expect(report.dryRun).toBe(true);
    expect(report.updated).toBe(0);
    expect(report.duplicates).toContain('PRD-NEW');
    expect(report.issues.some((i) => i.code === 'MISSING_REFERENCE' && i.recordId === 'PRD-ORPHAN')).toBe(true);
    expect(report.issues.some((i) => i.code === 'CONFLICT_MODIFIED' && i.recordId === 'PRD-EXIST')).toBe(true);
    expect(report.canApplySafely).toBe(false);
  });

  it('T69: firebase.json matches firebase-applet-config.json database ID and .env.example defines canonical keys', () => {
    const firebaseJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase.json'), 'utf8')) as {
      firestore?: { database?: string; rules?: string; indexes?: string };
      emulators?: { firestore?: { port?: number }; auth?: { port?: number } };
    };
    const appletConfig = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8')
    ) as { projectId?: string; firestoreDatabaseId?: string };

    expect(appletConfig.projectId).toBe('lucky-etching-j3zd3');
    expect(firebaseJson.firestore?.database).toBe(appletConfig.firestoreDatabaseId);
    expect(firebaseJson.firestore?.rules).toBe('firestore.rules');
    expect(firebaseJson.firestore?.indexes).toBe('database/firestore.indexes.json');
    expect(firebaseJson.emulators?.firestore?.port).toBe(8080);

    const envExample = fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf8');
    for (const key of [
      'APP_ENV="production"',
      'BUSINESS_MODE="precommercial"',
      'REAL_PAYOUT_ENABLED="false"',
      'AUTO_SETTLEMENT_ENABLED="false"',
      'OFFICIAL_SITE_URL="https://nexoone.asia"',
      'VERCEL_FALLBACK_URL="https://nexo-one-drab.vercel.app"',
      'ORDER_RECEIPT_SECRET=""',
      'FIREBASE_SERVICE_ACCOUNT_JSON=""',
    ]) {
      expect(envExample).toContain(key);
    }
  });

  it('T70: rejects forged client pricing context and pilot override fields', () => {
    for (const key of ['isPilot', 'dataScope', 'excludeFromCommercialRevenue', 'actorContext', 'pricingSnapshot']) {
      expect(() => rejectSpoofedRoleClaim({ [key]: true })).toThrow();
    }
  });

  it('T72: enforces strict cross-organization contract price isolation', () => {
    const rules: PriceListRuleCandidate[] = [
      {
        id: 'R-ORG-ALPHA',
        tier: 'contract',
        currency: 'VND',
        unitPrice: 111_000,
        organizationId: 'org-alpha',
        approvalStatus: 'approved',
      },
      {
        id: 'R-PUBLIC',
        tier: 'retail',
        currency: 'VND',
        unitPrice: 444_000,
        approvalStatus: 'approved',
        publicDisplayEligible: true,
      },
    ];
    const beta = resolveWinningPriceRule(rules, {
      nowMs,
      isAuthenticated: true,
      customerId: 'u-beta',
      organizationId: 'org-beta',
    });
    expect(beta.rule?.id).toBe('R-PUBLIC');
  });

  it('T75: excludes pilot, demo, and test commissions from commercial approvedCommissions KPI', () => {
    const summary = aggregateExecutiveKpis({
      orders: [],
      leads: [],
      tickets: [],
      commissions: [
        { id: 'C-COM', status: 'approved', currency: 'VND', amount: 250_000, dataScope: 'commercial' },
        { id: 'C-PILOT', status: 'approved', currency: 'VND', amount: 900_000, isPilot: true },
        { id: 'C-DEMO', status: 'paid', currency: 'VND', amount: 400_000, dataScope: 'demo' },
        { id: 'C-FLAG', status: 'available', currency: 'VND', amount: 300_000, excludeFromCommercialRevenue: true },
      ],
      canViewGlobalTotal: true,
    });
    expect(summary.approvedCommissions).toBe(250_000);
    expect(summary.excludedPilotCommissionsCount).toBe(3);
  });

  it('T80: enforces V3.9.5 version, precommercial locks, noindex/nofollow, /api/ <= 12, and BIZBOX registry', () => {
    expect(CLIENT_ENV.version).toBe('V3.9.5');
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');

    const bizbox = INTEGRATION_REGISTRY.find((e) => e.slug === 'bizbox');
    expect(bizbox?.publicWebsiteUrl).toBe('https://bizbox-nine.vercel.app/');
    expect(bizbox?.apiEndpointConfigured).toBe(false);
    expect(bizbox?.ssoConnected).toBe(false);

    const apiDir = path.resolve(process.cwd(), 'api');
    const countFiles = (dir: string): number =>
      fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, e) => {
        const full = path.join(dir, e.name);
        return acc + (e.isDirectory() ? countFiles(full) : 1);
      }, 0);
    expect(countFiles(apiDir)).toBeLessThanOrEqual(12);
  });

  it('Mini 17B: enforces trusted provider identity in webhook persistence with zero external_webhook fallback', async () => {
    expect(() => buildNamespacedWebhookKey('', 'evt-12345')).toThrow(/INVALID_PROVIDER/);
    expect(() => buildNamespacedWebhookKey('   ', 'evt-12345')).toThrow(/INVALID_PROVIDER/);
    expect(() => buildNamespacedWebhookKey('vnpay', '')).toThrow(/MISSING_IDEMPOTENCY_KEY/);

    const fakeDb = {
      collection: () => {
        throw new Error('DB_MUST_NOT_BE_CALLED_FOR_INVALID_PROVIDER');
      },
      runTransaction: () => {
        throw new Error('TX_MUST_NOT_BE_CALLED_FOR_INVALID_PROVIDER');
      },
    } as unknown as Parameters<typeof claimWebhookIdempotency>[0];

    await expect(
      claimWebhookIdempotency(fakeDb, {
        idempotencyKey: 'evt-12345',
        eventType: 'payment.verified',
        provider: '',
      })
    ).rejects.toThrow(/INVALID_PROVIDER/);

    const replayDb = {
      collection: () => ({
        doc: () => ({ id: 'doc-1' }),
      }),
      runTransaction: async (fn: (tx: { get: () => Promise<{ exists: boolean; data: () => Record<string, unknown> }>; update: () => void }) => Promise<unknown>) =>
        fn({
          get: async () => ({ exists: true, data: () => ({ state: 'DEAD_LETTER', provider: '' }) }),
          update: () => {},
        }),
    } as unknown as Parameters<typeof replayDeadLetterWebhook>[0];

    await expect(
      replayDeadLetterWebhook(replayDb, {
        docId: 'doc-1',
        actorUid: 'admin-1',
        reason: 'retry',
        expectedProvider: 'vnpay',
      })
    ).rejects.toThrow(/INVALID_PROVIDER/);

    const webhookSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'server/lib/webhookSecurity.ts'),
      'utf8'
    );
    expect(webhookSrc).not.toContain('external_webhook');
  });

  it('Mini 17B: syncs package.json name/version/test:rules and @firebase/rules-unit-testing devDependency', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')) as {
      name?: string;
      version?: string;
      scripts?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(pkg.name).toBe('nexo-one');
    expect(pkg.version).toBe('3.9.5');
    expect(pkg.scripts?.['test:rules']).toContain('firebase emulators:exec');
    expect(pkg.scripts?.['test:rules']).toContain('lucky-etching-j3zd3');
    expect(pkg.devDependencies?.['@firebase/rules-unit-testing']).toBeDefined();
    expect(fs.existsSync(path.resolve(process.cwd(), 'tests/firestore.rules.test.ts'))).toBe(true);
  });
});
