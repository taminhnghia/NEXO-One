import crypto from 'node:crypto';
import {
  buildVietQrPayload,
  PAYMENT_PROVIDER_DESCRIPTORS,
  PAYMENT_PROVIDER_MAP,
  type PaymentEnvironmentMode,
  type PaymentProviderId,
  type ProviderCapabilities,
  type ProviderStatus,
} from '../../src/data/paymentCore.js';

/** Strict SSRF allowlist for outbound official provider API hosts (V3.9.5 §24). */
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
  const secretKeyPattern = /(secret|api[_-]?key|checksum|private[_-]?key|password|token|signature|hash|key1|key2|pan|cvv|card[_-]?number)/i;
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

export interface CreateProviderPaymentRequest {
  paymentIntentId: string;
  orderCode: number; // payOS requires integer orderCode
  merchantReference: string;
  amount: number; // integer minor units
  currency: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  environment: PaymentEnvironmentMode;
  expiresAtIso?: string;
  approvedBankAccount?: {
    bankBin: string;
    accountNumber: string;
    accountName: string;
  } | null;
}

export interface CreateProviderPaymentResult {
  accepted: boolean;
  providerId: PaymentProviderId;
  providerReference: string | null;
  checkoutUrl: string | null;
  qrPayload: string | null;
  instructionNote: string;
  status: 'PENDING' | 'NOT_CONFIGURED' | 'DISABLED';
}

export interface VerifyProviderWebhookInput {
  rawBody: string | Buffer;
  payload: Record<string, unknown>;
  signature: string;
  expectedMerchantId?: string | null;
  environment: PaymentEnvironmentMode;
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
  merchantReference?: string;
  providerReference?: string;
  amount?: number;
  currency?: string;
  paid?: boolean;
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
  verifyWebhook(input: VerifyProviderWebhookInput): VerifyProviderWebhookResult;
}

/**
 * Canonical payOS v2 HMAC-SHA256 data serialization per official payOS docs:
 * Sort top-level keys alphabetically, encode arrays/objects cleanly, join as `k=v&...`, HMAC-SHA256 with PAYOS_CHECKSUM_KEY.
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
      val = JSON.stringify(val);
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
 * NOTE: Never marks a provider LIVE_VERIFIED merely because env vars exist!
 * Presence of required env vars yields CONFIGURED only.
 */
function resolveEnvOnlyStatus(providerId: PaymentProviderId): ProviderStatus {
  const desc = PAYMENT_PROVIDER_MAP[providerId];
  if (desc.adapterStatus === 'SCAFFOLDED_DISABLED') {
    const allSet = desc.requiredEnvKeys.length > 0 && desc.requiredEnvKeys.every(hasEnv);
    return allSet ? 'CONFIGURED' : 'DISABLED';
  }
  if (desc.requiredEnvKeys.length === 0) return 'CONFIGURED';
  return desc.requiredEnvKeys.every(hasEnv) ? 'CONFIGURED' : 'NOT_CONFIGURED';
}

export class PayOsAdapter implements PaymentProviderAdapter {
  readonly providerId: PaymentProviderId = 'PAYOS';
  readonly capabilities = PAYMENT_PROVIDER_MAP.PAYOS.capabilities;

  getStatus(): ProviderStatus {
    return resolveEnvOnlyStatus('PAYOS');
  }

  getSafeDescriptor() {
    return buildBaseDescriptor('PAYOS', this.getStatus());
  }

