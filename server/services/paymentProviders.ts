import crypto from 'node:crypto';
import {
  buildVietQrPayload,
  PAYMENT_PROVIDER_DESCRIPTORS,
  PAYMENT_PROVIDER_MAP,
  type PaymentEnvironmentMode,
  type PaymentFeatureFlags,
  type PaymentProviderId,
  type ProviderCapabilities,
  type ProviderStatus,
} from '../../src/data/paymentCore.js';
import { isValidPayOsMerchantAccountNumber } from '../envConfig.js';

/** Strict SSRF allowlist for outbound official provider API hosts (V3.9.6). */
export const ALLOWED_PROVIDER_HOSTS: ReadonlySet<string> = new Set<string>([
  'api-merchant.payos.vn',
  'sandbox.vnpayment.vn',
  'pay.vnpay.vn',
  'test-payment.momo.vn',
  'payment.momo.vn',
  'sb-openapi.zalopay.vn',
  'openapi.zalopay.vn',
  'api.stripe.com',
  'api-m.sandbox.paypal.com',
  'api-m.paypal.com',
]);

export function assertAllowedProviderUrl(urlString: string): URL {
  const parsed = new URL(urlString);
  if (parsed.protocol !== 'https:') {
    throw new Error('SSRF_BLOCKED: Provider endpoints must use HTTPS.');
  }
  if (!ALLOWED_PROVIDER_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`SSRF_BLOCKED: Host "${parsed.hostname}" is not in the official provider allowlist.`);
  }
  return parsed;
}

/** Secret redaction helper for logs, audit records, and API responses. */
export function redactPaymentSecrets<T>(value: T): T {
  const secretKeyPattern = /(secret|api[_-]?key|checksum|private[_-]?key|password|token|signature|hash|key1|key2|pan|cvv|card[_-]?number|idempotencyKey)/i;
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (/^[A-Za-z0-9\-_]{24,}$/.test(value) && value.includes('sk_')) {
      return '[REDACTED]' as unknown as T;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactPaymentSecrets(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = secretKeyPattern.test(k) ? '[REDACTED]' : redactPaymentSecrets(v);
    }
    return out as T;
  }
  return value;
}

function hasEnv(key: string): boolean {
  const raw = (process.env[key] || '').trim();
  if (!raw) return false;
  const upper = raw.toUpperCase();
  return !(upper === 'REPLACE_ME' || upper === 'YOUR_KEY_HERE' || upper.includes('PLACEHOLDER'));
}

export interface MerchantCredentialsConfig {
  merchantAccountId: string;
  environment: PaymentEnvironmentMode;
  merchantAccountNumber?: string | null;
  bankBin?: string | null;
  accountName?: string | null;
  clientId?: string;
  apiKey?: string;
  checksumKey?: string;
}

export interface CreateProviderPaymentRequest {
  paymentIntentId: string;
  providerOrderCode: number; // strictly unique persisted integer orderCode for payOS
  merchantReference: string;
  amount: number; // integer minor units
  currency: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  environment: PaymentEnvironmentMode;
  merchantAccountId: string;
  expiresAtIso?: string;
  approvedBankAccount?: {
    bankBin: string;
    accountNumber: string;
    accountName: string;
  } | null;
  timeoutMs?: number;
}

export interface CreateProviderPaymentResult {
  accepted: boolean;
  providerId: PaymentProviderId;
  providerReference: string | null;
  providerOrderCode: number | null;
  providerPaymentLinkId: string | null;
  checkoutUrl: string | null;
  qrPayload: string | null;
  verificationLevel: 'NONE' | 'MOCK_VERIFIED' | 'SANDBOX_VERIFIED' | 'LIVE_VERIFIED';
  instructionNote: string;
  status: 'PENDING' | 'NOT_CONFIGURED' | 'DISABLED' | 'FAILED';
  retryable?: boolean;
  uncertain?: boolean;
}

export interface QueryProviderPaymentResult {
  found: boolean;
  providerId: PaymentProviderId;
  providerOrderCode: number | null;
  providerPaymentLinkId: string | null;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED' | 'NOT_FOUND' | 'UNSUPPORTED' | 'ERROR';
  amountPaid?: number;
  amountRemaining?: number;
  currency?: string;
  checkoutUrl?: string | null;
  rawCode?: string;
}

export interface CancelProviderPaymentResult {
  cancelled: boolean;
  providerId: PaymentProviderId;
  providerOrderCode: number | null;
  reason?: string;
}

export interface VerifyProviderWebhookInput {
  rawBody: string | Buffer;
  payload: Record<string, unknown>;
  signature: string;
  expectedMerchantAccountNumber?: string | null;
  expectedEnvironment: PaymentEnvironmentMode;
  checksumKeyOverride?: string;
}

export interface VerifyProviderWebhookResult {
  valid: boolean;
  code:
    | 'OK'
    | 'PROVIDER_NOT_CONFIGURED'
    | 'UNSUPPORTED_WEBHOOK'
    | 'INVALID_SIGNATURE'
    | 'MERCHANT_MISMATCH'
    | 'INVALID_PAYLOAD';
  isVerificationProbe?: boolean;
  providerOrderCode?: number;
  providerPaymentLinkId?: string;
  providerTransactionReference?: string;
  merchantAccountNumber?: string;
  merchantReference?: string;
  providerReference?: string;
  amount?: number;
  currency?: string;
  paid?: boolean;
  signedStatusCode?: string;
  reason?: string;
}

