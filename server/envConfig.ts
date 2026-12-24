import {
  FEATURE_FLAG_REGISTRY,
  type FeatureFlagKey,
  type FeatureFlagStateMap,
  type FeatureFlagStatus,
} from '../src/config/featureFlags.js';
import type { PaymentFeatureFlags } from '../src/data/paymentCore.js';

export type ServerAppEnv = 'development' | 'preview' | 'production';
export type ServerBusinessMode = 'demo' | 'precommercial' | 'commercial';

function isConfiguredSecret(val: string | undefined): boolean {
  const trimmed = (val || '').trim();
  if (!trimmed) return false;
  const upper = trimmed.toUpperCase();
  if (
    upper.startsWith('MY_') ||
    upper === 'REPLACE_ME' ||
    upper === 'CHANGEME' ||
    upper === 'YOUR_KEY_HERE' ||
    upper.includes('PLACEHOLDER')
  ) {
    return false;
  }
  return true;
}

const UNSAFE_MERCHANT_IDENTIFIERS: ReadonlySet<string> = new Set<string>([
  'payos_default',
  'bank_default',
  'mock_payos_default',
  'default',
  'test',
  'placeholder',
]);

export function isValidPayOsMerchantAccountNumber(raw: string | undefined | null): boolean {
  const trimmed = (raw || '').trim();
  if (!isConfiguredSecret(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  if (UNSAFE_MERCHANT_IDENTIFIERS.has(lower) || lower.startsWith('mock_') || lower.endsWith('_default')) {
    return false;
  }
  return /^[a-zA-Z0-9_\-]{4,40}$/.test(trimmed);
}

export function getServerAppEnv(): ServerAppEnv {
  const raw = (process.env.APP_ENV || process.env.VERCEL_ENV || '').trim().toLowerCase();
  if (raw === 'production' || raw === 'prod') return 'production';
  if (raw === 'preview' || raw === 'staging') return 'preview';
  return process.env.NODE_ENV === 'production' ? 'production' : 'development';
}

export function getServerBusinessMode(): ServerBusinessMode {
  const raw = (process.env.BUSINESS_MODE || '').trim().toLowerCase();
  if (raw === 'commercial') return 'commercial';
  if (raw === 'demo') return 'demo';
  return 'precommercial';
}

function parseStrictBoolFlag(raw: string | undefined, defaultValue = false): boolean {
  if (!raw) return defaultValue;
  const v = raw.trim().toLowerCase();
  if (v === 'true' || v === '1' || v === 'yes') return true;
  return false;
}

/**
 * Centralized fail-closed payment & finance feature flags (V3.9.5 Mega Prompt 18).
 * In precommercial mode, LIVE_PAYMENT_ENABLED, REAL_PAYOUT_ENABLED, AUTO_SETTLEMENT_ENABLED,
 * and AUTO_REFUND_ENABLED are strictly forced false unless explicitly enabled in commercial mode.
 */
export function getServerPaymentFeatureFlags(): PaymentFeatureFlags {
  const mode = getServerBusinessMode();
  const paymentEnabled = parseStrictBoolFlag(process.env.PAYMENT_ENABLED, false);
  const sandboxEnabled = parseStrictBoolFlag(process.env.PAYMENT_SANDBOX_ENABLED, false);
  const liveRequested = parseStrictBoolFlag(process.env.LIVE_PAYMENT_ENABLED, false);
  const autoRefundRequested = parseStrictBoolFlag(process.env.AUTO_REFUND_ENABLED, false);
  const realPayoutRequested = parseStrictBoolFlag(process.env.REAL_PAYOUT_ENABLED, false);
  const autoSettlementRequested = parseStrictBoolFlag(process.env.AUTO_SETTLEMENT_ENABLED, false);

  return {
    PAYMENT_ENABLED: paymentEnabled,
    PAYMENT_SANDBOX_ENABLED: sandboxEnabled,
    LIVE_PAYMENT_ENABLED: mode === 'commercial' && paymentEnabled && liveRequested,
    AUTO_REFUND_ENABLED: mode === 'commercial' && autoRefundRequested,
    REAL_PAYOUT_ENABLED: mode === 'commercial' && realPayoutRequested,
    AUTO_SETTLEMENT_ENABLED: mode === 'commercial' && autoSettlementRequested,
  };
}

export const OFFICIAL_PLANNED_DOMAIN = 'nexoone.asia';
export const OFFICIAL_DOMAIN = 'nexoone.asia';
export const OFFICIAL_SITE_URL = (process.env.OFFICIAL_SITE_URL || 'https://nexoone.asia').trim().replace(/\/+$/, '');
export const OFFICIAL_PLANNED_URL = OFFICIAL_SITE_URL;
export const VERCEL_FALLBACK_URL = (process.env.VERCEL_FALLBACK_URL || 'https://nexo-one-drab.vercel.app')
  .trim()
  .replace(/\/+$/, '');

export function getAllowedOrigins(): string[] {
  const origins = new Set<string>([
    OFFICIAL_SITE_URL,
    'https://www.nexoone.asia',
    VERCEL_FALLBACK_URL,
  ]);
  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl) {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  const vercelUrl = (process.env.VERCEL_URL || '').trim();
  if (vercelUrl) {
    origins.add(`https://${vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`);
  }
  return Array.from(origins);
}

export function getServerAppUrl(): string {
  const raw = (process.env.APP_URL || '').trim();
  if (raw) {
    try {
      return new URL(raw).origin;
    } catch {
      // fall through
    }
  }
  const vercelUrl = (process.env.VERCEL_URL || '').trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  }
  return OFFICIAL_SITE_URL;
}

export function getCustomerFacingBaseUrl(): string {
  return OFFICIAL_SITE_URL;
}

export interface ServerIntegrationBooleans {
  facebookOauthConfigured: boolean;
  geminiConfigured: boolean;
  sessionSecretConfigured: boolean;
  vnpayConfigured: boolean;
  payosConfigured: boolean;
  payosMerchantConfigured: boolean;
  einvoiceConfigured: boolean;
  emailProviderConfigured: boolean;
  registrarConfigured: boolean;
  companyBankConfigured: boolean;
  sentryConfigured: boolean;
  redisRateLimitConfigured: boolean;
  firebaseAdminConfigured: boolean;
}

export function getServerIntegrationBooleans(): ServerIntegrationBooleans {
  return {
    facebookOauthConfigured:
      isConfiguredSecret(process.env.FACEBOOK_CLIENT_ID) &&
      isConfiguredSecret(process.env.FACEBOOK_CLIENT_SECRET),
    geminiConfigured: isConfiguredSecret(process.env.GEMINI_API_KEY),
    sessionSecretConfigured:
      isConfiguredSecret(process.env.SESSION_SECRET) ||
      isConfiguredSecret(process.env.OAUTH_SESSION_SECRET),
    vnpayConfigured:
      isConfiguredSecret(process.env.VNPAY_TMN_CODE) &&
      isConfiguredSecret(process.env.VNPAY_HASH_SECRET),
    payosConfigured:
      isConfiguredSecret(process.env.PAYOS_CLIENT_ID) &&
      isConfiguredSecret(process.env.PAYOS_API_KEY) &&
      isConfiguredSecret(process.env.PAYOS_CHECKSUM_KEY) &&
      isValidPayOsMerchantAccountNumber(process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER),
    payosMerchantConfigured: isValidPayOsMerchantAccountNumber(process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER),
    einvoiceConfigured: isConfiguredSecret(process.env.EINVOICE_PROVIDER_API_KEY),
    emailProviderConfigured:
      isConfiguredSecret(process.env.EMAIL_PROVIDER_API_KEY) &&
      isConfiguredSecret(process.env.EMAIL_FROM),
    registrarConfigured:
      isConfiguredSecret(process.env.DOMAIN_REGISTRAR_API_KEY) &&
      isConfiguredSecret(process.env.DOMAIN_REGISTRAR_ENDPOINT),
    companyBankConfigured: isConfiguredSecret(process.env.COMPANY_BANK_ACCOUNT),
    sentryConfigured: isConfiguredSecret(process.env.SENTRY_DSN),
    redisRateLimitConfigured: isConfiguredSecret(process.env.UPSTASH_REDIS_REST_URL),
    firebaseAdminConfigured:
      isConfiguredSecret(process.env.FIREBASE_SERVICE_ACCOUNT_JSON) ||
      (isConfiguredSecret(process.env.FIREBASE_PROJECT_ID) &&
        isConfiguredSecret(process.env.FIREBASE_CLIENT_EMAIL) &&
        isConfiguredSecret(process.env.FIREBASE_PRIVATE_KEY)),
  };
}

export function getServerFeatureFlags(): FeatureFlagStateMap {
  const mode = getServerBusinessMode();
  const env = getServerAppEnv();
  const ints = getServerIntegrationBooleans();
  const flags = {} as FeatureFlagStateMap;

  for (const def of FEATURE_FLAG_REGISTRY) {
    flags[def.key] = def.defaultStatus;
  }

  const overrideFlag = (key: FeatureFlagKey, status: FeatureFlagStatus) => {
    flags[key] = status;
  };

  const payFlags = getServerPaymentFeatureFlags();
  overrideFlag('auth_facebook', ints.facebookOauthConfigured ? 'enabled' : 'not_configured');
  overrideFlag('ai_advisor_gemini', ints.geminiConfigured ? 'enabled' : 'not_configured');
  overrideFlag(
    'online_payment_vnpay',
    ints.vnpayConfigured ? (payFlags.LIVE_PAYMENT_ENABLED || payFlags.PAYMENT_SANDBOX_ENABLED ? 'enabled' : 'disabled') : 'not_configured'
  );
  overrideFlag(
    'online_payment_payos',
    ints.payosConfigured ? (payFlags.LIVE_PAYMENT_ENABLED || payFlags.PAYMENT_SANDBOX_ENABLED ? 'enabled' : 'disabled') : 'not_configured'
  );
  overrideFlag('tax_invoice_einvoice', ints.einvoiceConfigured ? 'enabled' : 'not_configured');
  overrideFlag('email_notifications_smtp', ints.emailProviderConfigured ? 'enabled' : 'not_configured');
  overrideFlag('domain_registrar_live', ints.registrarConfigured ? 'enabled' : 'not_configured');
  overrideFlag(
    'bank_transfer_manual',
    ints.companyBankConfigured ? (payFlags.PAYMENT_ENABLED ? 'enabled' : 'disabled') : 'not_configured'
  );
  overrideFlag(
    'seo_public_indexing',
    mode === 'commercial' && env === 'production' ? 'enabled' : 'disabled'
  );
  overrideFlag('demo_role_switcher', mode === 'demo' ? 'enabled' : 'disabled');

  return flags;
}

export function getPublicRuntimeConfig() {
  const appEnv = getServerAppEnv();
  const businessMode = getServerBusinessMode();
  const integrations = getServerIntegrationBooleans();
  const featureFlags = getServerFeatureFlags();

  return {
    appName: 'NEXO ONE',
    version: 'V3.9.9',
    appEnv,
    businessMode,
    appUrl: getServerAppUrl(),
    officialDomain: OFFICIAL_DOMAIN,
    officialSiteUrl: OFFICIAL_SITE_URL,
    officialPlannedUrl: OFFICIAL_PLANNED_URL,
    vercelFallbackUrl: VERCEL_FALLBACK_URL,
    allowSeoIndexing: businessMode === 'commercial' && appEnv === 'production',
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'node-express',
    paymentFeatureFlags: getServerPaymentFeatureFlags(),
    integrations: {
      domainLookup: 'live',
      firebaseClient: 'configured',
      firebaseAdminServer: integrations.firebaseAdminConfigured ? 'configured' : 'not_configured',
      facebookOauth: integrations.facebookOauthConfigured ? 'configured' : 'not_configured',
      geminiAi: integrations.geminiConfigured ? 'configured' : 'not_configured',
      sessionSigning: integrations.sessionSecretConfigured ? 'configured' : 'not_configured',
      vnpay: integrations.vnpayConfigured ? 'configured' : 'not_configured',
      payos: integrations.payosConfigured ? 'configured' : 'not_configured',
      payosMerchant: integrations.payosMerchantConfigured ? 'configured' : 'not_configured',
      bankTransferManual: integrations.companyBankConfigured ? 'configured' : 'not_configured',
      eInvoice: integrations.einvoiceConfigured ? 'configured' : 'not_configured',
      emailProvider: integrations.emailProviderConfigured ? 'configured' : 'not_configured',
      domainRegistrar: integrations.registrarConfigured ? 'configured' : 'not_configured',
      errorMonitoring: integrations.sentryConfigured ? 'configured' : 'not_configured',
      distributedRateLimit: integrations.redisRateLimitConfigured ? 'configured' : 'in_memory_fallback',
    },
    featureFlags,
    checkedAt: new Date().toISOString(),
  };
}