  async createPayment(req: CreateProviderPaymentRequest): Promise<CreateProviderPaymentResult> {
    if (this.getStatus() === 'NOT_CONFIGURED') {
      return {
        accepted: false,
        providerId: 'PAYOS',
        providerReference: null,
        checkoutUrl: null,
        qrPayload: null,
        instructionNote: 'PAYOS credentials (PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY) are not configured on the server.',
        status: 'NOT_CONFIGURED',
      };
    }
    if (req.currency.toUpperCase() !== 'VND') {
      throw new Error('UNSUPPORTED_CURRENCY: payOS supports VND only.');
    }
    // Validate official payOS endpoint against SSRF allowlist before any network call
    assertAllowedProviderUrl('https://api-merchant.payos.vn/v2/payment-requests');
    const checksumKey = (process.env.PAYOS_CHECKSUM_KEY || '').trim();
    const clientId = (process.env.PAYOS_CLIENT_ID || '').trim();
    const apiKey = (process.env.PAYOS_API_KEY || '').trim();
    const signData: Record<string, unknown> = {
      amount: req.amount,
      cancelUrl: req.cancelUrl,
      description: req.description.slice(0, 25),
      orderCode: req.orderCode,
      returnUrl: req.returnUrl,
    };
    const signature = computePayOsSignature(signData, checksumKey);
    const body = JSON.stringify({ ...signData, signature });

    const response = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': clientId,
        'x-api-key': apiKey,
      },
      body,
    });
    const json = (await response.json()) as {
      code?: string;
      desc?: string;
      data?: { paymentLinkId?: string; checkoutUrl?: string; qrCode?: string };
    };
    if (!response.ok || json.code !== '00' || !json.data) {
      throw new Error(`PAYOS_API_ERROR: ${json.desc || response.statusText}`);
    }
    return {
      accepted: true,
      providerId: 'PAYOS',
      providerReference: json.data.paymentLinkId || String(req.orderCode),
      checkoutUrl: json.data.checkoutUrl || null,
      qrPayload: json.data.qrCode || null,
      instructionNote: 'Thanh toán qua payOS chỉ được xác nhận qua webhook đã ký hợp lệ.',
      status: 'PENDING',
    };
  }

  verifyWebhook(input: VerifyProviderWebhookInput): VerifyProviderWebhookResult {
    const checksumKey = (process.env.PAYOS_CHECKSUM_KEY || '').trim();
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
    if (input.expectedMerchantId && dataRecord.counterAccountNumber && String(dataRecord.counterAccountNumber) !== input.expectedMerchantId) {
      return { valid: false, code: 'MERCHANT_MISMATCH', reason: 'Webhook merchant/account mismatch.' };
    }
    const amount = typeof dataRecord.amount === 'number' ? dataRecord.amount : Number(dataRecord.amount);
    const currency = typeof dataRecord.currency === 'string' ? dataRecord.currency.toUpperCase() : 'VND';
    const orderCode = dataRecord.orderCode !== undefined ? String(dataRecord.orderCode) : '';
    if (!Number.isSafeInteger(amount) || amount <= 0 || !orderCode) {
      return { valid: false, code: 'INVALID_PAYLOAD', reason: 'Invalid amount or orderCode in payOS webhook.' };
    }
    return {
      valid: true,
      code: 'OK',
      merchantReference: orderCode,
      providerReference: String(dataRecord.paymentLinkId || dataRecord.reference || orderCode),
      amount,
      currency,
      paid: input.payload.code === '00' && input.payload.success === true,
    };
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
    const bankBin = req.approvedBankAccount?.bankBin || (process.env.VIETQR_BANK_BIN || '').trim();
    const accountNumber = req.approvedBankAccount?.accountNumber || (process.env.COMPANY_BANK_ACCOUNT || '').trim();
    const accountName = req.approvedBankAccount?.accountName || (process.env.VIETQR_ACCOUNT_NAME || '').trim();
    if (!bankBin || !accountNumber) {
      return {
        accepted: false,
        providerId: 'VIETQR',
        providerReference: null,
        checkoutUrl: null,
        qrPayload: null,
        instructionNote: 'Chưa cấu hình tài khoản ngân hàng đã phê duyệt (VIETQR_BANK_BIN / COMPANY_BANK_ACCOUNT).',
        status: 'NOT_CONFIGURED',
      };
    }
    const qrPayload = buildVietQrPayload({
      bankBin,
      accountNumber,
      amountVnd: req.amount,
      reference: req.merchantReference,
      accountName,
    });
    return {
      accepted: true,
      providerId: 'VIETQR',
      providerReference: req.merchantReference,
      checkoutUrl: null,
      qrPayload,
      instructionNote: 'Mã QR chỉ là hướng dẫn chuyển khoản. Bắt buộc đối soát sao kê ngân hàng để xác nhận thanh toán.',
      status: 'PENDING',
    };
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
    if (this.getStatus() === 'NOT_CONFIGURED' && !req.approvedBankAccount?.accountNumber) {
      return {
        accepted: false,
        providerId: 'BANK_TRANSFER',
        providerReference: null,
        checkoutUrl: null,
        qrPayload: null,
        instructionNote: 'Chưa cấu hình tài khoản ngân hàng nhận tiền.',
        status: 'NOT_CONFIGURED',
      };
    }
    return {
      accepted: true,
      providerId: 'BANK_TRANSFER',
      providerReference: req.merchantReference,
      checkoutUrl: null,
      qrPayload: null,
      instructionNote: 'Vui lòng chuyển khoản đúng mã tham chiếu. Ảnh chụp màn hình KHÔNG được xem là bằng chứng đối soát.',
      status: 'PENDING',
    };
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
      checkoutUrl: null,
      qrPayload: null,
      instructionNote: 'Yêu cầu sử dụng hạn mức công nợ doanh nghiệp sẽ được kiểm tra và phê duyệt bởi bộ phận Tài chính.',
      status: 'PENDING',
    };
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

  async createPayment(): Promise<CreateProviderPaymentResult> {
    return {
      accepted: false,
      providerId: this.providerId,
      providerReference: null,
      checkoutUrl: null,
      qrPayload: null,
      instructionNote: `Adapter ${this.providerId} đang ở trạng thái scaffold disabled chờ đăng ký merchant và phê duyệt.`,
      status: 'DISABLED',
    };
  }

  verifyWebhook(): VerifyProviderWebhookResult {
    return {
      valid: false,
      code: 'PROVIDER_NOT_CONFIGURED',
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

export function getPaymentProviderAdapter(providerId: string): PaymentProviderAdapter {
  const normalized = (providerId || '').trim().toUpperCase() as PaymentProviderId;
  const adapter = PAYMENT_PROVIDER_ADAPTERS[normalized];
  if (!adapter) {
    throw new Error(`INVALID_PROVIDER: Unknown payment provider "${providerId}".`);
  }
  return adapter;
}