export interface PaymentProviderAdapter {
  readonly providerId: PaymentProviderId;
  readonly capabilities: ProviderCapabilities;
  getStatus(): ProviderStatus;
  getSafeDescriptor(): {
    providerId: PaymentProviderId;
    displayName: string;
    priority: string;
    adapterStatus: string;
    status: ProviderStatus;
    officialDocsUrl: string;
    requiredEnvKeys: readonly string[];
    configuredEnvKeys: readonly string[];
    missingEnvKeys: readonly string[];
    capabilities: ProviderCapabilities;
    merchantNotesVi: string;
    feeNoteVi: string;
  };
  createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult>;
  queryPayment(orderCode: number, environment: PaymentEnvironmentMode): Promise<QueryProviderPaymentResult>;
  cancelPayment(orderCode: number, environment: PaymentEnvironmentMode, reason?: string): Promise<CancelProviderPaymentResult>;
  verifyWebhook(input: VerifyProviderWebhookInput): VerifyProviderWebhookResult;
}

/**
 * Canonical payOS v2 HMAC-SHA256 data serialization per official payOS docs:
 * Sort top-level keys alphabetically, serialize arrays/objects deterministically, join as `k=v&...`,
 * and compute HMAC-SHA256 with the merchant's Checksum Key.
 */
export function computePayOsSignature(
  data: Record<string, unknown>,
  checksumKey: string
): string {
  const sortedKeys = Object.keys(data).sort();
  const pairs = sortedKeys.map((key) => {
    let val = data[key];
    if (val === null || val === undefined || val === 'undefined' || val === 'null') {
      val = '';
    } else if (Array.isArray(val)) {
      val = JSON.stringify(
        val.map((item) => {
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            const sortedItem: Record<string, unknown> = {};
            for (const ik of Object.keys(item as Record<string, unknown>).sort()) {
              sortedItem[ik] = (item as Record<string, unknown>)[ik];
            }
            return sortedItem;
          }
          return item;
        })
      );
    } else if (typeof val === 'object') {
      const sortedObj: Record<string, unknown> = {};
      for (const ik of Object.keys(val as Record<string, unknown>).sort()) {
        sortedObj[ik] = (val as Record<string, unknown>)[ik];
      }
      val = JSON.stringify(sortedObj);
    }
    return `${key}=${String(val)}`;
  });
  return crypto.createHmac('sha256', checksumKey).update(pairs.join('&'), 'utf8').digest('hex');
}

function buildBaseDescriptor(providerId: PaymentProviderId, status: ProviderStatus) {
  const desc = PAYMENT_PROVIDER_MAP[providerId];
  const configuredEnvKeys = desc.requiredEnvKeys.filter((k) => hasEnv(k));
  const missingEnvKeys = desc.requiredEnvKeys.filter((k) => !hasEnv(k));
  return {
    providerId: desc.providerId,
    displayName: desc.displayName,
    priority: desc.priority,
    adapterStatus: desc.adapterStatus,
    status,
    officialDocsUrl: desc.officialDocsUrl,
    requiredEnvKeys: desc.requiredEnvKeys,
    configuredEnvKeys,
    missingEnvKeys,
    capabilities: desc.capabilities,
    merchantNotesVi: desc.merchantNotesVi,
    feeNoteVi: desc.feeNoteVi,
  };
}

/**
 * Presence of env vars sets CONFIGURED_NOT_VERIFIED only — NEVER LIVE_VERIFIED or SANDBOX_VERIFIED.
 * Live PayOS additionally requires a valid PAYOS_MERCHANT_ACCOUNT_NUMBER (no unsafe fallback).
 */
function resolveEnvOnlyStatus(providerId: PaymentProviderId): ProviderStatus {
  const desc = PAYMENT_PROVIDER_MAP[providerId];
  if (desc.adapterStatus === 'SCAFFOLDED_DISABLED') {
    const allSet = desc.requiredEnvKeys.length > 0 && desc.requiredEnvKeys.every(hasEnv);
    return allSet ? 'CONFIGURED_NOT_VERIFIED' : 'DISABLED';
  }
  if (providerId === 'PAYOS') {
    const hasAllKeys = desc.requiredEnvKeys.every(hasEnv);
    if (!hasAllKeys || !isValidPayOsMerchantAccountNumber(process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER)) {
      return 'NOT_CONFIGURED';
    }
    return 'CONFIGURED_NOT_VERIFIED';
  }
  if (desc.requiredEnvKeys.length === 0) return 'CONFIGURED_NOT_VERIFIED';
  return desc.requiredEnvKeys.every(hasEnv) ? 'CONFIGURED_NOT_VERIFIED' : 'NOT_CONFIGURED';
}

/**
 * Strict checkout eligibility filter (V3.9.7 §12):
 * CONFIGURED alone is NOT enough — must satisfy feature flags, implementation state,
 * currency, environment isolation, AND (for live external gateways) a valid persisted
 * ProviderVerificationRecord matching the current configuration version.
 * Enforced identically by both checkout eligibility endpoint and createServerPaymentIntent.
 */
