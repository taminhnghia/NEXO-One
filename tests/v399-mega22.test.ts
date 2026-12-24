import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { getFirebaseAdminStatus } from '../server/lib/firebaseAdmin.js';
import { healthHandler } from '../server/handlers/health.js';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import { CLIENT_ENV } from '../src/config/env.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';

const ORIGINAL_ENV = { ...process.env };

describe('Mega 22 (V3.9.9) — Final Release Candidate Diagnostics, CI & Freeze Checks', () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('detects invalid FIREBASE_SERVICE_ACCOUNT_JSON without exposing secret content', () => {
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = '{not-valid-json-secret-value';
    const status = getFirebaseAdminStatus();
    expect(status.hasServiceAccountCredentials).toBe(false);
    expect(status.invalidJsonWarning).toBeTruthy();
    expect(status.invalidJsonWarning).not.toContain('secret-value');
  });

  it('detects invalid PEM private key without exposing key content', () => {
    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    process.env.FIREBASE_PROJECT_ID = 'lucky-etching-j3zd3';
    process.env.FIREBASE_CLIENT_EMAIL = 'svc@lucky-etching-j3zd3.iam.gserviceaccount.com';
    process.env.FIREBASE_PRIVATE_KEY = 'NOT_A_PEM_KEY_SECRET_12345';
    const status = getFirebaseAdminStatus();
    expect(status.hasServiceAccountCredentials).toBe(false);
    expect(status.invalidPrivateKeyWarning).toBeTruthy();
    expect(status.invalidPrivateKeyWarning).not.toContain('SECRET_12345');
  });

  it('reports DATABASE_MISMATCH on /api/health when FIREBASE_DATABASE_ID diverges from named DB', async () => {
    process.env.FIREBASE_DATABASE_ID = 'wrong-database-id';
    const status = getFirebaseAdminStatus();
    expect(status.databaseMismatchWarning).toContain('wrong-database-id');

    let statusCode = 0;
    let body: Record<string, unknown> = {};
    await healthHandler(
      { method: 'GET', query: { probe: 'db' }, headers: {} } as unknown as Parameters<typeof healthHandler>[0],
      {
        setHeader: () => undefined,
        status: (code: number) => {
          statusCode = code;
          return {
            json: (payload: Record<string, unknown>) => {
              body = payload;
            },
          };
        },
      } as unknown as Parameters<typeof healthHandler>[1]
    );
    expect(statusCode).toBe(200);
    expect(body.version).toBe('V3.9.9');
    expect(body.databaseState).toBe('DATABASE_MISMATCH');
    expect((body.databaseMeta as Record<string, unknown>).writeVerified).toBe(false);
  });

  it('verifies free-tier GitHub Actions CI workflow uses Bun with bun.lock, pinned Firebase CLI & isolated emulator rules', () => {
    const ciPath = path.resolve(process.cwd(), '.github/workflows/ci.yml');
    expect(fs.existsSync(ciPath)).toBe(true);
    const ci = fs.readFileSync(ciPath, 'utf8');
    expect(ci).toContain('workflow_dispatch:');
    expect(ci).toContain('oven-sh/setup-bun@v2');
    expect(ci).toContain('bun-version: "1.4.5"');
    expect(ci).toContain('bun install --frozen-lockfile');
    expect(ci).toContain('bun run typecheck');
    expect(ci).toContain('bun run test:run');
    expect(ci).toContain('bun run build');
    expect(ci).toContain('node-version: "22"');
    expect(ci).toContain('java-version: "21"');
    expect(ci).toContain('firebase-tools@15.39.0');
    expect(ci).toContain('demo-nexo-one-rules');
    expect(ci).toContain('REQUIRE_FIRESTORE_EMULATOR: "1"');
    expect(ci).toContain('firestore.rules.test.ts');
    expect(ci).not.toContain('cache: "npm"');
    expect(ci).not.toContain('npm ci');
    expect(ci).not.toContain('firebase-tools@latest');
    expect(ci).not.toContain('secrets.FIREBASE_SERVICE_ACCOUNT');
  });

  it('preserves V3.9.9 development freeze, safety locks, noindex/nofollow, clean assets & API <= 12', () => {
    expect(PAYMENT_PLATFORM_VERSION).toBe('V3.9.9');
    expect(CLIENT_ENV.version).toBe('V3.9.9');
    expect(getPublicRuntimeConfig().version).toBe('V3.9.9');

    const flags = getServerPaymentFeatureFlags();
    expect(flags.PAYMENT_ENABLED).toBe(false);
    expect(flags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(flags.PAYMENT_SANDBOX_ENABLED).toBe(false);
    expect(flags.AUTO_REFUND_ENABLED).toBe(false);
    expect(flags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(flags.AUTO_SETTLEMENT_ENABLED).toBe(false);

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio'))).toBe(false);

    const apiFiles = fs
      .readdirSync(path.resolve(process.cwd(), 'api'))
      .filter((f) => /\.(ts|js|mjs|cjs)$/.test(f));
    expect(apiFiles.length).toBeLessThanOrEqual(12);
  });
});
