/**
 * Canonical Public Search Projection — NEXO ONE V3.6–V3.9 (P0 Security)
 *
 * Strictly guarantees FAIL-CLOSED public projection:
 * - Explicit publication evidence required (`isPublished === true`, `publicationStatus === 'PUBLISHED'`,
 *   or `status === 'published'`, or visible active category `isVisible === true && status === 'active'`).
 *   Missing metadata, `DRAFT`, `REVIEW`, `APPROVED` (without `PUBLISHED`), `ARCHIVED`, `PRIVATE`,
 *   `INTERNAL`, and `UNKNOWN` are ALL excluded.
 * - Explicit public pricing approval required: `undefined`/`null` is NEVER treated as approved.
 *   Requires published product, `requiresQuote === false`, `pricingModel !== 'custom_quote'`,
 *   explicit approval flag/rule status, valid effective window, valid currency & billing cycle,
 *   and finite positive price. Otherwise returns `CONTACT_FOR_QUOTE` (never `0`).
 * - Strips private/internal fields (costPrice, partnerPrice, supplierCost, internalNotes, etc.) from DTOs.
 * - Sanitized search history: strips emails, phone numbers, tokens, and overly long strings.
 */

import type { Category, Locale, Product } from '../types';
import { INDUSTRY_SOLUTIONS_25, INTEGRATION_REGISTRY } from '../data/ecosystemV2';
import { FREE_TOOLS_CATALOG } from '../data/seeds/contentSeed';
import { BUSINESS_SOLUTION_PACKAGES_10 } from '../data/superstoreV31';
import { normalizeVietnamese, matchesVietnameseSearch } from '../utils/vietnameseSearch';

export type PublicPriceStatus = 'APPROVED_PRICE' | 'CONTACT_FOR_QUOTE';

export interface PublicProductSearchItem {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  serviceType: string;
  subcategory: string;
  priceStatus: PublicPriceStatus;
  displayPrice: number | null;
  billingCycle: string;
  availability: 'available' | 'consultation_only';
  score: number;
}

export interface PublicCategorySearchItem {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  score: number;
}

export interface PublicEcosystemSearchItem {
  id: string;
  code: string;
  slug: string;
  name: string;
  category: string;
  status: string;
  availability: 'available' | 'coming_soon' | 'external_link';
  score: number;
}

export interface PublicPackageSearchItem {
  packageId: string;
  slug: string;
  name: string;
  segment: string;
  industryFocus: string;
  priceStatus: 'CONTACT_FOR_QUOTE';
  score: number;
}

export interface PublicIndustrySearchItem {
  id: string;
  code: string;
  slug: string;
  name: string;
  group: string;
  score: number;
}

export interface PublicToolSearchItem {
  code: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  score: number;
}

export interface PublicArticleSearchItem {
  id: string;
  title: string;
  kind: 'guide' | 'blog';
  href: string;
  score: number;
}

export interface PublicSearchFilters {
  categorySlug?: string;
  industryGroup?: string;
  availability?: 'all' | 'available' | 'consultation_only' | 'coming_soon';
  billingCycle?: 'all' | 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project' | 'custom_quote';
}

export interface PublicSearchResult {
  products: PublicProductSearchItem[];
  categories: PublicCategorySearchItem[];
  ecosystem: PublicEcosystemSearchItem[];
  packages: PublicPackageSearchItem[];
  industries: PublicIndustrySearchItem[];
  tools: PublicToolSearchItem[];
  articles: PublicArticleSearchItem[];
  totalCount: number;
}

export interface RawKnowledgeItem {
  id?: string;
  title: string;
  summary: string;
  status?: string;
  isPublished?: boolean;
  visibility?: string;
}

export interface RawBlogItem {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  status?: string;
  isPublished?: boolean;
  visibility?: string;
}

const DISALLOWED_STATUSES = new Set([
  'draft',
  'review',
  'pending_review',
  'approved', // APPROVED !== PUBLISHED (fail-closed)
  'archived',
  'deleted',
  'hidden',
  'private',
  'internal',
  'disabled',
  'inactive',
  'unpublished',
  'unknown',
]);