export function isMethodEligibleForCheckout(params: {
  providerId: PaymentProviderId;
  status: ProviderStatus;
  currency: string;
  environment: PaymentEnvironmentMode;
  flags: PaymentFeatureFlags;
  hasApprovedBankAccount?: boolean;
  providerVerificationValid?: boolean;
  requiresPersistedVerification?: boolean;
}): boolean {
  const desc = PAYMENT_PROVIDER_MAP[params.providerId];
  if (!desc) return false;
  if (desc.adapterStatus === 'SCAFFOLDED_DISABLED') return false;
  if (!desc.capabilities.supportedCurrencies.includes(params.currency.toUpperCase())) return false;

  if (params.environment === 'live') {
    if (!params.flags.PAYMENT_ENABLED || !params.flags.LIVE_PAYMENT_ENABLED) return false;
    if (params.providerId === 'PAYOS') {
      if (params.requiresPersistedVerification !== false) {
        return params.status === 'LIVE_VERIFIED' && params.providerVerificationValid === true;
      }
      return params.status === 'LIVE_VERIFIED';
    }
    if (params.providerId === 'VIETQR' || params.providerId === 'BANK_TRANSFER') {
      return Boolean(params.hasApprovedBankAccount) && params.status !== 'NOT_CONFIGURED';
    }
    if (params.providerId === 'CORPORATE_CREDIT') {
      return params.status === 'LIVE_VERIFIED' || params.status === 'CONFIGURED';
    }
    return params.status === 'LIVE_VERIFIED' && params.providerVerificationValid === true;
  }

  if (params.environment === 'sandbox' || params.environment === 'mock') {
    if (!params.flags.PAYMENT_SANDBOX_ENABLED) return false;
    if (params.providerId === 'VIETQR' || params.providerId === 'BANK_TRANSFER') {
      return Boolean(params.hasApprovedBankAccount);
    }
    return true;
  }

  return false;
}

/**
 * Official payOS v2 Adapter (V3.9.6):
 * - payOS does NOT provide a separate sandbox host (`api-merchant.payos.vn` is production only).
 * - In `mock` / `sandbox` mode, live API calls are STRICTLY BLOCKED (use MockPayOsAdapter).
 * - Webhook verification trusts ONLY signed `data.code === '00'` (never unsigned top-level `success`).
 * - Merchant identity matches signed `data.accountNumber` (NEVER payer's `data.counterAccountNumber`).
 */
export class PayOsAdapter implements PaymentProviderAdapter {
  readonly providerId: PaymentProviderId = 'PAYOS';
  readonly capabilities = PAYMENT_PROVIDER_MAP.PAYOS.capabilities;
  private readonly baseUrl = 'https://api-merchant.payos.vn';

  getStatus(): ProviderStatus {
    return resolveEnvOnlyStatus('PAYOS');
  }

  getSafeDescriptor() {
    return buildBaseDescriptor('PAYOS', this.getStatus());
  }

