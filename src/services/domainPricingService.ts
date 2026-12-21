import type { DomainExtensionMaster, HonestDomainStatus } from '../types/v12';
import type { DomainLookupResult } from './domainLookupService';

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