const ALLOWED_PUBLIC_VISIBILITIES = new Set(['public', 'published']);
const ALLOWED_PUBLIC_STATUSES = new Set(['published', 'active']);
const ALLOWED_PUBLIC_PRICE_TIERS = new Set(['retail', 'promotional']);
const VALID_PUBLIC_BILLING_CYCLES = new Set([
  'one_time',
  'monthly',
  'quarterly',
  'semi_annually',
  'annually',
  'biennially',
  'triennially',
  'project',
  'retainer',
]);

export type PublicEligibilityInput = {
  isPublished?: boolean;
  isVisible?: boolean;
  status?: string;
  publicationStatus?: string;
  visibility?: string;
  archived?: boolean;
};

/**
 * Explicit fail-closed publication policy (V3.9.2 §04).
 * Records missing explicit publication proof are DENIED.
 * Unknown visibility, unknown status, and conflicting metadata are ALL DENIED.
 * `APPROVED` is NEVER equated to `PUBLISHED`.
 */
export function isPubliclyEligibleRecord(rec: PublicEligibilityInput): boolean {
  if (!rec || typeof rec !== 'object') return false;
  if (rec.archived === true) return false;
  if (rec.isPublished === false) return false;
  if (rec.isVisible === false) return false;

  const vis = typeof rec.visibility === 'string' ? rec.visibility.trim().toLowerCase() : '';
  if (vis && !ALLOWED_PUBLIC_VISIBILITIES.has(vis)) return false;

  const pubStatus = typeof rec.publicationStatus === 'string' ? rec.publicationStatus.trim().toLowerCase() : '';
  if (pubStatus && pubStatus !== 'published') return false;

  const status = typeof rec.status === 'string' ? rec.status.trim().toLowerCase() : '';
  if (status && !ALLOWED_PUBLIC_STATUSES.has(status)) return false;

  // Reject conflicting metadata: explicit isPublished:true combined with non-published status/visibility handled above
  // Require explicit positive publication proof
  if (pubStatus === 'published') return true;
  if (status === 'published') return true;
  if (rec.isPublished === true) return true;
  if (rec.isVisible === true && status === 'active') return true;

  return false;
}

const VALID_PUBLIC_CURRENCIES = new Set(['VND', 'USD', 'EUR', 'JPY', 'CNY', 'SGD']);

export interface ProductPricingApprovalInput extends Product {
  publicationStatus?: string;
  visibility?: string;
  archived?: boolean;
  priceApproved?: boolean | null;
  approvedPricing?: boolean | null;
  priceRuleStatus?: string;
  priceRuleId?: string | null;
  priceRuleVersion?: number | string | null;
  priceTier?: string | null;
  approvedUnitPrice?: number | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  currency?: string;
  publicDisplayEligible?: boolean;
  supplierCost?: number;
  internalNotes?: string;
}

/**
 * Resolves the canonical public display price from an approved public pricing DTO.
 * Never returns 0, draft prices, partner/contract/reseller prices, or unapproved fallback prices.
 */
export function resolvePublicProductDisplayPrice(
  product: ProductPricingApprovalInput,
  nowMs: number = Date.now(),
  options: { requireCanonicalRulePrice?: boolean } = {}
): {
  priceStatus: PublicPriceStatus;
  displayPrice: number | null;
  currency: string | null;
  priceRuleId: string | null;
} {
  if (!isApprovedPublicProductPrice(product, nowMs, options)) {
    return { priceStatus: 'CONTACT_FOR_QUOTE', displayPrice: null, currency: null, priceRuleId: null };
  }
  const currency = typeof product.currency === 'string' ? product.currency.trim().toUpperCase() : '';
  const price =
    typeof product.approvedUnitPrice === 'number' && Number.isFinite(product.approvedUnitPrice) && product.approvedUnitPrice > 0
      ? product.approvedUnitPrice
      : options.requireCanonicalRulePrice
        ? null
        : product.basePrice;
  if (price === null || !Number.isFinite(price) || price <= 0) {
    return { priceStatus: 'CONTACT_FOR_QUOTE', displayPrice: null, currency: null, priceRuleId: null };
  }
  return {
    priceStatus: 'APPROVED_PRICE',
    displayPrice: price,
    currency,
    priceRuleId: typeof product.priceRuleId === 'string' ? product.priceRuleId : null,
  };
}