  async createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult> {
    if (req.environment !== 'live') {
      throw new Error(
        'MOCK_MODE_ONLY: payOS has no official sandbox endpoint; refusing to call api-merchant.payos.vn outside live mode.'
      );
    }
    if (this.getStatus() === 'NOT_CONFIGURED') {
      return {
        accepted: false,
        providerId: 'PAYOS',
        providerReference: null,
        providerOrderCode: req.providerOrderCode,
        providerPaymentLinkId: null,
        checkoutUrl: null,
        qrPayload: null,
        verificationLevel: 'NONE',
        instructionNote:
          'PAYOS credentials (PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, PAYOS_MERCHANT_ACCOUNT_NUMBER) are missing or invalid on the server.',
        status: 'NOT_CONFIGURED',
      };
    }
    const configuredMerchantAcct = (process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER || '').trim();
    if (!isValidPayOsMerchantAccountNumber(configuredMerchantAcct)) {
      throw new Error('MERCHANT_MISMATCH: Invalid or unsafe PAYOS_MERCHANT_ACCOUNT_NUMBER for live payOS request.');
    }
    if (!isValidPayOsMerchantAccountNumber(req.merchantAccountId) || req.merchantAccountId.trim() !== configuredMerchantAcct) {
      throw new Error('MERCHANT_MISMATCH: Request merchantAccountId does not match verified PAYOS_MERCHANT_ACCOUNT_NUMBER.');
    }
    if (req.currency.toUpperCase() !== 'VND') {
      throw new Error('UNSUPPORTED_CURRENCY: payOS supports VND only.');
    }
    if (!Number.isSafeInteger(req.providerOrderCode) || req.providerOrderCode <= 0) {
      throw new Error('INVALID_PROVIDER_ORDER_CODE: payOS requires a positive safe integer orderCode.');
    }

    const endpoint = `${this.baseUrl}/v2/payment-requests`;
    assertAllowedProviderUrl(endpoint);

    const checksumKey = (process.env.PAYOS_CHECKSUM_KEY || '').trim();
    const clientId = (process.env.PAYOS_CLIENT_ID || '').trim();
    const apiKey = (process.env.PAYOS_API_KEY || '').trim();
    const signData: Record<string, unknown> = {
      amount: req.amount,
      cancelUrl: req.cancelUrl,
      description: req.description.slice(0, 25),
      orderCode: req.providerOrderCode,
      returnUrl: req.returnUrl,
    };
    const signature = computePayOsSignature(signData, checksumKey);
    const body = JSON.stringify({ ...signData, signature });

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': clientId,
          'x-api-key': apiKey,
        },
        body,
        signal: AbortSignal.timeout(req.timeoutMs ?? 10_000),
      });

      const json = (await response.json().catch(() => null)) as {
        code?: string;
        desc?: string;
        data?: { paymentLinkId?: string; checkoutUrl?: string; qrCode?: string; orderCode?: number };
      } | null;

      if (!response.ok || !json || json.code !== '00' || !json.data) {
        const retryable = response.status >= 500 || response.status === 429;
        return {
          accepted: false,
          providerId: 'PAYOS',
          providerReference: null,
          providerOrderCode: req.providerOrderCode,
          providerPaymentLinkId: null,
          checkoutUrl: null,
          qrPayload: null,
          verificationLevel: 'NONE',
          instructionNote: `PAYOS_API_ERROR: ${json?.desc || response.statusText || 'Invalid response'}`,
          status: 'FAILED',
          retryable,
          uncertain: response.status >= 500,
        };
      }

      const linkId = json.data.paymentLinkId || null;
      return {
        accepted: true,
        providerId: 'PAYOS',
        providerReference: linkId || String(req.providerOrderCode),
        providerOrderCode: req.providerOrderCode,
        providerPaymentLinkId: linkId,
        checkoutUrl: json.data.checkoutUrl || null,
        qrPayload: json.data.qrCode || null,
        verificationLevel: 'NONE',
        instructionNote: 'Thanh toán qua payOS chỉ được xác nhận qua webhook đã ký hợp lệ.',
        status: 'PENDING',
      };
    } catch (err) {
      // Network timeout or connection drop: outcome on payOS side is UNCERTAIN — MUST query before retry!
      return {
        accepted: false,
        providerId: 'PAYOS',
        providerReference: null,
        providerOrderCode: req.providerOrderCode,
        providerPaymentLinkId: null,
        checkoutUrl: null,
        qrPayload: null,
        verificationLevel: 'NONE',
        instructionNote: `PAYOS_NETWORK_ERROR: ${err instanceof Error ? err.message : 'Request timeout'}`,
        status: 'FAILED',
        retryable: true,
        uncertain: true,
      };
    }
  }

  async queryPayment(orderCode: number, environment: PaymentEnvironmentMode): Promise<QueryProviderPaymentResult> {
    if (environment !== 'live') {
      throw new Error('MOCK_MODE_ONLY: Cannot query live payOS API outside live mode.');
    }
    if (this.getStatus() === 'NOT_CONFIGURED') {
      return {
        found: false,
        providerId: 'PAYOS',
        providerOrderCode: orderCode,
        providerPaymentLinkId: null,
        status: 'ERROR',
        rawCode: 'NOT_CONFIGURED',
      };
    }
    const endpoint = `${this.baseUrl}/v2/payment-requests/${encodeURIComponent(String(orderCode))}`;
    assertAllowedProviderUrl(endpoint);
    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'x-client-id': (process.env.PAYOS_CLIENT_ID || '').trim(),
          'x-api-key': (process.env.PAYOS_API_KEY || '').trim(),
        },
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await response.json().catch(() => null)) as {
        code?: string;
        data?: { id?: string; status?: string; amountPaid?: number; amountRemaining?: number };
      } | null;
      if (response.status === 404 || json?.code === '101') {
        return {
          found: false,
          providerId: 'PAYOS',
          providerOrderCode: orderCode,
          providerPaymentLinkId: null,
          status: 'NOT_FOUND',
          rawCode: json?.code || '404',
        };
      }
      if (!response.ok || !json?.data) {
        return {
          found: false,
          providerId: 'PAYOS',
          providerOrderCode: orderCode,
          providerPaymentLinkId: null,
          status: 'ERROR',
          rawCode: json?.code || String(response.status),
        };
      }
      const st = String(json.data.status || '').toUpperCase();
      const mapped =
        st === 'PAID'
          ? 'PAID'
          : st === 'CANCELLED'
            ? 'CANCELLED'
            : st === 'EXPIRED'
              ? 'EXPIRED'
              : 'PENDING';
      return {
        found: true,
        providerId: 'PAYOS',
        providerOrderCode: orderCode,
        providerPaymentLinkId: json.data.id || null,
        status: mapped,
        amountPaid: typeof json.data.amountPaid === 'number' ? json.data.amountPaid : undefined,
        amountRemaining: typeof json.data.amountRemaining === 'number' ? json.data.amountRemaining : undefined,
        currency: 'VND',
        rawCode: json.code,
      };
    } catch {
      return {
        found: false,
        providerId: 'PAYOS',
        providerOrderCode: orderCode,
        providerPaymentLinkId: null,
        status: 'ERROR',
        rawCode: 'NETWORK_ERROR',
      };
    }
  }

  async cancelPayment(
    orderCode: number,
    environment: PaymentEnvironmentMode,
    reason = 'Customer cancelled payment'
  ): Promise<CancelProviderPaymentResult> {
    if (environment !== 'live') {
      throw new Error('MOCK_MODE_ONLY: Cannot cancel live payOS link outside live mode.');
    }
    if (this.getStatus() === 'NOT_CONFIGURED') {
      return { cancelled: false, providerId: 'PAYOS', providerOrderCode: orderCode, reason: 'NOT_CONFIGURED' };
    }
    const endpoint = `${this.baseUrl}/v2/payment-requests/${encodeURIComponent(String(orderCode))}/cancel`;
    assertAllowedProviderUrl(endpoint);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': (process.env.PAYOS_CLIENT_ID || '').trim(),
          'x-api-key': (process.env.PAYOS_API_KEY || '').trim(),
        },
        body: JSON.stringify({ cancellationReason: reason.slice(0, 120) }),
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await response.json().catch(() => null)) as { code?: string; desc?: string } | null;
      return {
        cancelled: response.ok && json?.code === '00',
        providerId: 'PAYOS',
        providerOrderCode: orderCode,
        reason: json?.desc || response.statusText,
      };
    } catch (err) {
      return {
        cancelled: false,
        providerId: 'PAYOS',
        providerOrderCode: orderCode,
        reason: err instanceof Error ? err.message : 'NETWORK_ERROR',
      };
    }
  }

  verifyWebhook(input: VerifyProviderWebhookInput): VerifyProviderWebhookResult {
    const checksumKey = (input.checksumKeyOverride ?? process.env.PAYOS_CHECKSUM_KEY ?? '').trim();
    if (!checksumKey) {
      return { valid: false, code: 'PROVIDER_NOT_CONFIGURED', reason: 'PAYOS_CHECKSUM_KEY not configured.' };
    }
    const data = input.payload?.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { valid: false, code: 'INVALID_PAYLOAD', reason: 'Missing payOS webhook data object.' };
    }
    const sig = (input.signature || String(input.payload.signature || '')).trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(sig)) {
      return { valid: false, code: 'INVALID_SIGNATURE', reason: 'Malformed payOS HMAC-SHA256 signature.' };
    }
    const dataRecord = data as Record<string, unknown>;
    const expected = computePayOsSignature(dataRecord, checksumKey).toLowerCase();
    const actualBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return { valid: false, code: 'INVALID_SIGNATURE', reason: 'payOS webhook signature mismatch.' };
    }

    // Merchant identity MUST match signed `data.accountNumber` (recipient merchant account),
    // NEVER `data.counterAccountNumber` (which is the payer's bank account!).
    // In LIVE mode, missing or unsafe expectedMerchantAccountNumber MUST fail closed.
    const signedMerchantAccount = dataRecord.accountNumber ? String(dataRecord.accountNumber).trim() : '';
    const expectedAcct = (input.expectedMerchantAccountNumber || '').trim();
    if (input.expectedEnvironment === 'live') {
      if (!isValidPayOsMerchantAccountNumber(expectedAcct)) {
        return {
          valid: false,
          code: 'MERCHANT_MISMATCH',
          reason: 'Live payOS webhook verification requires a valid PAYOS_MERCHANT_ACCOUNT_NUMBER (no fallback allowed).',
        };
      }
      if (!signedMerchantAccount || signedMerchantAccount !== expectedAcct) {
        return {
          valid: false,
          code: 'MERCHANT_MISMATCH',
          reason: 'Signed merchant receiving accountNumber does not match expected PAYOS_MERCHANT_ACCOUNT_NUMBER.',
        };
      }
    } else if (expectedAcct) {
      if (!signedMerchantAccount || signedMerchantAccount !== expectedAcct) {
        return {
          valid: false,
          code: 'MERCHANT_MISMATCH',
          reason: 'Signed merchant receiving accountNumber does not match expected merchant account.',
        };
      }
    }

    const orderCode =
      typeof dataRecord.orderCode === 'number'
        ? dataRecord.orderCode
        : Number(dataRecord.orderCode);
    const amount = typeof dataRecord.amount === 'number' ? dataRecord.amount : Number(dataRecord.amount);
    const currency = typeof dataRecord.currency === 'string' ? dataRecord.currency.toUpperCase() : '';
    const paymentLinkId = dataRecord.paymentLinkId ? String(dataRecord.paymentLinkId).trim() : '';
    const txRef = dataRecord.reference ? String(dataRecord.reference).trim() : '';
    const signedCode = dataRecord.code !== undefined ? String(dataRecord.code).trim() : '';
    const description = dataRecord.description !== undefined ? String(dataRecord.description).trim() : '';

    if (!Number.isSafeInteger(orderCode) || orderCode <= 0 || !Number.isSafeInteger(amount) || amount <= 0) {
      return { valid: false, code: 'INVALID_PAYLOAD', reason: 'Invalid signed amount or orderCode in payOS webhook.' };
    }
    if (!currency) {
      return { valid: false, code: 'INVALID_PAYLOAD', reason: 'Missing signed currency in payOS webhook.' };
    }

    // Official payOS registration verification probe (signature valid, sample orderCode 123 / VQRIO123)
    const isVerificationProbe = orderCode === 123 && description === 'VQRIO123';

    // CRITICAL: Derive payment confirmation STRICTLY from signed `data.code === '00'`,
    // NEVER from unsigned top-level `payload.success` or `payload.code`.
    const paid = signedCode === '00' && !isVerificationProbe;

    return {
      valid: true,
      code: 'OK',
      isVerificationProbe,
      providerOrderCode: orderCode,
      providerPaymentLinkId: paymentLinkId || undefined,
      providerTransactionReference: txRef || undefined,
      merchantAccountNumber: signedMerchantAccount || undefined,
      merchantReference: String(orderCode),
      providerReference: paymentLinkId || txRef || String(orderCode),
      amount,
      currency,
      paid,
      signedStatusCode: signedCode,
    };
  }
}

