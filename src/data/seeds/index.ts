import { SCHEMA_VERSION } from '../../config/brand';
import type { NexoDatabase } from '../../types';
import { DEFAULT_CURRENCIES } from '../../utils/format';
import {
  SEED_BUSINESS_PACKAGES,
  SEED_CATEGORIES,
  SEED_ECOSYSTEM_PRODUCTS,
  SEED_PRODUCTS,
} from './catalogSeed';
import {
  SEED_BLOG_POSTS,
  SEED_CMS,
  SEED_COUPONS,
  SEED_FAQS,
  SEED_FEATURE_FLAGS,
  SEED_INDUSTRIES,
  SEED_INTEGRATIONS,
  SEED_KNOWLEDGE_ARTICLES,
  SEED_PORTFOLIO,
  SEED_PROMOTIONS,
} from './contentSeed';
import {
  SEED_ASSETS,
  SEED_AUDIT_LOGS,
  SEED_CAMPAIGNS,
  SEED_COMMISSIONS,
  SEED_CONTENTS,
  SEED_CUSTOMERS,
  SEED_DOWNLOADS,
  SEED_EMPLOYEES,
  SEED_LEADS,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_ORGANIZATIONS,
  SEED_PARTNERS,
  SEED_PAYOUT_REQUESTS,
  SEED_PROJECTS,
  SEED_QUOTATIONS,
  SEED_SUBSCRIPTIONS,
  SEED_TASKS,
  SEED_TICKETS,
  SEED_USERS,
} from './operationsSeed';
import { buildV11Extension } from './v11Seed';
import { buildV12Extension } from './v12Seed';

export function buildSeedDatabase(): NexoDatabase {
  const organizations = structuredClone(SEED_ORGANIZATIONS);
  const products = structuredClone(SEED_PRODUCTS);
  const partners = structuredClone(SEED_PARTNERS);
  const orders = structuredClone(SEED_ORDERS);
  const projects = structuredClone(SEED_PROJECTS);
  const subscriptions = structuredClone(SEED_SUBSCRIPTIONS);
  const v11 = buildV11Extension({
    partners,
    orders,
    projects,
    subscriptions,
    productIds: products.map((p) => p.id),
  });
  const v12 = buildV12Extension({
    partnerProfiles: v11.partnerProfiles,
    organizations,
    subscriptions,
    products,
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    seededAt: new Date().toISOString(),
    organizations,
    users: structuredClone(SEED_USERS),
    categories: structuredClone(SEED_CATEGORIES),
    products,
    businessPackages: structuredClone(SEED_BUSINESS_PACKAGES),
    ecosystemProducts: structuredClone(SEED_ECOSYSTEM_PRODUCTS),
    industries: structuredClone(SEED_INDUSTRIES),
    customers: structuredClone(SEED_CUSTOMERS),
    employees: structuredClone(SEED_EMPLOYEES),
    partners,
    leads: structuredClone(SEED_LEADS),
    quotations: structuredClone(SEED_QUOTATIONS),
    orders,
    subscriptions,
    assets: structuredClone(SEED_ASSETS),
    projects,
    tasks: structuredClone(SEED_TASKS),
    tickets: structuredClone(SEED_TICKETS),
    campaigns: structuredClone(SEED_CAMPAIGNS),
    contents: structuredClone(SEED_CONTENTS),
    commissions: structuredClone(SEED_COMMISSIONS),
    payoutRequests: structuredClone(SEED_PAYOUT_REQUESTS),
    coupons: structuredClone(SEED_COUPONS),
    promotions: structuredClone(SEED_PROMOTIONS),
    blogPosts: structuredClone(SEED_BLOG_POSTS),
    knowledgeArticles: structuredClone(SEED_KNOWLEDGE_ARTICLES),
    faqs: structuredClone(SEED_FAQS),
    portfolioItems: structuredClone(SEED_PORTFOLIO),
    downloads: structuredClone(SEED_DOWNLOADS),
    notifications: structuredClone(SEED_NOTIFICATIONS),
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
    integrations: structuredClone(SEED_INTEGRATIONS),
    savedSolutions: [],
    cms: structuredClone(SEED_CMS),
    cmsDraft: null,
    taxSettings: {
      defaultVatRate: 8,
      enabled: true,
      label: 'VAT (8% cấu hình Demo)',
    },
    currencies: structuredClone(DEFAULT_CURRENCIES),
    featureFlags: structuredClone(SEED_FEATURE_FLAGS),
    wishlistIds: ['PRD-005', 'PRD-031', 'PRD-113'],
    compareIds: [],
    recentlyViewedIds: ['PRD-005', 'PRD-011', 'PRD-051'],
    searchHistory: ['Business Hosting', 'ROAR Coffee', 'Website', 'n8n'],
    activePartnerReferralCode: null,
    v11,
    v12,
  };
}
