/**
 * NEXO ONE V3.9.8 — Unified Payment, Finance, Billing & Reconciliation Core Contract
 *
 * ZERO secrets in this module. Safe to import from both client and server.
 * All defaults are FAIL-CLOSED for Pre-Commercial Production safety.
 */

export const PAYMENT_PLATFORM_VERSION = 'V3.9.8';

export type PaymentProviderId =
  | 'PAYOS'
  | 'VIETQR'
  | 'VNPAY'
  | 'MOMO'
  | 'ZALOPAY'
  | 'STRIPE'
  | 'PAYPAL'
  | 'BANK_TRANSFER'
  | 'CORPORATE_CREDIT';

export type PaymentPriorityTier = 'P0' | 'P1' | 'P2';

export type ProviderStatus =
  | 'NOT_CONFIGURED'
  | 'CONFIGURED'
  | 'CONFIGURED_NOT_VERIFIED'
  | 'SANDBOX_VERIFIED'
  | 'LIVE_VERIFIED'
  | 'DISABLED'
  | 'ERROR';

export type PaymentMasterDataStatus =
  | 'Draft'
  | 'Review'
  | 'Approved'
  | 'Active'
  | 'Suspended'
  | 'Archived';

export type PaymentStatus =
  | 'CREATED'
  | 'PROVIDER_REQUEST_PENDING'
  | 'PROVIDER_REQUEST_PROCESSING'
  | 'PROVIDER_REQUEST_FAILED'
  | 'RECONCILIATION_REQUIRED'
  | 'PENDING'
  | 'PROCESSING'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'DISPUTED';

export type BillingObligationType =
  | 'initial_payment'
  | 'deposit'
  | 'milestone'
  | 'remaining_balance'
  | 'renewal'
  | 'approved_invoice'
  | 'approved_partial_payment';

export type FinanceWorkflowMaturity =
  | 'UI_ONLY'
  | 'ENGINE_ONLY'
  | 'API_IMPLEMENTED'
  | 'DATABASE_CONNECTED'
  | 'WORKFLOW_VERIFIED'
  | 'LIVE_VERIFIED'
  | 'BLOCKED';

export type PaymentTermType =
  | 'FULL_PAYMENT'
  | 'DEPOSIT'
  | 'MILESTONE_PAYMENT'
  | 'PARTIAL_PAYMENT'
  | 'RECURRING_BILLING'
  | 'POSTPAID'
  | 'CORPORATE_CREDIT';

export type ReconciliationStatus =
  | 'MATCHED'
  | 'UNMATCHED'
  | 'AMOUNT_MISMATCH'
  | 'DUPLICATE'
  | 'MISSING_REFERENCE'
  | 'UNDERPAID'
  | 'OVERPAID'
  | 'REVIEW_REQUIRED'
  | 'RESOLVED';

export type RefundStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PROCESSING'
  | 'CONFIRMED'
  | 'FAILED';

export type BillingDocumentType =
  | 'PAYMENT_REQUEST'
  | 'PRO_FORMA_INVOICE'
  | 'BILLING_STATEMENT'
  | 'PAYMENT_RECEIPT'
  | 'CREDIT_NOTE'
  | 'DEBIT_NOTE'
  | 'ACCOUNT_STATEMENT';

export type JournalEntryType =
  | 'PAYMENT_RECEIVED'
  | 'PAYMENT_ALLOCATED'
  | 'PAYMENT_REVERSED'
  | 'REFUND_REQUESTED'
  | 'REFUND_CONFIRMED'
  | 'PROVIDER_FEE'
  | 'MANUAL_ADJUSTMENT'
  | 'RECEIVABLE_ADJUSTMENT'
  | 'COMMISSION_ACCRUAL'
  | 'COMMISSION_REVERSAL'
  | 'SUPPLIER_PAYABLE';

export type PaymentAutomationEvent =
  | 'PAYMENT_CREATED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_CONFIRMED'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_EXPIRED'
  | 'PARTIAL_PAYMENT_RECEIVED'
  | 'INVOICE_OVERDUE'
  | 'REFUND_REQUESTED'
  | 'REFUND_CONFIRMED'
  | 'RECONCILIATION_REQUIRED'
  | 'SUBSCRIPTION_RENEWAL_DUE';

export type PaymentEnvironmentMode = 'mock' | 'sandbox' | 'live';

/**
 * Canonical financial isolation scope shared across orders, obligations, invoices,
 * payment intents, transactions, allocations, receivables, refunds, journals,
 * reconciliation, commissions, and supplier payables.
 */
export type FinancialScope = 'MOCK' | 'SANDBOX' | 'PILOT' | 'LIVE';

export const VALID_FINANCIAL_SCOPES: ReadonlySet<FinancialScope> = new Set<FinancialScope>([
  'MOCK',
  'SANDBOX',
  'PILOT',
  'LIVE',
]);

export type RefundEvidenceStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'CONSUMED';