/**
 * Deterministic Local Mock payOS Adapter for `mock` / `sandbox` testing (V3.9.6 §04).
 * Never calls any external live API. All results explicitly carry `MOCK_VERIFIED`.
 */
export class MockPayOsAdapter implements PaymentProviderAdapter {
  readonly providerId: PaymentProviderId = 'PAYOS';
  readonly capabilities = PAYMENT_PROVIDER_MAP.PAYOS.capabilities;
  private readonly store = new Map<number, { status: 'PENDING' | 'PAID' | 'CANCELLED'; amount: number; linkId: string }>();

  getStatus(): ProviderStatus {
    return 'SANDBOX_VERIFIED';
  }

  getSafeDescriptor() {
    return buildBaseDescriptor('PAYOS', this.getStatus());
  }

  async createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult> {
    if (req.environment === 'live') {
      throw new Error('LIVE_FORBIDDEN_IN_MOCK_ADAPTER');
    }
    const existing = this.store.get(req.providerOrderCode);
    if (existing) {
      return {
        accepted: true,
        providerId: 'PAYOS',
        providerReference: existing.linkId,
        providerOrderCode: req.providerOrderCode,
        providerPaymentLinkId: existing.linkId,
        checkoutUrl: `/payment/pending?ref=${encodeURIComponent(req.merchantReference)}&mock=1`,
        qrPayload: null,
        verificationLevel: 'MOCK_VERIFIED',
        instructionNote: 'MOCK_VERIFIED: Local test payment link (no external payOS API called).',
        status: 'PENDING',
      };
    }
    const linkId = `mock_plink_${crypto.createHash('sha256').update(String(req.providerOrderCode)).digest('hex').slice(0, 16)}`;
    this.store.set(req.providerOrderCode, { status: 'PENDING', amount: req.amount, linkId });
    return {
      accepted: true,
      providerId: 'PAYOS',
      providerReference: linkId,
      providerOrderCode: req.providerOrderCode,
      providerPaymentLinkId: linkId,
      checkoutUrl: `/payment/pending?ref=${encodeURIComponent(req.merchantReference)}&mock=1`,
      qrPayload: null,
      verificationLevel: 'MOCK_VERIFIED',
      instructionNote: 'MOCK_VERIFIED: Local test payment link (no external payOS API called).',
      status: 'PENDING',
    };
  }