/**
 * Explicit fail-closed public pricing approval policy (V3.9.2 §02).
 * NEVER treats `undefined` or `null` approval flags as approved.
 * NEVER accepts missing or invalid currency.
 * NEVER exposes partner, contract, reseller, enterprise, or business tier pricing publicly.
 */
export function isApprovedPublicProductPrice(
  product: ProductPricingApprovalInput,
  nowMs: number = Date.now(),
  options: { requireCanonicalRulePrice?: boolean } = {}
): boolean {
  if (!isPubliclyEligibleRecord(product)) return false;
  if (product.requiresQuote === true) return false;
  if (product.pricingModel === 'custom_quote') return false;
  if (product.publicDisplayEligible === false) return false;

  const tier = typeof product.priceTier === 'string' ? product.priceTier.trim().toLowerCase() : '';
  if (tier && !ALLOWED_PUBLIC_PRICE_TIERS.has(tier)) return false;

  const ruleStatus = typeof product.priceRuleStatus === 'string' ? product.priceRuleStatus.trim().toUpperCase() : '';
  const hasExplicitApproval =
    product.priceApproved === true ||
    product.approvedPricing === true ||
    ruleStatus === 'APPROVED';
  if (!hasExplicitApproval) return false;

  if (product.priceApproved === false || product.approvedPricing === false) return false;
  if (ruleStatus && ruleStatus !== 'APPROVED') return false;

  // Effective window check (if provided)
  if (product.effectiveFrom) {
    const fromMs = Date.parse(product.effectiveFrom);
    if (!Number.isFinite(fromMs) || nowMs < fromMs) return false;
  }
  if (product.effectiveTo) {
    const toMs = Date.parse(product.effectiveTo);
    if (!Number.isFinite(toMs) || nowMs > toMs) return false;
  }

  // Currency is REQUIRED and must be in the explicit allowlist (V3.9.2 §02)
  const currency = typeof product.currency === 'string' ? product.currency.trim().toUpperCase() : '';
  if (!currency || !VALID_PUBLIC_CURRENCIES.has(currency)) return false;

  // Billing cycle check
  const primaryBilling = (product.plans?.[0]?.billingCycle || product.pricingModel || '').toString().toLowerCase();
  if (!primaryBilling || primaryBilling === 'custom_quote' || !VALID_PUBLIC_BILLING_CYCLES.has(primaryBilling)) {
    return false;
  }

  if (product.approvedUnitPrice !== undefined && product.approvedUnitPrice !== null) {
    return Number.isFinite(product.approvedUnitPrice) && product.approvedUnitPrice > 0;
  }
  if (options.requireCanonicalRulePrice) {
    return false;
  }
  return Number.isFinite(product.basePrice) && product.basePrice > 0;
}

/**
 * Ensures no private/commercial-internal fields leak into any public DTO.
 */
export const FORBIDDEN_PUBLIC_DTO_KEYS = [
  'costPrice',
  'internalNotes',
  'partnerPrice',
  'supplierCost',
  'unapprovedPricing',
  'privateContent',
  'customerData',
  'internalAttachments',
] as const;

function scoreMatch(haystack: string, query: string): number {
  const normH = normalizeVietnamese(haystack);
  const normQ = normalizeVietnamese(query);
  if (!normQ) return 0;
  let score = 0;
  if (normH === normQ) score += 100;
  else if (normH.startsWith(normQ)) score += 60;
  else if (normH.includes(normQ)) score += 35;
  else if (matchesVietnameseSearch(haystack, query)) score += 20;
  return score;
}