export type ReadinessVerificationStatus =
  | 'NOT_CONFIGURED'
  | 'CONFIGURED'
  | 'READ_VERIFIED'
  | 'WRITE_VERIFIED'
  | 'MOCK_VERIFIED'
  | 'LIVE_VERIFIED'
  | 'BLOCKED'
  | 'FAILED';

export interface ProviderVerificationRecord {
  verificationId: string;
  providerId: PaymentProviderId;
  merchantAccountId: string;
  environment: PaymentEnvironmentMode;
  verificationType: 'WEBHOOK' | 'CREATE_LINK' | 'QUERY' | 'SETTLEMENT' | 'END_TO_END';
  verificationStatus: 'VERIFIED' | 'REVOKED' | 'FAILED' | 'INVALIDATED_BY_CONFIG_CHANGE';
  verifiedAt: string;
  verifiedBy: string;
  testReference: string;
  configurationVersion: string;
  revokedAt?: string | null;
  revokedReason?: string | null;
}

export const VALID_OBLIGATION_TYPES: ReadonlySet<BillingObligationType> = new Set<BillingObligationType>([
  'initial_payment',
  'deposit',
  'milestone',
  'remaining_balance',
  'renewal',
  'approved_invoice',
  'approved_partial_payment',
]);

export interface PaymentFeatureFlags {
  PAYMENT_ENABLED: boolean;
  LIVE_PAYMENT_ENABLED: boolean;
  PAYMENT_SANDBOX_ENABLED: boolean;
  AUTO_REFUND_ENABLED: boolean;
  REAL_PAYOUT_ENABLED: boolean;
  AUTO_SETTLEMENT_ENABLED: boolean;
}

export const DEFAULT_PAYMENT_FEATURE_FLAGS: Readonly<PaymentFeatureFlags> = Object.freeze({
  PAYMENT_ENABLED: false,
  LIVE_PAYMENT_ENABLED: false,
  PAYMENT_SANDBOX_ENABLED: false,
  AUTO_REFUND_ENABLED: false,
  REAL_PAYOUT_ENABLED: false,
  AUTO_SETTLEMENT_ENABLED: false,
});

export interface ProviderCapabilities {
  createPayment: boolean;
  queryPaymentStatus: boolean;
  verifyWebhook: boolean;
  cancelPayment: boolean;
  refundPayment: boolean;
  partialRefund: boolean;
  recurringPayment: boolean;
  supportedCurrencies: readonly string[];
  supportedMethods: readonly string[];
  sandboxCapability: boolean;
  reconciliationCapability: boolean;
}

export interface ProviderCatalogDescriptor {
  providerId: PaymentProviderId;
  displayName: string;
  priority: PaymentPriorityTier;
  adapterStatus: 'IMPLEMENTED_OFFICIAL_SPEC' | 'IMPLEMENTED_INTERNAL_WORKFLOW' | 'SCAFFOLDED_DISABLED';
  officialDocsUrl: string;
  requiredEnvKeys: readonly string[];
  capabilities: ProviderCapabilities;
  merchantNotesVi: string;
  feeNoteVi: string;
}