  async queryPayment(orderCode: number): Promise<QueryProviderPaymentResult> {
    const rec = this.store.get(orderCode);
    if (!rec) {
      return { found: false, providerId: 'PAYOS', providerOrderCode: orderCode, providerPaymentLinkId: null, status: 'NOT_FOUND' };
    }
    return {
      found: true,
      providerId: 'PAYOS',
      providerOrderCode: orderCode,
      providerPaymentLinkId: rec.linkId,
      status: rec.status,
      amountPaid: rec.status === 'PAID' ? rec.amount : 0,
      amountRemaining: rec.status === 'PAID' ? 0 : rec.amount,
      currency: 'VND',
    };
  }

  async cancelPayment(orderCode: number): Promise<CancelProviderPaymentResult> {
    const rec = this.store.get(orderCode);
    if (!rec) return { cancelled: false, providerId: 'PAYOS', providerOrderCode: orderCode, reason: 'NOT_FOUND' };
    rec.status = 'CANCELLED';
    return { cancelled: true, providerId: 'PAYOS', providerOrderCode: orderCode };
  }

  verifyWebhook(input: VerifyProviderWebhookInput): VerifyProviderWebhookResult {
    return new PayOsAdapter().verifyWebhook(input);
  }
}

export class VietQrAdapter implements PaymentProviderAdapter {
  readonly providerId: PaymentProviderId = 'VIETQR';
  readonly capabilities = PAYMENT_PROVIDER_MAP.VIETQR.capabilities;

  getStatus(): ProviderStatus {
    return resolveEnvOnlyStatus('VIETQR');
  }

  getSafeDescriptor() {
    return buildBaseDescriptor('VIETQR', this.getStatus());
  }

