import type { CartItem, NexoDatabase } from '../types';
import type { DomainExtensionMaster, HonestDomainStatus } from '../types/v12';
import type { DomainLookupResult } from './domainLookupService';
import { genId } from '../utils/format';

export function getDomainExtensionMaster(
  extensions: DomainExtensionMaster[],
  ext: string
): DomainExtensionMaster | undefined {
  const normalized = ext.trim().toLowerCase().startsWith('.')
    ? ext.trim().toLowerCase()
    : `.${ext.trim().toLowerCase()}`;
  return extensions.find((e) => e.extension.toLowerCase() === normalized && e.status !== 'archived');
}

export function calculateDomainTermPrice(
  extMaster: DomainExtensionMaster,
  years: number
): {
  years: number;
  firstYearPrice: number;
  renewalPerYear: number;
  totalBeforeTax: number;
  taxAmount: number;
  totalWithTax: number;
  estimatedCost: number;
} {
  const clampedYears = Math.max(extMaster.minYears, Math.min(extMaster.maxYears, Math.round(years)));
  const firstYearPrice = extMaster.registrationPrice;
  const renewalPerYear = extMaster.renewalPrice;
  const totalBeforeTax = firstYearPrice + Math.max(0, clampedYears - 1) * renewalPerYear;
  const taxAmount = Math.round((totalBeforeTax * extMaster.taxRate) / 100);
  const estimatedCost = extMaster.registrationCost + Math.max(0, clampedYears - 1) * extMaster.renewalCost;

  return {
    years: clampedYears,
    firstYearPrice,
    renewalPerYear,
    totalBeforeTax,
    taxAmount,
    totalWithTax: totalBeforeTax + taxAmount,
    estimatedCost,
  };
}

/**
 * Classifies live RDAP/DNS lookup results honestly.
 * P0 Fix: NEVER claims a domain is definitively "available" solely because DNS returned no record or RDAP returned 404.
 */
export function classifyHonestDomainStatus(result: DomainLookupResult | undefined): {
  status: HonestDomainStatus;
  label: string;
  canSubmitNewOrder: boolean;
  note: string;
} {
  if (!result) {
    return {
      status: 'unknown',
      label: 'Chưa kiểm tra',
      canSubmitNewOrder: false,
      note: 'Chưa có dữ liệu tra cứu trực tiếp.',
    };
  }
  if (result.status === 'registered') {
    return {
      status: 'registered',
      label: 'Đã đăng ký (Registered)',
      canSubmitNewOrder: false,
      note: result.message || 'Tên miền đã có chủ sở hữu trên hệ thống RDAP/DNS.',
    };
  }
  if (result.status === 'available') {
    return {
      status: 'no_rdap_record',
      label: 'Chưa thấy bản ghi RDAP (cần xác nhận Registrar)',
      canSubmitNewOrder: true,
      note: 'Không tìm thấy bản ghi RDAP công khai. Cần xác nhận trực tiếp với nhà đăng ký trước khi cam kết đăng ký.',
    };
  }
  if (result.status === 'likely_available') {
    return {
      status: 'dns_detected',
      label: 'Chưa thấy bản ghi DNS (chưa chắc chắn còn trống)',
      canSubmitNewOrder: true,
      note: 'Tên miền không trả lời DNS không đồng nghĩa 100% còn trống. NEXO ONE sẽ xác nhận lại qua nhà đăng ký.',
    };
  }
  return {
    status: 'unknown',
    label: 'Chưa xác định (Unknown)',
    canSubmitNewOrder: false,
    note: result.message || 'Thiếu nguồn xác nhận chính thức từ registry/registrar.',
  };
}

export const DOMAIN_BUNDLES = [
  {
    id: 'BND-DOM-HOST',
    name: 'Domain + Hosting NVMe',
    summary: 'Tên miền tùy chọn + Hosting Doanh nghiệp 10GB NVMe + SSL miễn phí.',
    extraPriceAnnual: 990000,
    discountPct: 10,
  },
  {
    id: 'BND-DOM-EMAIL',
    name: 'Domain + Email Doanh nghiệp',
    summary: 'Tên miền + 5 tài khoản Email theo tên miền riêng (SPF/DKIM/DMARC).',
    extraPriceAnnual: 1800000,
    discountPct: 8,
  },
  {
    id: 'BND-DOM-WEB',
    name: 'Domain + Website Doanh nghiệp',
    summary: 'Tên miền + Mẫu Website chuẩn SEO (triển khai Demo).',
    extraPriceAnnual: 9900000,
    discountPct: 12,
  },
  {
    id: 'BND-DOM-HOST-WEB',
    name: 'Domain + Hosting + Website',
    summary: 'Combo trọn gói lên sóng website thương hiệu nhanh trong 7–14 ngày.',
    extraPriceAnnual: 10500000,
    discountPct: 15,
  },
  {
    id: 'BND-DOM-WEB-MKT',
    name: 'Domain + Website + Marketing',
    summary: 'Khởi tạo nhận diện số kèm gói vận hành nội dung & SEO cơ bản.',
    extraPriceAnnual: 18500000,
    discountPct: 15,
  },
] as const;

export interface BuildDomainCartInput {
  domain: string;
  extension?: string;
  years?: number;
  actionType?: 'register' | 'transfer' | 'renewal' | 'restore';
  lookupStatus?: string;
  sellerId?: string;
  sellerName?: string;
  note?: string;
}

export interface BuildDomainCartResult {
  item: CartItem;
  extMaster?: DomainExtensionMaster;
  isQuotedOnly: boolean;
  missingMappingReason?: string;
}