export const PAYMENT_PROVIDER_DESCRIPTORS: readonly ProviderCatalogDescriptor[] = Object.freeze([
  {
    providerId: 'PAYOS',
    displayName: 'payOS (VietQR Payment Link)',
    priority: 'P0',
    adapterStatus: 'IMPLEMENTED_OFFICIAL_SPEC',
    officialDocsUrl: 'https://payos.vn/docs/',
    requiredEnvKeys: [
      'PAYOS_CLIENT_ID',
      'PAYOS_API_KEY',
      'PAYOS_CHECKSUM_KEY',
      'PAYOS_MERCHANT_ACCOUNT_NUMBER',
    ],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: true,
      verifyWebhook: true,
      cancelPayment: true,
      refundPayment: false,
      partialRefund: false,
      recurringPayment: false,
      supportedCurrencies: ['VND'],
      supportedMethods: ['vietqr', 'bank_transfer_dynamic'],
      sandboxCapability: false,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Cần tài khoản doanh nghiệp/hộ kinh doanh đã liên kết ngân hàng hỗ trợ payOS và đăng ký webhook HTTPS chính thức.',
    feeNoteVi: 'Phí theo hợp đồng thương mại payOS; chưa được xác nhận tự động.',
  },
  {
    providerId: 'VIETQR',
    displayName: 'VietQR (Bank Transfer QR)',
    priority: 'P0',
    adapterStatus: 'IMPLEMENTED_OFFICIAL_SPEC',
    officialDocsUrl: 'https://www.vietqr.io/',
    requiredEnvKeys: ['COMPANY_BANK_ACCOUNT', 'VIETQR_BANK_BIN', 'VIETQR_ACCOUNT_NAME'],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: false,
      verifyWebhook: false,
      cancelPayment: false,
      refundPayment: false,
      partialRefund: false,
      recurringPayment: false,
      supportedCurrencies: ['VND'],
      supportedMethods: ['vietqr_static', 'vietqr_dynamic'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Chỉ sinh mã QR chuẩn EMVCo từ tài khoản ngân hàng đã duyệt; xác nhận thanh toán BẮT BUỘC qua sao kê/đối soát thủ công.',
    feeNoteVi: 'Không thu phí cổng; áp dụng phí chuyển khoản ngân hàng thông thường.',
  },
  {
    providerId: 'BANK_TRANSFER',
    displayName: 'Chuyển khoản ngân hàng (Đối soát thủ công)',
    priority: 'P0',
    adapterStatus: 'IMPLEMENTED_INTERNAL_WORKFLOW',
    officialDocsUrl: 'https://nexoone.asia/docs/payment',
    requiredEnvKeys: ['COMPANY_BANK_ACCOUNT'],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: false,
      verifyWebhook: false,
      cancelPayment: true,
      refundPayment: false,
      partialRefund: false,
      recurringPayment: false,
      supportedCurrencies: ['VND', 'USD'],
      supportedMethods: ['bank_transfer_manual'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Khách hàng có thể gửi chứng từ tham khảo nhưng ảnh chụp màn hình KHÔNG được coi là bằng chứng thanh toán hợp lệ.',
    feeNoteVi: 'Không thu phí cổng.',
  },
  {
    providerId: 'CORPORATE_CREDIT',
    displayName: 'Hạn mức công nợ doanh nghiệp (Corporate Credit)',
    priority: 'P0',
    adapterStatus: 'IMPLEMENTED_INTERNAL_WORKFLOW',
    officialDocsUrl: 'https://nexoone.asia/docs/payment',
    requiredEnvKeys: [],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: true,
      verifyWebhook: false,
      cancelPayment: true,
      refundPayment: false,
      partialRefund: false,
      recurringPayment: false,
      supportedCurrencies: ['VND', 'USD'],
      supportedMethods: ['corporate_credit', 'postpaid'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Chỉ khả dụng cho tổ chức có chính sách tín dụng đã được phê duyệt bởi cấp tài chính có thẩm quyền.',
    feeNoteVi: 'Theo hợp đồng B2B.',
  },
  {
    providerId: 'VNPAY',
    displayName: 'VNPay',
    priority: 'P1',
    adapterStatus: 'SCAFFOLDED_DISABLED',
    officialDocsUrl: 'https://sandbox.vnpayment.vn/apis/',
    requiredEnvKeys: ['VNPAY_TMN_CODE', 'VNPAY_HASH_SECRET'],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: true,
      verifyWebhook: true,
      cancelPayment: false,
      refundPayment: true,
      partialRefund: true,
      recurringPayment: false,
      supportedCurrencies: ['VND'],
      supportedMethods: ['atm_napas', 'qr_vnpay', 'card_domestic', 'card_international'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Cần ký hợp đồng Merchant VNPay và phê duyệt IPN URL. Đang tắt cho tới khi hoàn tất cấu hình sandbox/live.',
    feeNoteVi: 'Phí phụ thuộc biểu phí hợp đồng VNPay.',
  },
  {
    providerId: 'MOMO',
    displayName: 'MoMo Business',
    priority: 'P1',
    adapterStatus: 'SCAFFOLDED_DISABLED',
    officialDocsUrl: 'https://developers.momo.vn/',
    requiredEnvKeys: ['MOMO_PARTNER_CODE', 'MOMO_ACCESS_KEY', 'MOMO_SECRET_KEY'],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: true,
      verifyWebhook: true,
      cancelPayment: false,
      refundPayment: true,
      partialRefund: true,
      recurringPayment: false,
      supportedCurrencies: ['VND'],
      supportedMethods: ['momo_wallet', 'momo_qr'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Cần đăng ký MoMo Business & thẩm định pháp lý merchant. Adapter đang ở trạng thái scaffold disabled.',
    feeNoteVi: 'Phí theo hợp đồng MoMo.',
  },
  {
    providerId: 'ZALOPAY',
    displayName: 'ZaloPay Merchant',
    priority: 'P1',
    adapterStatus: 'SCAFFOLDED_DISABLED',
    officialDocsUrl: 'https://docs.zalopay.vn/',
    requiredEnvKeys: ['ZALOPAY_APP_ID', 'ZALOPAY_KEY1', 'ZALOPAY_KEY2'],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: true,
      verifyWebhook: true,
      cancelPayment: false,
      refundPayment: true,
      partialRefund: true,
      recurringPayment: false,
      supportedCurrencies: ['VND'],
      supportedMethods: ['zalopay_wallet', 'zalopay_qr'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Cần tài khoản ZaloPay Merchant đã được duyệt. Adapter đang ở trạng thái scaffold disabled.',
    feeNoteVi: 'Phí theo hợp đồng ZaloPay.',
  },
  {
    providerId: 'STRIPE',
    displayName: 'Stripe (International Cards)',
    priority: 'P2',
    adapterStatus: 'SCAFFOLDED_DISABLED',
    officialDocsUrl: 'https://docs.stripe.com/api',
    requiredEnvKeys: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: true,
      verifyWebhook: true,
      cancelPayment: true,
      refundPayment: true,
      partialRefund: true,
      recurringPayment: true,
      supportedCurrencies: ['USD', 'EUR', 'SGD', 'JPY'],
      supportedMethods: ['card_hosted_checkout', 'tokenization'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Cần pháp nhân thuộc quốc gia được Stripe hỗ trợ. Chưa kích hoạt cho Việt Nam nếu chưa có pháp nhân quốc tế.',
    feeNoteVi: 'Phí giao dịch quốc tế & FX theo Stripe.',
  },
  {
    providerId: 'PAYPAL',
    displayName: 'PayPal Business',
    priority: 'P2',
    adapterStatus: 'SCAFFOLDED_DISABLED',
    officialDocsUrl: 'https://developer.paypal.com/docs/api/overview/',
    requiredEnvKeys: ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'PAYPAL_WEBHOOK_ID'],
    capabilities: {
      createPayment: true,
      queryPaymentStatus: true,
      verifyWebhook: true,
      cancelPayment: false,
      refundPayment: true,
      partialRefund: true,
      recurringPayment: true,
      supportedCurrencies: ['USD', 'EUR', 'SGD', 'JPY'],
      supportedMethods: ['paypal_wallet', 'card_hosted_checkout'],
      sandboxCapability: true,
      reconciliationCapability: true,
    },
    merchantNotesVi: 'Cần tài khoản PayPal Business đã xác minh và tuân thủ quy định thanh toán xuyên biên giới.',
    feeNoteVi: 'Phí xuyên biên giới & chuyển đổi tiền tệ theo PayPal.',
  },
]);

export const PAYMENT_PROVIDER_MAP: Record<PaymentProviderId, ProviderCatalogDescriptor> =
  PAYMENT_PROVIDER_DESCRIPTORS.reduce(
    (acc, d) => {
      acc[d.providerId] = d;
      return acc;
    },
    {} as Record<PaymentProviderId, ProviderCatalogDescriptor>
  );

export const VALID_PROVIDER_IDS: ReadonlySet<PaymentProviderId> = new Set<PaymentProviderId>(
  PAYMENT_PROVIDER_DESCRIPTORS.map((d) => d.providerId)
);

/** Explicit Payment Intent State Machine (separated from order/fulfillment/activation/commission statuses). */
export const VALID_PAYMENT_TRANSITIONS: Record<PaymentStatus, ReadonlySet<PaymentStatus>> = {
  CREATED: new Set<PaymentStatus>(['PROVIDER_REQUEST_PENDING', 'PENDING', 'PROCESSING', 'CANCELLED', 'EXPIRED', 'FAILED']),
  PROVIDER_REQUEST_PENDING: new Set<PaymentStatus>(['PROVIDER_REQUEST_PROCESSING', 'CANCELLED', 'EXPIRED', 'FAILED']),
  PROVIDER_REQUEST_PROCESSING: new Set<PaymentStatus>(['PENDING', 'PROVIDER_REQUEST_FAILED', 'RECONCILIATION_REQUIRED', 'FAILED']),
  PROVIDER_REQUEST_FAILED: new Set<PaymentStatus>(['PROVIDER_REQUEST_PENDING', 'RECONCILIATION_REQUIRED', 'FAILED', 'CANCELLED']),
  RECONCILIATION_REQUIRED: new Set<PaymentStatus>(['PENDING', 'PARTIALLY_PAID', 'PAID', 'FAILED', 'CANCELLED']),
  PENDING: new Set<PaymentStatus>(['PROCESSING', 'PARTIALLY_PAID', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'RECONCILIATION_REQUIRED']),
  PROCESSING: new Set<PaymentStatus>(['PARTIALLY_PAID', 'PAID', 'FAILED', 'EXPIRED', 'DISPUTED', 'RECONCILIATION_REQUIRED']),
  PARTIALLY_PAID: new Set<PaymentStatus>(['PARTIALLY_PAID', 'PAID', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'DISPUTED']),
  PAID: new Set<PaymentStatus>(['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'DISPUTED']),
  FAILED: new Set<PaymentStatus>(['PROVIDER_REQUEST_PENDING', 'PENDING', 'CANCELLED']),
  EXPIRED: new Set<PaymentStatus>(['PARTIALLY_PAID', 'PAID', 'RECONCILIATION_REQUIRED']), // late verified payment support
  CANCELLED: new Set<PaymentStatus>([]),
  REFUND_PENDING: new Set<PaymentStatus>(['PARTIALLY_REFUNDED', 'REFUNDED', 'PAID', 'FAILED']),
  PARTIALLY_REFUNDED: new Set<PaymentStatus>(['REFUND_PENDING', 'REFUNDED', 'DISPUTED']),
  REFUNDED: new Set<PaymentStatus>([]),
  DISPUTED: new Set<PaymentStatus>(['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED']),
};

export function canTransitionPaymentStatus(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return false;
  return VALID_PAYMENT_TRANSITIONS[from]?.has(to) ?? false;
}

export function assertValidPaymentTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransitionPaymentStatus(from, to)) {
    throw new Error(`INVALID_PAYMENT_TRANSITION: Cannot transition payment status from ${from} to ${to}.`);
  }
}

export interface CurrencyMeta {
  code: string;
  minorUnitDecimals: number;
  symbol: string;
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyMeta> = {
  VND: { code: 'VND', minorUnitDecimals: 0, symbol: '₫' },
  USD: { code: 'USD', minorUnitDecimals: 2, symbol: '$' },
  EUR: { code: 'EUR', minorUnitDecimals: 2, symbol: '€' },
  SGD: { code: 'SGD', minorUnitDecimals: 2, symbol: 'S$' },
  JPY: { code: 'JPY', minorUnitDecimals: 0, symbol: '¥' },
};

/** Validates currency amount as a safe positive (or >=0) integer in currency minor units. */
export function isValidMinorUnitAmount(amount: unknown, currency: string, allowZero = false): boolean {
  const cur = (currency || '').trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(SUPPORTED_CURRENCIES, cur)) return false;
  if (typeof amount !== 'number' || !Number.isFinite(amount) || !Number.isSafeInteger(amount)) return false;
  return allowZero ? amount >= 0 : amount > 0;
}

/**
 * Strict validator that rejects numeric strings with decimals, floats, NaN, Infinity,
 * or non-integer minor units WITHOUT silently rounding via Math.round.
 */
export function isStrictIntegerMinorUnitAmount(amount: unknown, currency: string, allowZero = false): amount is number {
  if (typeof amount !== 'number') return false;
  return isValidMinorUnitAmount(amount, currency, allowZero);
}

export function toMinorUnits(majorAmount: number, currency: string): number {
  const meta = SUPPORTED_CURRENCIES[(currency || '').trim().toUpperCase()];
  if (!meta) throw new Error(`UNSUPPORTED_CURRENCY: ${currency}`);
  if (!Number.isFinite(majorAmount)) throw new Error('INVALID_AMOUNT');
  const factor = Math.pow(10, meta.minorUnitDecimals);
  const rounded = Math.round(majorAmount * factor);
  if (!Number.isSafeInteger(rounded)) throw new Error('AMOUNT_OVERFLOW');
  return rounded;
}

export interface MilestoneItem {
  id: string;
  label: string;
  percentage: number;
  amount: number;
  dueDate: string;
  status: 'SCHEDULED' | 'INVOICED' | 'PAID' | 'OVERDUE';
}

/** Validates a milestone schedule strictly sums to 100% and equals contractTotal in integer minor units. */
export function validateMilestoneSchedule(
  contractTotal: number,
  currency: string,
  milestones: readonly Pick<MilestoneItem, 'label' | 'percentage' | 'amount'>[]
): { valid: boolean; reason?: string } {
  if (!isValidMinorUnitAmount(contractTotal, currency, false)) {
    return { valid: false, reason: 'Invalid contract total or currency.' };
  }
  if (!Array.isArray(milestones) || milestones.length === 0) {
    return { valid: false, reason: 'Milestone schedule cannot be empty.' };
  }
  let pctSum = 0;
  let amtSum = 0;
  for (const m of milestones) {
    if (!m.label || !m.label.trim()) return { valid: false, reason: 'Milestone label is required.' };
    if (typeof m.percentage !== 'number' || !Number.isFinite(m.percentage) || m.percentage <= 0 || m.percentage > 100) {
      return { valid: false, reason: `Invalid percentage for milestone "${m.label}".` };
    }
    if (!isValidMinorUnitAmount(m.amount, currency, false)) {
      return { valid: false, reason: `Invalid minor-unit amount for milestone "${m.label}".` };
    }
    pctSum += m.percentage;
    amtSum += m.amount;
  }
  if (Math.abs(pctSum - 100) > 0.001) {
    return { valid: false, reason: `Milestone percentages must sum to 100% (got ${pctSum}%).` };
  }
  if (amtSum !== contractTotal) {
    return { valid: false, reason: `Milestone amounts (${amtSum}) must equal contract total (${contractTotal}).` };
  }
  return { valid: true };
}

/** CRC16-CCITT (0x1021, init 0xFFFF) used by EMVCo / VietQR QR code payloads. */
export function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

/**
 * Generates an EMVCo / NAPAS 247 VietQR string payload from approved bank account master data.
 * NOTE: QR generation is ONLY a payment instruction — NEVER proof of payment settlement.
 */
export function buildVietQrPayload(params: {
  bankBin: string;
  accountNumber: string;
  amountVnd?: number | null;
  reference?: string | null;
  accountName?: string | null;
}): string {
  const bankBin = (params.bankBin || '').replace(/\D/g, '');
  const accountNumber = (params.accountNumber || '').replace(/[^a-zA-Z0-9]/g, '');
  if (bankBin.length < 6 || bankBin.length > 8) {
    throw new Error('INVALID_BANK_BIN: VietQR requires a 6-8 digit NAPAS bank BIN.');
  }
  if (!accountNumber || accountNumber.length > 19) {
    throw new Error('INVALID_BANK_ACCOUNT: Valid account number is required.');
  }

  const isDynamic = typeof params.amountVnd === 'number' && params.amountVnd > 0;
  if (isDynamic && !isValidMinorUnitAmount(params.amountVnd, 'VND', false)) {
    throw new Error('INVALID_AMOUNT: VietQR VND amount must be a positive integer.');
  }

  const beneficiary = tlv('00', bankBin) + tlv('01', accountNumber);
  const merchantAccountInfo = tlv('00', 'A000000727') + tlv('01', beneficiary) + tlv('02', 'QRIBFTTA');

  let payload = '';
  payload += tlv('00', '01');
  payload += tlv('01', isDynamic ? '12' : '11');
  payload += tlv('38', merchantAccountInfo);
  payload += tlv('53', '704'); // VND ISO 4217 numeric code
  if (isDynamic) {
    payload += tlv('54', String(params.amountVnd));
  }
  payload += tlv('58', 'VN');
  if (params.accountName && params.accountName.trim()) {
    payload += tlv('59', params.accountName.trim().slice(0, 25).toUpperCase());
  }
  const ref = (params.reference || '').replace(/[^a-zA-Z0-9 \-]/g, '').trim().slice(0, 25);
  if (ref) {
    payload += tlv('62', tlv('08', ref));
  }
  payload += '6304';
  return `${payload}${crc16Ccitt(payload)}`;
}

export const PAYMENT_AUTOMATION_EVENTS: readonly PaymentAutomationEvent[] = Object.freeze([
  'PAYMENT_CREATED',
  'PAYMENT_PENDING',
  'PAYMENT_CONFIRMED',
  'PAYMENT_FAILED',
  'PAYMENT_EXPIRED',
  'PARTIAL_PAYMENT_RECEIVED',
  'INVOICE_OVERDUE',
  'REFUND_REQUESTED',
  'REFUND_CONFIRMED',
  'RECONCILIATION_REQUIRED',
  'SUBSCRIPTION_RENEWAL_DUE',
]);

export const ECOSYSTEM_PAYMENT_APPS = Object.freeze([
  { appId: 'nexo-erp', name: 'NEXO ERP', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'vinaoffice', name: 'VinaOffice', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'ntrip', name: 'NTrip', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'ntrip-pro', name: 'NTrip Pro', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'nestra', name: 'NESTRA', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'nestra-pro', name: 'NESTRA Pro', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'bizbox', name: 'BIZBOX', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'socivi', name: 'SOCIVI', status: 'INTEGRATION_READY_NOT_LIVE' },
  { appId: 'viecai', name: 'ViecAI', status: 'INTEGRATION_READY_NOT_LIVE' },
]);

export const OWNER_PAYMENT_SETUP_STEPS_VI: readonly {
  step: number;
  title: string;
  envKeys: readonly string[];
  detail: string;
}[] = Object.freeze([
  {
    step: 1,
    title: 'Đăng ký Merchant Account với cổng thanh toán (payOS / VNPay / MoMo / ZaloPay)',
    envKeys: ['PAYOS_CLIENT_ID', 'PAYOS_API_KEY', 'PAYOS_CHECKSUM_KEY', 'PAYOS_MERCHANT_ACCOUNT_NUMBER'],
    detail: 'Hoàn tất hợp đồng thương mại, KYC doanh nghiệp và khai báo chính xác số tài khoản merchant payOS (không dùng fallback COMPANY_BANK_ACCOUNT hoặc payos_default).',
  },
  {
    step: 2,
    title: 'Phê duyệt tài khoản ngân hàng nhận tiền (Master Data)',
    envKeys: ['COMPANY_BANK_ACCOUNT', 'VIETQR_BANK_BIN', 'VIETQR_ACCOUNT_NAME'],
    detail: 'Nhập và phê duyệt tài khoản nhận tiền chính thức trong Admin Finance Center > Bank Accounts.',
  },
  {
    step: 3,
    title: 'Tạo thông tin xác thực server-side (KHÔNG commit Git)',
    envKeys: ['PAYOS_API_KEY', 'PAYOS_CHECKSUM_KEY', 'VNPAY_HASH_SECRET', 'STRIPE_WEBHOOK_SECRET'],
    detail: 'Mọi merchant secret chỉ lưu trong Vercel Environment Variables hoặc Secret Manager.',
  },
  {
    step: 4,
    title: 'Cấu hình biến môi trường cờ an toàn trên Vercel',
    envKeys: ['PAYMENT_ENABLED', 'PAYMENT_SANDBOX_ENABLED', 'LIVE_PAYMENT_ENABLED', 'AUTO_REFUND_ENABLED'],
    detail: 'Giữ LIVE_PAYMENT_ENABLED=false và AUTO_REFUND_ENABLED=false trong suốt giai đoạn tiền thương mại.',
  },
  {
    step: 5,
    title: 'Cấu hình Sandbox trước khi bật Production',
    envKeys: ['PAYMENT_SANDBOX_ENABLED'],
    detail: 'Chỉ bật sandbox ở môi trường kiểm thử hoặc với tài khoản test đã cô lập khỏi doanh thu thương mại.',
  },
  {
    step: 6,
    title: 'Đăng ký HTTPS Webhook URL của máy chủ',
    envKeys: ['OFFICIAL_SITE_URL'],
    detail: 'Trỏ webhook về endpoint server chính thức (/api/ops?action=payment_webhook&provider=...).',
  },
  {
    step: 7,
    title: 'Xác minh chữ ký webhook & chống phát lại',
    envKeys: ['PAYOS_CHECKSUM_KEY', 'WEBHOOK_SIGNING_SECRET'],
    detail: 'Kiểm tra chữ ký raw-body, merchant identity, số tiền, tiền tệ và từ chối provider không khớp.',
  },
  {
    step: 8,
    title: 'Chạy giao dịch kiểm thử (Test Transaction)',
    envKeys: ['PAYMENT_SANDBOX_ENABLED'],
    detail: 'Kiểm chứng tạo PaymentIntent, thanh toán thử, nhận webhook và không kích hoạt dịch vụ trước khi đối soát.',
  },
  {
    step: 9,
    title: 'Xác minh đối soát CSV & Sổ cái tài chính (Journal)',
    envKeys: ['REAL_PAYOUT_ENABLED', 'AUTO_SETTLEMENT_ENABLED'],
    detail: 'Chạy dry-run CSV sao kê, duyệt đối soát thủ công maker-checker và kiểm tra cân đối journal.',
  },
  {
    step: 10,
    title: 'Phê duyệt mở bán Live (Owner Explicit Sign-off)',
    envKeys: ['LIVE_PAYMENT_ENABLED', 'BUSINESS_MODE'],
    detail: 'Chỉ bật LIVE_PAYMENT_ENABLED=true khi đã pass Emulator, live DB probe, pháp lý VAT và đối soát thực tế.',
  },
]);

export type PaymentLocale = 'vi' | 'en' | 'zh' | 'ja';

export const PAYMENT_I18N: Record<
  PaymentLocale,
  {
    title: string;
    subtitle: string;
    precommercialNotice: string;
    dueNow: string;
    remainingBalance: string;
    contractValue: string;
    paymentMethods: string;
    paymentTerms: string;
    refundPolicy: string;
    noAvailableMethods: string;
    copyReference: string;
    copied: string;
    refreshStatus: string;
    expiresIn: string;
    internalDocWarning: string;
    qrInstructionWarning: string;
  }
> = {
  vi: {
    title: 'Thanh toán & Chính sách Tài chính',
    subtitle: 'Mọi số tiền được máy chủ tính toán theo bảng giá đã phê duyệt.',
    precommercialNotice: 'Chế độ Pre-Commercial: Thanh toán trực tuyến live đang tắt. Không thực hiện thu tiền tự động.',
    dueNow: 'Cần thanh toán đợt này',
    remainingBalance: 'Số dư còn lại',
    contractValue: 'Tổng giá trị hợp đồng',
    paymentMethods: 'Phương thức thanh toán khả dụng',
    paymentTerms: 'Điều khoản thanh toán',
    refundPolicy: 'Chính sách hoàn tiền',
    noAvailableMethods: 'Chưa có cổng thanh toán trực tuyến nào được kích hoạt. Vui lòng gửi yêu cầu tư vấn / báo giá.',
    copyReference: 'Sao chép mã tham chiếu',
    copied: 'Đã sao chép',
    refreshStatus: 'Kiểm tra trạng thái thanh toán',
    expiresIn: 'Hết hạn sau',
    internalDocWarning: 'Chứng từ thanh toán nội bộ — KHÔNG phải hóa đơn điện tử GTGT hợp pháp.',
    qrInstructionWarning: 'Mã QR chỉ là hướng dẫn chuyển khoản, KHÔNG phải bằng chứng thanh toán đã đối soát.',
  },
  en: {
    title: 'Payment & Billing Terms',
    subtitle: 'All amounts are server-calculated from approved pricing policies.',
    precommercialNotice: 'Pre-Commercial mode: Live online payments are disabled. No automatic charges are made.',
    dueNow: 'Amount due now',
    remainingBalance: 'Remaining balance',
    contractValue: 'Total contract value',
    paymentMethods: 'Available payment methods',
    paymentTerms: 'Payment terms',
    refundPolicy: 'Refund policy',
    noAvailableMethods: 'No online payment gateway is currently active. Please submit a quote request.',
    copyReference: 'Copy reference',
    copied: 'Copied',
    refreshStatus: 'Refresh payment status',
    expiresIn: 'Expires in',
    internalDocWarning: 'Internal billing document — NOT a legally compliant VAT e-invoice.',
    qrInstructionWarning: 'QR code is a transfer instruction only, NOT proof of settled payment.',
  },
  zh: {
    title: '支付与账务条款',
    subtitle: '所有金额均由服务器根据已批准的价格策略计算。',
    precommercialNotice: '预商业模式：在线实盘支付已禁用，不会自动扣款。',
    dueNow: '本次应付金额',
    remainingBalance: '剩余应付余额',
    contractValue: '合同总金额',
    paymentMethods: '可用支付方式',
    paymentTerms: '付款条款',
    refundPolicy: '退款政策',
    noAvailableMethods: '当前未启用任何在线支付网关，请提交报价申请。',
    copyReference: '复制参考编号',
    copied: '已复制',
    refreshStatus: '刷新支付状态',
    expiresIn: '过期倒计时',
    internalDocWarning: '内部账务凭证 — 非法定增值税电子发票。',
    qrInstructionWarning: '二维码仅作为转账指引，不构成已结算付款凭证。',
  },
  ja: {
    title: 'お支払い・請求条件',
    subtitle: '金額はすべて承認済み価格ポリシーに基づきサーバー側で計算されます。',
    precommercialNotice: 'プレ商用モード：本番オンライン決済は無効です。自動請求は行われません。',
    dueNow: '今回のお支払い額',
    remainingBalance: '残高',
    contractValue: '契約総額',
    paymentMethods: '利用可能な支払い方法',
    paymentTerms: '支払い条件',
    refundPolicy: '返金ポリシー',
    noAvailableMethods: '現在有効なオンライン決済ゲートウェイはありません。お見積もりをご依頼ください。',
    copyReference: '参照コードをコピー',
    copied: 'コピーしました',
    refreshStatus: '支払い状況を更新',
    expiresIn: '有効期限まで',
    internalDocWarning: '社内請求書類 — 法定の電子インボイスではありません。',
    qrInstructionWarning: 'QRコードは振込案内のみであり、入金確認の証明ではありません。',
  },
};

export const ADMIN_FINANCE_NAV_ITEMS: readonly {
  id: string;
  code: string;
  label: string;
  maturity: FinanceWorkflowMaturity;
  note: string;
}[] = Object.freeze([
  { id: 'overview', code: '01', label: 'Finance Overview', maturity: 'API_IMPLEMENTED', note: 'Currency-separated server aggregations (no fixed-200 cap).' },
  { id: 'transactions', code: '02', label: 'Payment Transactions', maturity: 'API_IMPLEMENTED', note: 'Verified ledger transactions with pagination & org scoping.' },
  { id: 'intents', code: '03', label: 'Payment Intents', maturity: 'API_IMPLEMENTED', note: 'Includes providerOrderCode mapping & recovery states.' },
  { id: 'providers', code: '04', label: 'Payment Providers', maturity: 'API_IMPLEMENTED', note: 'Safe status descriptors; payOS mock/live strictly isolated.' },
  { id: 'merchants', code: '05', label: 'Merchant Accounts', maturity: 'DATABASE_CONNECTED', note: 'Draft rules & server-controlled merchant account records.' },
  { id: 'bank_accounts', code: '06', label: 'Bank Accounts', maturity: 'API_IMPLEMENTED', note: 'Admin approval workflow before QR/bank instructions show.' },
  { id: 'documents', code: '07', label: 'Billing Documents', maturity: 'API_IMPLEMENTED', note: 'Canonical billing obligations (non-tax-invoice until certified).' },
  { id: 'receivables', code: '08', label: 'Accounts Receivable', maturity: 'ENGINE_ONLY', note: 'Aging buckets engine ready; live DB verification pending.' },
  { id: 'credit', code: '09', label: 'Credit Management', maturity: 'ENGINE_ONLY', note: 'Credit limit policy validator implemented; live approval pending.' },
  { id: 'allocations', code: '10', label: 'Payment Allocations', maturity: 'API_IMPLEMENTED', note: 'Atomic allocation & overpayment exception tracking.' },
  { id: 'reconciliation', code: '11', label: 'Reconciliation', maturity: 'API_IMPLEMENTED', note: 'Persistent batch import, duplicate check, maker-checker approval.' },
  { id: 'refunds', code: '12', label: 'Refund Management', maturity: 'API_IMPLEMENTED', note: 'Request creation, verified evidence record, maker-checker reversal.' },
  { id: 'commissions', code: '13', label: 'Partner Commissions', maturity: 'ENGINE_ONLY', note: 'Accrual/reversal engine implemented; real payout locked false.' },
  { id: 'payables', code: '14', label: 'Supplier Payables', maturity: 'ENGINE_ONLY', note: 'INTERNAL_LEDGER_ONLY calculation; auto settlement locked false.' },
  { id: 'reports', code: '15', label: 'Financial Reports', maturity: 'API_IMPLEMENTED', note: 'Excludes mock, sandbox & pilot records from commercial KPIs.' },
  { id: 'audit', code: '16', label: 'Payment Audit Logs', maturity: 'API_IMPLEMENTED', note: 'Immutable append-only financialAuditLogs inspection.' },
  { id: 'settings', code: '17', label: 'Finance Settings', maturity: 'API_IMPLEMENTED', note: 'Feature flags & 10-step Owner Payment Setup Wizard.' },
]);