  async createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult> {
    if (req.currency.toUpperCase() !== 'VND') {
      throw new Error('UNSUPPORTED_CURRENCY: VietQR supports VND only.');
    }
    // Never leak real bank account details outside live mode unless explicitly approved mock/test bank data
    if (req.environment !== 'live' && !req.approvedBankAccount) {
      return {
        accepted: true,
        providerId: 'VIETQR',
        providerReference: req.merchantReference,
        providerOrderCode: req.providerOrderCode,
        providerPaymentLinkId: null,
        checkoutUrl: null,
        qrPayload: buildVietQrPayload({
          bankBin: '970436',
          accountNumber: '0000000000',
          amountVnd: req.amount,
          reference: req.merchantReference,
          accountName: 'NEXO TEST ONLY',
        }),
        verificationLevel: 'MOCK_VERIFIED',
        instructionNote: 'MOCK_VERIFIED: Mã QR thử nghiệm an toàn (không chứa tài khoản ngân hàng thật).',
        status: 'PENDING',
      };
    }
    const bankBin = req.approvedBankAccount?.bankBin || (process.env.VIETQR_BANK_BIN || '').trim();
    const accountNumber = req.approvedBankAccount?.accountNumber || (process.env.COMPANY_BANK_ACCOUNT || '').trim();
    const accountName = req.approvedBankAccount?.accountName || (process.env.VIETQR_ACCOUNT_NAME || '').trim();
    if (!bankBin || !accountNumber) {
      return {
        accepted: false,
        providerId: 'VIETQR',
        providerReference: null,
        providerOrderCode: req.providerOrderCode,
        providerPaymentLinkId: null,
        checkoutUrl: null,
        qrPayload: null,
        verificationLevel: 'NONE',
        instructionNote: 'Chưa cấu hình tài khoản ngân hàng đã phê duyệt (VIETQR_BANK_BIN / COMPANY_BANK_ACCOUNT).',
        status: 'NOT_CONFIGURED',
      };
    }
    return {
      accepted: true,
      providerId: 'VIETQR',
      providerReference: req.merchantReference,
      providerOrderCode: req.providerOrderCode,
      providerPaymentLinkId: null,
      checkoutUrl: null,
      qrPayload: buildVietQrPayload({
        bankBin,
        accountNumber,
        amountVnd: req.amount,
        reference: req.merchantReference,
        accountName,
      }),
      verificationLevel: 'NONE',
      instructionNote: 'Mã QR chỉ là hướng dẫn chuyển khoản. Bắt buộc đối soát sao kê ngân hàng để xác nhận thanh toán.',
      status: 'PENDING',
    };
  }

  async queryPayment(): Promise<QueryProviderPaymentResult> {
    return { found: false, providerId: 'VIETQR', providerOrderCode: null, providerPaymentLinkId: null, status: 'UNSUPPORTED' };
  }

  async cancelPayment(orderCode: number): Promise<CancelProviderPaymentResult> {
    return { cancelled: false, providerId: 'VIETQR', providerOrderCode: orderCode, reason: 'UNSUPPORTED' };
  }

  verifyWebhook(): VerifyProviderWebhookResult {
    return {
      valid: false,
      code: 'UNSUPPORTED_WEBHOOK',
      reason: 'VietQR static/dynamic transfer QR does not emit verified settlement webhooks.',
    };
  }
}

export class BankTransferAdapter implements PaymentProviderAdapter {
  readonly providerId: PaymentProviderId = 'BANK_TRANSFER';
  readonly capabilities = PAYMENT_PROVIDER_MAP.BANK_TRANSFER.capabilities;

  getStatus(): ProviderStatus {
    return resolveEnvOnlyStatus('BANK_TRANSFER');
  }

  getSafeDescriptor() {
    return buildBaseDescriptor('BANK_TRANSFER', this.getStatus());
  }

  async createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult> {
    if (req.environment === 'live' && this.getStatus() === 'NOT_CONFIGURED' && !req.approvedBankAccount?.accountNumber) {
      return {
        accepted: false,
        providerId: 'BANK_TRANSFER',
        providerReference: null,
        providerOrderCode: req.providerOrderCode,
        providerPaymentLinkId: null,
        checkoutUrl: null,
        qrPayload: null,
        verificationLevel: 'NONE',
        instructionNote: 'Chưa cấu hình tài khoản ngân hàng nhận tiền.',
        status: 'NOT_CONFIGURED',
      };
    }
    return {
      accepted: true,
      providerId: 'BANK_TRANSFER',
      providerReference: req.merchantReference,
      providerOrderCode: req.providerOrderCode,
      providerPaymentLinkId: null,
      checkoutUrl: null,
      qrPayload: null,
      verificationLevel: req.environment === 'live' ? 'NONE' : 'MOCK_VERIFIED',
      instructionNote:
        req.environment === 'live'
          ? 'Vui lòng chuyển khoản đúng mã tham chiếu. Ảnh chụp màn hình KHÔNG được xem là bằng chứng đối soát.'
          : 'MOCK_VERIFIED: Hướng dẫn chuyển khoản thử nghiệm (không hiển thị tài khoản thật).',
      status: 'PENDING',
    };
  }

  async queryPayment(): Promise<QueryProviderPaymentResult> {
    return { found: false, providerId: 'BANK_TRANSFER', providerOrderCode: null, providerPaymentLinkId: null, status: 'UNSUPPORTED' };
  }

  async cancelPayment(orderCode: number): Promise<CancelProviderPaymentResult> {
    return { cancelled: true, providerId: 'BANK_TRANSFER', providerOrderCode: orderCode, reason: 'LOCAL_CANCEL_ONLY' };
  }

