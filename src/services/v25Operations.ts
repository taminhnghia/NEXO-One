import type { Product } from '../types';

// =========================================================
// 1. TRANSPARENT LEAD SCORING ENGINE (CRM V2.5)
// =========================================================

export interface LeadScoringInput {
  email?: string;
  phone?: string;
  companyName?: string;
  taxCode?: string;
  interest?: string;
  budgetVnd?: number;
  source?: string;
  hasRequestedQuote?: boolean;
  repliedCount?: number;
}

export interface LeadScoreResult {
  score: number;
  band: 'HOT' | 'WARM' | 'COOL' | 'COLD';
  reasons: Array<{ factor: string; delta: number; note: string }>;
}

export function calculateTransparentLeadScore(input: LeadScoringInput): LeadScoreResult {
  const reasons: LeadScoreResult['reasons'] = [];
  let score = 0;

  if (input.email && /@/.test(input.email)) {
    const isCorporateEmail = !/@(gmail|yahoo|hotmail|outlook)\./i.test(input.email);
    const delta = isCorporateEmail ? 15 : 8;
    score += delta;
    reasons.push({
      factor: 'Email liên hệ',
      delta,
      note: isCorporateEmail ? 'Email tên miền doanh nghiệp' : 'Email cá nhân hợp lệ',
    });
  }

  if (input.phone && input.phone.replace(/\D/g, '').length >= 9) {
    score += 10;
    reasons.push({ factor: 'Số điện thoại', delta: 10, note: 'Đủ độ dài liên hệ trực tiếp' });
  }

  if (input.companyName && input.companyName.trim().length >= 3) {
    score += 12;
    reasons.push({ factor: 'Thông tin doanh nghiệp', delta: 12, note: 'Có tên tổ chức/công ty rõ ràng' });
  }

  if (input.taxCode && input.taxCode.replace(/\D/g, '').length >= 10) {
    score += 10;
    reasons.push({ factor: 'Mã số thuế', delta: 10, note: 'Đã cung cấp MST xác minh pháp nhân' });
  }

  if (typeof input.budgetVnd === 'number' && input.budgetVnd > 0) {
    const delta = input.budgetVnd >= 50_000_000 ? 25 : input.budgetVnd >= 10_000_000 ? 15 : 8;
    score += delta;
    reasons.push({
      factor: 'Ngân sách dự kiến',
      delta,
      note: `${input.budgetVnd.toLocaleString('vi-VN')} VND`,
    });
  }

  if (input.hasRequestedQuote) {
    score += 20;
    reasons.push({ factor: 'Ý định mua hàng', delta: 20, note: 'Đã gửi yêu cầu báo giá cụ thể' });
  }

  if (typeof input.repliedCount === 'number' && input.repliedCount > 0) {
    const delta = Math.min(15, input.repliedCount * 5);
    score += delta;
    reasons.push({ factor: 'Tương tác phản hồi', delta, note: `${input.repliedCount} lần trao đổi` });
  }

  const finalScore = Math.max(0, Math.min(100, score));
  const band: LeadScoreResult['band'] =
    finalScore >= 70 ? 'HOT' : finalScore >= 45 ? 'WARM' : finalScore >= 20 ? 'COOL' : 'COLD';

  return { score: finalScore, band, reasons };
}

// =========================================================
// 2. CROSS-SELL / UP-SELL ENGINE (Respects Owned Products)
// =========================================================

export interface CrossSellSuggestion {
  productId: string;
  code: string;
  name: string;
  slug: string;
  reason: string;
  autoAddToCart: false;
}

const COMPLEMENTARY_PAIRS: Record<string, string[]> = {
  DOMAIN: ['HOSTING', 'EMAIL', 'WEBSITE'],
  HOSTING: ['DOMAIN', 'SSL', 'BACKUP', 'EMAIL'],
  CLOUD: ['BACKUP', 'SECURITY', 'ERP'],
  WEBSITE: ['DOMAIN', 'HOSTING', 'SEO', 'MARKETING'],
  ERP: ['CRM', 'HRM', 'ACCOUNTING', 'CLOUD'],
};

export function recommendCrossSellProducts(params: {
  catalog: Product[];
  ownedProductIds: string[];
  currentCategoryHints?: string[];
  limit?: number;
}): CrossSellSuggestion[] {
  const ownedSet = new Set(params.ownedProductIds);
  const hints = (params.currentCategoryHints || ['DOMAIN', 'WEBSITE']).map((h) => h.toUpperCase());
  const desiredKeywords = new Set<string>();
  for (const h of hints) {
    for (const target of COMPLEMENTARY_PAIRS[h] || ['EMAIL', 'HOSTING', 'DOMAIN']) {
      desiredKeywords.add(target);
    }
  }

  const results: CrossSellSuggestion[] = [];
  for (const prod of params.catalog) {
    if (ownedSet.has(prod.id) || ownedSet.has(prod.code)) continue;
    const hay = `${prod.code} ${prod.name} ${prod.subcategory} ${prod.serviceType}`.toUpperCase();
    const matchedKeyword = Array.from(desiredKeywords).find((kw) => hay.includes(kw));
    if (matchedKeyword) {
      results.push({
        productId: prod.id,
        code: prod.code,
        name: prod.name,
        slug: prod.slug,
        reason: `Bổ trợ trực tiếp cho nhóm ${matchedKeyword} (khách chưa sở hữu).`,
        autoAddToCart: false,
      });
    }
    if (results.length >= (params.limit ?? 4)) break;
  }

  return results;
}

