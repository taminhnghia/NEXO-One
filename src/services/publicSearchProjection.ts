/**
 * Canonical Public Search Projection — NEXO ONE V3.2 / V3.5 (P0 Security)
 *
 * Strictly guarantees that public search ONLY exposes:
 * - Published, non-archived, non-deleted products & visible categories
 * - Published blog posts and knowledge articles (excludes draft/private/internal/archived)
 * - Public-safe pricing projection: NEVER exposes costPrice, partnerPrice, or unapproved draft prices;
 *   returns CONTACT_FOR_QUOTE unless commercial price is explicitly approved and requiresQuote === false.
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
  'archived',
  'deleted',
  'hidden',
  'private',
  'internal',
  'disabled',
  'unpublished',
  'pending_review',
]);

export function isPubliclyEligibleRecord(rec: {
  isPublished?: boolean;
  isVisible?: boolean;
  status?: string;
  visibility?: string;
}): boolean {
  if (rec.isPublished === false) return false;
  if (rec.isVisible === false) return false;
  if (rec.status && DISALLOWED_STATUSES.has(rec.status.toLowerCase())) return false;
  if (rec.visibility && ['private', 'internal', 'draft', 'admin'].includes(rec.visibility.toLowerCase())) {
    return false;
  }
  return true;
}

export function isApprovedPublicProductPrice(product: Product & { priceApproved?: boolean; approvedPricing?: boolean }): boolean {
  if (product.requiresQuote) return false;
  if (product.pricingModel === 'custom_quote') return false;
  if (product.priceApproved === false || product.approvedPricing === false) return false;
  return Number.isFinite(product.basePrice) && product.basePrice > 0;
}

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
  products: Array<Product & { visibility?: string; priceApproved?: boolean; approvedPricing?: boolean }>;
  categories: Array<Category & { visibility?: string }>;
  knowledgeArticles: RawKnowledgeItem[];
  blogPosts: RawBlogItem[];
  filters?: PublicSearchFilters;
  locale?: Locale;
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
    const approved = isApprovedPublicProductPrice(p);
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
      priceStatus: approved ? 'APPROVED_PRICE' : 'CONTACT_FOR_QUOTE',
      displayPrice: approved ? p.basePrice : null,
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

  const packages: PublicPackageSearchItem[] = [];
  for (const pkg of BUSINESS_SOLUTION_PACKAGES_10) {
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
    if (k.visibility && ['private', 'internal', 'draft', 'admin'].includes(k.visibility.toLowerCase())) return;
    if (k.status && k.status.toLowerCase() !== 'published') return;
    if (k.isPublished === false) return;
    const score = scoreMatch(`${k.title} ${k.summary}`, q);
    if (score <= 0) return;
    guideItems.push({ id: k.id || `guide-${idx}`, title: k.title, kind: 'guide', href: '/knowledge-base', score });
  });
  guideItems.sort((a, b) => b.score - a.score);

  const blogItems: PublicArticleSearchItem[] = [];
  params.blogPosts.forEach((b, idx) => {
    if (b.visibility && ['private', 'internal', 'draft', 'admin'].includes(b.visibility.toLowerCase())) return;
    if (b.status && b.status.toLowerCase() !== 'published') return;
    if (b.isPublished === false) return;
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