  verifyWebhook(): VerifyProviderWebhookResult {
    return {
      valid: false,
      code: 'UNSUPPORTED_WEBHOOK',
      reason: 'Manual bank transfer requires authorized reconciliation, not webhook verification.',
    };
  }
}

export class CorporateCreditAdapter implements PaymentProviderAdapter {
  readonly providerId: PaymentProviderId = 'CORPORATE_CREDIT';
  readonly capabilities = PAYMENT_PROVIDER_MAP.CORPORATE_CREDIT.capabilities;

  getStatus(): ProviderStatus {
    return 'CONFIGURED';
  }

  getSafeDescriptor() {
    return buildBaseDescriptor('CORPORATE_CREDIT', this.getStatus());
  }

  async createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult> {
    return {
      accepted: true,
      providerId: 'CORPORATE_CREDIT',
      providerReference: req.merchantReference,
      providerOrderCode: req.providerOrderCode,
      providerPaymentLinkId: null,
      checkoutUrl: null,
      qrPayload: null,
      verificationLevel: req.environment === 'live' ? 'NONE' : 'MOCK_VERIFIED',
      instructionNote: 'Yêu cầu sử dụng hạn mức công nợ doanh nghiệp sẽ được kiểm tra và phê duyệt bởi bộ phận Tài chính.',
      status: 'PENDING',
    };
  }

  async queryPayment(): Promise<QueryProviderPaymentResult> {
    return { found: false, providerId: 'CORPORATE_CREDIT', providerOrderCode: null, providerPaymentLinkId: null, status: 'UNSUPPORTED' };
  }

  async cancelPayment(orderCode: number): Promise<CancelProviderPaymentResult> {
    return { cancelled: true, providerId: 'CORPORATE_CREDIT', providerOrderCode: orderCode, reason: 'LOCAL_CANCEL_ONLY' };
  }

  verifyWebhook(): VerifyProviderWebhookResult {
    return {
      valid: false,
      code: 'UNSUPPORTED_WEBHOOK',
      reason: 'Corporate credit does not use external provider webhooks.',
    };
  }
}

class ScaffoldedDisabledAdapter implements PaymentProviderAdapter {
  readonly capabilities: ProviderCapabilities;
  constructor(readonly providerId: PaymentProviderId) {
    this.capabilities = PAYMENT_PROVIDER_MAP[providerId].capabilities;
  }

  getStatus(): ProviderStatus {
    return 'DISABLED';
  }

  getSafeDescriptor() {
    return buildBaseDescriptor(this.providerId, this.getStatus());
  }

  async createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult> {
    return {
      accepted: false,
      providerId: this.providerId,
      providerReference: null,
      providerOrderCode: req.providerOrderCode,
      providerPaymentLinkId: null,
      checkoutUrl: null,
      qrPayload: null,
      verificationLevel: 'NONE',
      instructionNote: `Adapter ${this.providerId} đang ở trạng thái scaffold disabled chờ đăng ký merchant và phê duyệt.`,
      status: 'DISABLED',
    };
  }

  async queryPayment(): Promise<QueryProviderPaymentResult> {
    return { found: false, providerId: this.providerId, providerOrderCode: null, providerPaymentLinkId: null, status: 'UNSUPPORTED' };
  }

  async cancelPayment(orderCode: number): Promise<CancelProviderPaymentResult> {
    return { cancelled: false, providerId: this.providerId, providerOrderCode: orderCode, reason: 'DISABLED' };
  }

  verifyWebhook(): VerifyProviderWebhookResult {
    return {
      valid: false,
      code: 'UNSUPPORTED_WEBHOOK',
      reason: `Adapter ${this.providerId} is disabled pending merchant onboarding and official webhook verification.`,
    };
  }
}

export const PAYMENT_PROVIDER_ADAPTERS: Record<PaymentProviderId, PaymentProviderAdapter> = {
  PAYOS: new PayOsAdapter(),
  VIETQR: new VietQrAdapter(),
  BANK_TRANSFER: new BankTransferAdapter(),
  CORPORATE_CREDIT: new CorporateCreditAdapter(),
  VNPAY: new ScaffoldedDisabledAdapter('VNPAY'),
  MOMO: new ScaffoldedDisabledAdapter('MOMO'),
  ZALOPAY: new ScaffoldedDisabledAdapter('ZALOPAY'),
  STRIPE: new ScaffoldedDisabledAdapter('STRIPE'),
  PAYPAL: new ScaffoldedDisabledAdapter('PAYPAL'),
};

export function listSafeProviderDescriptors() {
  return PAYMENT_PROVIDER_DESCRIPTORS.map((d) => PAYMENT_PROVIDER_ADAPTERS[d.providerId].getSafeDescriptor());
}

export function getPaymentProviderAdapter(
  providerId: string,
  environment: PaymentEnvironmentMode = 'live'
): PaymentProviderAdapter {
  const normalized = (providerId || '').trim().toUpperCase() as PaymentProviderId;
  if (normalized === 'PAYOS' && environment !== 'live') {
    return new MockPayOsAdapter();
  }
  const adapter = PAYMENT_PROVIDER_ADAPTERS[normalized];
  if (!adapter) {
    throw new Error(`INVALID_PROVIDER: Unknown payment provider "${providerId}".`);
  }
  return adapter;
}