// =========================================================
// 3. DATA QUALITY SCANNER (Admin Data Quality Center)
// =========================================================

export interface DataQualityIssue {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  entity: 'product' | 'domain_extension' | 'blog' | 'order';
  code: string;
  message: string;
  recommendation: string;
}

export interface DataQualityReport {
  checkedAt: string;
  totalIssues: number;
  criticalCount: number;
  warningCount: number;
  issues: DataQualityIssue[];
}

export function runCatalogDataQualityScan(params: {
  products: Array<{
    id: string;
    code?: string;
    slug?: string;
    name?: string;
    plans?: Array<{ salePrice?: number }>;
    requiresQuote?: boolean;
  }>;
  domainExtensions?: Array<{
    id: string;
    tld?: string;
    registrationPrice?: number;
    renewalPrice?: number;
  }>;
  blogPosts?: Array<{ id: string; slug?: string; title?: string; category?: string }>;
}): DataQualityReport {
  const issues: DataQualityIssue[] = [];
  const seenCodes = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const p of params.products) {
    const code = (p.code || '').trim().toUpperCase();
    const slug = (p.slug || '').trim().toLowerCase();

    if (!code) {
      issues.push({
        id: `PRD-NO-CODE-${p.id}`,
        severity: 'critical',
        entity: 'product',
        code: p.id,
        message: `Sản phẩm "${p.name || p.id}" thiếu mã SKU.`,
        recommendation: 'Bổ sung mã SKU duy nhất trong Master Data.',
      });
    } else if (seenCodes.has(code)) {
      issues.push({
        id: `PRD-DUP-CODE-${p.id}`,
        severity: 'critical',
        entity: 'product',
        code,
        message: `Trùng lặp mã SKU "${code}" giữa nhiều sản phẩm.`,
        recommendation: 'Đổi mã SKU để tránh sai lệch Pricing & Commission.',
      });
    } else {
      seenCodes.add(code);
    }

    if (!slug) {
      issues.push({
        id: `PRD-NO-SLUG-${p.id}`,
        severity: 'warning',
        entity: 'product',
        code: code || p.id,
        message: `Sản phẩm "${p.name || p.id}" thiếu slug URL.`,
        recommendation: 'Khai báo slug chuẩn SEO không dấu.',
      });
    } else if (seenSlugs.has(slug)) {
      issues.push({
        id: `PRD-DUP-SLUG-${p.id}`,
        severity: 'critical',
        entity: 'product',
        code: slug,
        message: `Trùng lặp slug URL "/${slug}".`,
        recommendation: 'Đổi slug để tránh lỗi điều hướng chi tiết dịch vụ.',
      });
    } else {
      seenSlugs.add(slug);
    }

    if (!p.requiresQuote) {
      const hasValidPrice = (p.plans || []).some((pl) => typeof pl.salePrice === 'number' && pl.salePrice > 0);
      if (!hasValidPrice) {
        issues.push({
          id: `PRD-NO-PRICE-${p.id}`,
          severity: 'warning',
          entity: 'product',
          code: code || p.id,
          message: `Sản phẩm "${p.name || p.id}" không đánh dấu yêu cầu báo giá nhưng chưa có giá > 0.`,
          recommendation: 'Cập nhật bảng giá đã duyệt hoặc chuyển sang requiresQuote=true.',
        });
      }
    }
  }

  for (const ext of params.domainExtensions || []) {
    if (!ext.registrationPrice || ext.registrationPrice <= 0 || !ext.renewalPrice || ext.renewalPrice <= 0) {
      issues.push({
        id: `TLD-PRICE-${ext.id}`,
        severity: 'warning',
        entity: 'domain_extension',
        code: ext.tld || ext.id,
        message: `Đuôi tên miền ${ext.tld || ext.id} thiếu giá đăng ký hoặc giá gia hạn hợp lệ.`,
        recommendation: 'Bổ sung giá từ nhà đăng ký hoặc đánh dấu chuyển yêu cầu báo giá.',
      });
    }
  }

  const blogSlugs = new Set<string>();
  for (const b of params.blogPosts || []) {
    const slug = (b.slug || '').trim().toLowerCase();
    if (!slug) {
      issues.push({
        id: `BLOG-NO-SLUG-${b.id}`,
        severity: 'warning',
        entity: 'blog',
        code: b.id,
        message: `Bài viết "${b.title || b.id}" thiếu slug.`,
        recommendation: 'Bổ sung slug để hỗ trợ trang chi tiết 404 chính xác.',
      });
    } else if (blogSlugs.has(slug)) {
      issues.push({
        id: `BLOG-DUP-SLUG-${b.id}`,
        severity: 'critical',
        entity: 'blog',
        code: slug,
        message: `Trùng slug bài viết "${slug}".`,
        recommendation: 'Đổi slug duy nhất cho từng bài viết.',
      });
    } else {
      blogSlugs.add(slug);
    }
  }

  return {
    checkedAt: new Date().toISOString(),
    totalIssues: issues.length,
    criticalCount: issues.filter((i) => i.severity === 'critical').length,
    warningCount: issues.filter((i) => i.severity === 'warning').length,
    issues,
  };
}