export function sanitizeSearchHistoryTerm(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > 64) return null;
  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(cleaned)) return null;
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length >= 8) return null;
  if (/^(sk-|pk-|AIza|eyJ|ghp_|xoxb-)/i.test(cleaned)) return null;
  if (/token=|apikey=|password=|secret=/i.test(cleaned)) return null;
  return cleaned;
}

export function executePublicSearch(params: {
  query: string;
  products: ProductPricingApprovalInput[];
  categories: Array<Category & { visibility?: string; publicationStatus?: string; archived?: boolean }>;
  knowledgeArticles: RawKnowledgeItem[];
  blogPosts: RawBlogItem[];
  solutionPackages?: ReadonlyArray<(typeof BUSINESS_SOLUTION_PACKAGES_10)[number]>;
  filters?: PublicSearchFilters;
  locale?: Locale;
  nowMs?: number;
}): PublicSearchResult {
  const q = params.query.trim();
  const filters = params.filters || {};
  const empty: PublicSearchResult = {
    products: [],
    categories: [],
    ecosystem: [],
    packages: [],
    industries: [],
    tools: [],
    articles: [],
    totalCount: 0,
  };
  if (!q) return empty;

  const visibleCategoryMap = new Map<string, Category>();
  for (const c of params.categories) {
    if (isPubliclyEligibleRecord(c)) {
      visibleCategoryMap.set(c.id, c);
    }
  }

  const products: PublicProductSearchItem[] = [];
  for (const p of params.products) {
    if (!isPubliclyEligibleRecord(p)) continue;
    const cat = visibleCategoryMap.get(p.categoryId);
    if (!cat) continue;
    if (filters.categorySlug && cat.slug !== filters.categorySlug) continue;
    const resolvedPrice = resolvePublicProductDisplayPrice(p, params.nowMs);
    const approved = resolvedPrice.priceStatus === 'APPROVED_PRICE';
    const availability: 'available' | 'consultation_only' = approved ? 'available' : 'consultation_only';
    if (filters.availability && filters.availability !== 'all' && filters.availability !== availability) {
      continue;
    }
    const primaryBilling = p.plans?.[0]?.billingCycle || (p.pricingModel === 'custom_quote' ? 'custom_quote' : p.pricingModel);
    if (filters.billingCycle && filters.billingCycle !== 'all' && primaryBilling !== filters.billingCycle) {
      continue;
    }
    const score = scoreMatch(`${p.name} ${p.nameEn} ${p.subcategory} ${p.code} ${cat.name}`, q);
    if (score <= 0) continue;
    products.push({
      id: p.id,
      code: p.code,
      name: p.name,
      nameEn: p.nameEn,
      slug: p.slug,
      categoryId: p.categoryId,
      categorySlug: cat.slug,
      categoryName: params.locale === 'en' ? cat.nameEn || cat.name : cat.name,
      serviceType: p.serviceType,
      subcategory: p.subcategory,
      priceStatus: resolvedPrice.priceStatus,
      displayPrice: resolvedPrice.displayPrice,
      billingCycle: primaryBilling,
      availability,
      score,
    });
  }
  products.sort((a, b) => b.score - a.score);
  const topProducts = products.slice(0, 6);

  const categories: PublicCategorySearchItem[] = [];
  for (const c of params.categories) {
    if (!isPubliclyEligibleRecord(c)) continue;
    const score = scoreMatch(`${c.name} ${c.nameEn} ${c.description}`, q);
    if (score <= 0) continue;
    categories.push({ id: c.id, slug: c.slug, name: c.name, nameEn: c.nameEn, score });
  }
  categories.sort((a, b) => b.score - a.score);
  const topCategories = categories.slice(0, 4);

  const ecosystem: PublicEcosystemSearchItem[] = [];
  for (const e of INTEGRATION_REGISTRY) {
    if (DISALLOWED_STATUSES.has(e.status.toLowerCase())) continue;
    const avail: 'available' | 'coming_soon' | 'external_link' =
      e.status === 'Coming Soon' ? 'coming_soon' : e.publicWebsiteUrl ? 'external_link' : 'available';
    if (
      filters.availability &&
      filters.availability !== 'all' &&
      filters.availability !== avail &&
      !(filters.availability === 'available' && avail === 'external_link')
    ) {
      continue;
    }
    const score = scoreMatch(`${e.name} ${e.category} ${e.summary} ${e.code}`, q);
    if (score <= 0) continue;
    ecosystem.push({
      id: e.id,
      code: e.code,
      slug: e.slug,
      name: e.name,
      category: e.category,
      status: e.status,
      availability: avail,
      score,
    });
  }
  ecosystem.sort((a, b) => b.score - a.score);
  const topEcosystem = ecosystem.slice(0, 4);

  const sourcePackages = params.solutionPackages ?? BUSINESS_SOLUTION_PACKAGES_10;
  const packages: PublicPackageSearchItem[] = [];
  for (const pkg of sourcePackages) {
    if (filters.billingCycle && filters.billingCycle !== 'all' && pkg.billingCycle !== filters.billingCycle) continue;
    const score = scoreMatch(`${pkg.name} ${pkg.segment} ${pkg.industryFocus} ${pkg.scopeSummary} ${pkg.packageId}`, q);
    if (score <= 0) continue;
    packages.push({
      packageId: pkg.packageId,
      slug: pkg.slug,
      name: pkg.name,
      segment: pkg.segment,
      industryFocus: pkg.industryFocus,
      priceStatus: 'CONTACT_FOR_QUOTE',
      score,
    });
  }
  packages.sort((a, b) => b.score - a.score);
  const topPackages = packages.slice(0, 3);

  const industries: PublicIndustrySearchItem[] = [];
  for (const ind of INDUSTRY_SOLUTIONS_25) {
    if (filters.industryGroup && ind.group !== filters.industryGroup) continue;
    const score = scoreMatch(`${ind.name} ${ind.group} ${ind.summary} ${ind.code}`, q);
    if (score <= 0) continue;
    industries.push({ id: ind.id, code: ind.code, slug: ind.slug, name: ind.name, group: ind.group, score });
  }
  industries.sort((a, b) => b.score - a.score);
  const topIndustries = industries.slice(0, 4);

  const tools: PublicToolSearchItem[] = [];
  for (const t of FREE_TOOLS_CATALOG) {
    const score = scoreMatch(`${t.name} ${t.description} ${t.category}`, q);
    if (score <= 0) continue;
    tools.push({ code: t.code, slug: t.slug, name: t.name, description: t.description, category: t.category, score });
  }
  tools.sort((a, b) => b.score - a.score);
  const topTools = tools.slice(0, 4);

  const guideItems: PublicArticleSearchItem[] = [];
  params.knowledgeArticles.forEach((k, idx) => {
    if (!isPubliclyEligibleRecord(k)) return;
    const score = scoreMatch(`${k.title} ${k.summary}`, q);
    if (score <= 0) return;
    guideItems.push({ id: k.id || `guide-${idx}`, title: k.title, kind: 'guide', href: '/knowledge-base', score });
  });
  guideItems.sort((a, b) => b.score - a.score);

  const blogItems: PublicArticleSearchItem[] = [];
  params.blogPosts.forEach((b, idx) => {
    if (!isPubliclyEligibleRecord(b)) return;
    const score = scoreMatch(`${b.title} ${b.excerpt}`, q);
    if (score <= 0) return;
    blogItems.push({ id: b.id || `blog-${idx}`, title: b.title, kind: 'blog', href: `/blog/${b.slug}`, score });
  });
  blogItems.sort((a, b) => b.score - a.score);

  const articles = [...guideItems.slice(0, 3), ...blogItems.slice(0, 3)].sort((a, b) => b.score - a.score);
  const totalCount =
    topProducts.length +
    topCategories.length +
    topEcosystem.length +
    topPackages.length +
    topIndustries.length +
    topTools.length +
    articles.length;

  return {
    products: topProducts,
    categories: topCategories,
    ecosystem: topEcosystem,
    packages: topPackages,
    industries: topIndustries,
    tools: topTools,
    articles,
    totalCount,
  };
}