/**
 * Single authoritative builder for domain CartItem across Homepage, Domain Search,
 * Domain Pricing, Bundles, Website Builder, Domain Renewal, and Partner Store.
 *
 * P0 Guarantees:
 * - Reads exclusively from db.v12.domainExtensions master table.
 * - Never falls back to PRD-001 arbitrarily.
 * - Never computes renewalPrice as price + 30000.
 * - Converts unmapped / unpriced extensions to requiresQuote: true.
 */
export function buildDomainCartItem(
  db: NexoDatabase,
  input: BuildDomainCartInput
): BuildDomainCartResult {
  const cleanDomain = input.domain.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  const inferredExt =
    input.extension?.trim().toLowerCase() ||
    (cleanDomain.includes('.') ? `.${cleanDomain.split('.').slice(1).join('.')}` : '');
  const actionType = input.actionType || 'register';
  const requestedYears = Math.max(1, Math.round(input.years ?? 1));

  // Try exact compound extension (e.g., .com.vn) before last segment (.vn)
  const extensions = db.v12?.domainExtensions || [];
  let extMaster = inferredExt ? getDomainExtensionMaster(extensions, inferredExt) : undefined;
  if (!extMaster && inferredExt.includes('.') && inferredExt.split('.').length > 2) {
    const lastSeg = `.${inferredExt.split('.').pop()}`;
    extMaster = getDomainExtensionMaster(extensions, lastSeg);
  }

  const mappedProduct = extMaster?.productIdMapping
    ? db.products.find((p) => p.id === extMaster!.productIdMapping)
    : undefined;

  if (!extMaster || !mappedProduct) {
    const reason = !extMaster
      ? `Chưa có bảng giá chính thức cho đuôi "${inferredExt || cleanDomain}".`
      : `Đuôi "${extMaster.extension}" chưa gắn Product ID hợp lệ trong catalog.`;
    const configHash = `DOM:${cleanDomain}:${actionType}:${requestedYears}:QUOTE`;
    return {
      isQuotedOnly: true,
      extMaster,
      missingMappingReason: reason,
      item: {
        id: genId('CI'),
        productId: '',
        productCode: extMaster?.tldCode || 'DOMAIN-QUOTE',
        productName: `Tên miền ${cleanDomain} (Yêu cầu báo giá)`,
        serviceType: 'DOMAIN',
        planId: extMaster?.id,
        planName: `${actionType.toUpperCase()} · ${requestedYears} năm`,
        billingCycle: 'annually',
        quantity: 1,
        selectedConfig: {
          domain: cleanDomain,
          extension: inferredExt,
          extensionId: extMaster?.id || '',
          actionType,
          years: requestedYears,
          lookupStatus: input.lookupStatus || 'unknown',
          currency: extMaster?.currency || 'VND',
        },
        selectedAddonIds: [],
        selectedAddons: [],
        unitPrice: 0,
        setupFee: 0,
        recurringUnitPrice: 0,
        renewalPrice: 0,
        requiresQuote: true,
        notes: input.note || reason,
        sellerId: input.sellerId,
        sellerName: input.sellerName,
        deliveryMethod: 'consultation',
        approvalRequired: true,
        configHash,
      },
    };
  }

  const clampedYears = Math.max(extMaster.minYears, Math.min(extMaster.maxYears, requestedYears));
  const term = calculateDomainTermPrice(extMaster, clampedYears);
  const unitPrice =
    actionType === 'transfer'
      ? extMaster.transferPrice
      : actionType === 'renewal'
      ? extMaster.renewalPrice * clampedYears
      : actionType === 'restore'
      ? extMaster.restorePrice
      : term.totalBeforeTax;
  const supplierCost =
    actionType === 'transfer'
      ? extMaster.transferCost
      : actionType === 'renewal'
      ? extMaster.renewalCost * clampedYears
      : actionType === 'restore'
      ? extMaster.renewalCost
      : term.estimatedCost;

  const actionLabel =
    actionType === 'transfer'
      ? 'Chuyển đổi (Transfer)'
      : actionType === 'renewal'
      ? 'Gia hạn'
      : actionType === 'restore'
      ? 'Khôi phục (Restore)'
      : 'Đăng ký mới';

  const configHash = `DOM:${cleanDomain}:${extMaster.id}:${actionType}:${clampedYears}:${extMaster.currency}:${input.sellerId || 'NEXO'}`;

  return {
    isQuotedOnly: false,
    extMaster,
    item: {
      id: genId('CI'),
      productId: mappedProduct.id,
      productCode: mappedProduct.code,
      productName: `${actionLabel} tên miền ${cleanDomain}`,
      serviceType: 'DOMAIN',
      planId: extMaster.id,
      planName: `${extMaster.extension} · ${clampedYears} năm`,
      billingCycle: 'annually',
      quantity: 1,
      selectedConfig: {
        domain: cleanDomain,
        extension: extMaster.extension,
        extensionId: extMaster.id,
        productId: mappedProduct.id,
        actionType,
        years: clampedYears,
        registrationPrice: extMaster.registrationPrice,
        renewalPrice: extMaster.renewalPrice,
        transferPrice: extMaster.transferPrice,
        restorePrice: extMaster.restorePrice,
        supplierCost,
        promotion: extMaster.firstYearPromoNote || '',
        currency: extMaster.currency,
        taxRate: extMaster.taxRate,
        commissionRuleId: extMaster.commissionRuleId || '',
        lookupStatus: input.lookupStatus || 'unknown',
      },
      selectedAddonIds: [],
      selectedAddons: [],
      unitPrice,
      setupFee: 0,
      recurringUnitPrice: extMaster.renewalPrice,
      renewalPrice: extMaster.renewalPrice,
      requiresQuote: false,
      notes: input.note,
      sellerId: input.sellerId,
      sellerName: input.sellerName,
      deliveryMethod: 'provisioning',
      configHash,
    },
  };
}

