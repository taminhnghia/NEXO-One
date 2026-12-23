import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { AuthenticatedActor } from '../server/lib/auth';
import {
  assertActiveOrgMembership,
  assertResourceAccess,
  getVerifiedActiveOrgIds,
  hasActiveVerifiedOrgMembership,
  hasOrgPermission,
  resolveScopedOrganizationId,
} from '../server/lib/authorization';
import {
  executePublicSearch,
  isApprovedPublicProductPrice,
  sanitizeSearchHistoryTerm,
} from '../src/services/publicSearchProjection';
import { TRANSLATIONS } from '../src/data/translations';
import {
  canCompleteWorkOrderMilestone,
  canTransitionCommission,
  evaluateCrossSellRecommendations,
  evaluateCustomerHealthScore,
  OWNER_ENV_REQUIREMENTS_V35,
  prepareEcosystemLeadHandoff,
  runDryRunMigrationV31ToV35,
} from '../src/data/businessEngineV35';
import type { Category, Product } from '../src/types';

function makeActor(overrides: Partial<AuthenticatedActor> = {}): AuthenticatedActor {
  return {
    uid: 'user-1',
    email: 'user@nexoone.asia',
    emailVerified: true,
    displayName: 'Test User',
    role: 'individual_customer',
    isSuperAdmin: false,
    isAuthenticated: true,
    status: 'active',
    organizationId: 'ORG-01',
    memberOrgIds: ['ORG-01'],
    orgRoles: { 'ORG-01': 'employee' },
    orgMembershipStatuses: { 'ORG-01': 'active' },
    partnerIds: [],
    ...overrides,
  };
}

describe('V3.2 P0 Fail-Closed Authorization', () => {
  it('denies organization membership when orgMembershipStatuses entry is missing', () => {
    const actor = makeActor({ orgMembershipStatuses: {} });
    expect(hasActiveVerifiedOrgMembership(actor, 'ORG-01')).toBe(false);
    expect(getVerifiedActiveOrgIds(actor)).toEqual([]);
    expect(() => resolveScopedOrganizationId(actor, 'ORG-01')).toThrow();
  });

  it('denies revoked, suspended, and invited org memberships', () => {
    for (const st of ['revoked', 'suspended', 'invited'] as const) {
      const actor = makeActor({ orgMembershipStatuses: { 'ORG-01': st } });
      expect(hasActiveVerifiedOrgMembership(actor, 'ORG-01')).toBe(false);
      expect(() =>
        assertResourceAccess(actor, { organizationId: 'ORG-01' }, { readAllPermission: 'orders:read_all' })
      ).toThrow();
    }
  });

  it('blocks role bleed across organizations (ORG-01 manager cannot manage ORG-02)', () => {
    const actor = makeActor({
      role: 'sales_manager',
      memberOrgIds: ['ORG-01', 'ORG-02'],
      orgRoles: { 'ORG-01': 'sales_manager', 'ORG-02': 'employee' },
      orgMembershipStatuses: { 'ORG-01': 'active', 'ORG-02': 'active' },
    });
    expect(hasOrgPermission(actor, 'ORG-01', 'quotes:approve')).toBe(true);
    expect(hasOrgPermission(actor, 'ORG-02', 'quotes:approve')).toBe(false);
    expect(() =>
      assertResourceAccess(actor, { organizationId: 'ORG-02' }, { readAllPermission: 'quotes:approve' })
    ).toThrow();
  });

  it('never fabricates a default employee role inside assertActiveOrgMembership', () => {
    const actor = makeActor({
      memberOrgIds: ['ORG-01'],
      orgRoles: {},
      orgMembershipStatuses: { 'ORG-01': 'active' },
    });
    expect(() => assertActiveOrgMembership(actor, 'ORG-01')).toThrow();
  });

  it('refuses unverified actor.organizationId fallback in resolveScopedOrganizationId', () => {
    const actor = makeActor({
      organizationId: 'ORG-SPOOF',
      memberOrgIds: [],
      orgRoles: {},
      orgMembershipStatuses: {},
    });
    expect(() => resolveScopedOrganizationId(actor, null)).toThrow();
  });
});

describe('V3.2 P0 Public Search Projection & Pricing Safety', () => {
  const sampleCategories: Category[] = [
    {
      id: 'CAT-A',
      code: 'A',
      slug: 'hosting',
      name: 'Hosting',
      nameEn: 'Hosting',
      description: 'Web hosting',
      icon: 'Server',
      sortOrder: 1,
      isFeatured: true,
      isVisible: true,
      status: 'active',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'CAT-HIDDEN',
      code: 'H',
      slug: 'internal-only',
      name: 'Hidden Cat',
      nameEn: 'Hidden Cat',
      description: 'Internal',
      icon: 'Server',
      sortOrder: 2,
      isFeatured: false,
      isVisible: false,
      status: 'draft',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const baseProd = (overrides: Partial<Product>): Product => ({
    id: 'P1',
    code: 'PRD-001',
    slug: 'business-hosting',
    name: 'Business Hosting',
    nameEn: 'Business Hosting',
    categoryId: 'CAT-A',
    subcategory: 'Shared',
    serviceType: 'HOSTING',
    pricingModel: 'monthly',
    shortDescription: 'Fast hosting',
    fullDescription: 'Fast hosting',
    targetAudience: ['SME'],
    basePrice: 150000,
    costPrice: 50000,
    setupFee: 0,
    renewalPrice: 150000,
    partnerPrice: 100000,
    requiresQuote: false,
    isFeatured: true,
    isBestSeller: false,
    isNew: false,
    isPublished: true,
    plans: [],
    attributes: [],
    addons: [],
    deliverables: [],
    onboardingQuestions: [],
    faqs: [],
    tags: [],
    status: 'active',
    createdAt: '',
    updatedAt: '',
    ...overrides,
  });

  it('excludes draft/archived products, hidden categories, and unpublished blog/knowledge items', () => {
    const res = executePublicSearch({
      query: 'hosting',
      categories: sampleCategories,
      products: [
        baseProd({ id: 'P-PUB', name: 'Hosting Public' }),
        baseProd({ id: 'P-DRAFT', name: 'Hosting Draft', isPublished: false }),
        baseProd({ id: 'P-ARCH', name: 'Hosting Archived', status: 'archived' }),
        baseProd({ id: 'P-HIDCAT', name: 'Hosting Secret Cat', categoryId: 'CAT-HIDDEN' }),
        baseProd({ id: 'P-QUOTE', name: 'Hosting Quote Only', requiresQuote: true, basePrice: 999999 }),
      ],
      knowledgeArticles: [
        { id: 'K1', title: 'Hosting Guide Live', summary: 'Guide', status: 'published' },
        { id: 'K2', title: 'Hosting Guide Draft', summary: 'Secret', status: 'draft' },
      ],
      blogPosts: [
        { id: 'B1', slug: 'live', title: 'Hosting Blog Live', excerpt: 'Live', status: 'published' },
        { id: 'B2', slug: 'draft', title: 'Hosting Blog Draft', excerpt: 'Draft', status: 'draft' },
      ],
    });

    expect(res.products.map((p) => p.id).sort()).toEqual(['P-PUB', 'P-QUOTE']);
    const quoteItem = res.products.find((p) => p.id === 'P-QUOTE');
    expect(quoteItem?.priceStatus).toBe('CONTACT_FOR_QUOTE');
    expect(quoteItem?.displayPrice).toBeNull();
    expect(res.articles.map((a) => a.id).sort()).toEqual(['B1', 'K1']);
  });

  it('rejects unapproved, missing-approval, or custom_quote product prices from public display', () => {
    expect(isApprovedPublicProductPrice({ ...baseProd({}), requiresQuote: true })).toBe(false);
    expect(isApprovedPublicProductPrice({ ...baseProd({}), pricingModel: 'custom_quote' })).toBe(false);
    expect(isApprovedPublicProductPrice({ ...baseProd({}), priceApproved: false })).toBe(false);
    // V3.6 P0: missing approval flag (undefined) must NEVER be treated as approved!
    expect(isApprovedPublicProductPrice(baseProd({ basePrice: 200000 }))).toBe(false);
    // V3.9.3 Mega 16 §03: raw basePrice alone is NEVER accepted publicly
    expect(
      isApprovedPublicProductPrice({ ...baseProd({ basePrice: 200000 }), priceApproved: true, currency: 'VND' })
    ).toBe(false);
    expect(
      isApprovedPublicProductPrice({
        ...baseProd({ basePrice: 200000 }),
        priceApproved: true,
        currency: 'VND',
        approvedUnitPrice: 200000,
      })
    ).toBe(true);
  });

  it('sanitizes PII and tokens from search history', () => {
    expect(sanitizeSearchHistoryTerm('user@company.com')).toBeNull();
    expect(sanitizeSearchHistoryTerm('0901234567')).toBeNull();
    expect(sanitizeSearchHistoryTerm('sk-secret-token-12345')).toBeNull();
    expect(sanitizeSearchHistoryTerm('Business Hosting')).toBe('Business Hosting');
  });
});

describe('Pure VI / EN / ZH / JP Localization Parity', () => {
  it('ensures zh and ja contain zero copied English UI strings from en for key sections', () => {
    const { en, zh, ja, vi } = TRANSLATIONS;
    expect(zh.nav.solutions).not.toBe(en.nav.solutions);
    expect(ja.nav.solutions).not.toBe(en.nav.solutions);
    expect(zh.searchModal.placeholder).not.toBe(en.searchModal.placeholder);
    expect(ja.searchModal.placeholder).not.toBe(en.searchModal.placeholder);
    expect(zh.footer.tagline).not.toBe(en.footer.tagline);
    expect(ja.footer.tagline).not.toBe(en.footer.tagline);
    expect(zh.home.directoryHeading).not.toBe(en.home.directoryHeading);
    expect(ja.home.directoryHeading).not.toBe(en.home.directoryHeading);
    expect(zh.hero.slides).toHaveLength(3);
    expect(ja.hero.slides).toHaveLength(3);
    expect(vi.hero.slides).toHaveLength(3);
    expect(en.hero.slides).toHaveLength(3);
    for (let i = 0; i < 3; i += 1) {
      expect(zh.hero.slides[i].title).not.toBe(en.hero.slides[i].title);
      expect(ja.hero.slides[i].title).not.toBe(en.hero.slides[i].title);
      expect(vi.hero.slides[i].title).not.toBe(en.hero.slides[i].title);
    }
  });
});

describe('V3.3–V3.5 Business Engine & Governance', () => {
  it('evaluates deterministic cross-sell rules', () => {
    const webRecs = evaluateCrossSellRecommendations('Thiết kế website bán hàng');
    expect(webRecs.some((r) => r.slugOrId === 'socivi')).toBe(true);
    expect(webRecs.some((r) => r.slugOrId === 'domains')).toBe(true);
    const hrRecs = evaluateCrossSellRecommendations('hiring platform');
    expect(hrRecs.some((r) => r.slugOrId === 'viecai')).toBe(true);
  });

  it('requires verified server-side ConsentRecord and defaults to MANUAL_HANDOFF when API not verified live', () => {
    const deniedBoolOnly = prepareEcosystemLeadHandoff({
      leadId: 'L1',
      targetEcosystemSlug: 'socivi',
      customerConsentGiven: true,
      consentTimestamp: '2026-12-23T00:00:00Z',
      apiEndpointConfigured: false,
      minimalContact: { displayName: 'A', needSummary: 'Automation' },
    });
    expect(deniedBoolOnly.allowed).toBe(false);
    expect(deniedBoolOnly.state).toBe('CONSENT_REQUIRED');

    const ok = prepareEcosystemLeadHandoff({
      leadId: 'L1',
      targetEcosystemSlug: 'socivi',
      consentRecord: {
        consentId: 'CNS-001',
        customerIdentity: 'cust-1',
        targetEcosystemSlug: 'socivi',
        purpose: 'lead_handoff',
        dataScope: ['displayName', 'needSummary'],
        consentTimestamp: '2026-12-23T00:00:00Z',
        consentVersion: '1.0',
      },
      apiEndpointVerifiedLive: false,
      minimalContact: { displayName: 'A', needSummary: 'Automation' },
    });
    expect(ok.allowed).toBe(true);
    expect(ok.mode).toBe('MANUAL_HANDOFF');
  });

  it('locks real commission payouts in pre-commercial mode using trusted server lock', () => {
    expect(canTransitionCommission('PAYABLE', 'PAID', { trustedServerLock: { realPayoutEnabled: false } }).allowed).toBe(false);
    expect(canTransitionCommission('PAYABLE', 'PAID', { trustedServerLock: { realPayoutEnabled: true } }).allowed).toBe(true);
    expect(canTransitionCommission('ESTIMATED', 'PAID').allowed).toBe(false);
  });

  it('returns INSUFFICIENT_DATA for missing customer health metrics', () => {
    const res = evaluateCustomerHealthScore({
      verifiedActiveServicesCount: null,
      verifiedOpenOverdueTickets: 0,
      verifiedDaysSinceLastTouchpoint: 5,
      verifiedRenewalOnTimeRate: 1,
    });
    expect(res.status).toBe('INSUFFICIENT_DATA');
    expect(res.score).toBeNull();
  });

  it('blocks Work Order milestone completion without APPROVED structured evidence record', () => {
    expect(
      canCompleteWorkOrderMilestone({
        workOrderId: 'WO-1',
        organizationId: 'ORG-1',
        milestoneId: 'M1',
        requiresEvidence: true,
        evidenceUrls: ['https://evil.example/fake'],
        targetState: 'COMPLETED',
      }).allowed
    ).toBe(false);
    expect(
      canCompleteWorkOrderMilestone({
        workOrderId: 'WO-1',
        organizationId: 'ORG-1',
        milestoneId: 'M1',
        requiresEvidence: true,
        evidenceRecords: [
          {
            attachmentId: 'ATT-1',
            workOrderId: 'WO-1',
            organizationId: 'ORG-1',
            uploadedBy: 'staff-1',
            uploadedAt: '2026-12-23T00:00:00Z',
            fileType: 'application/pdf',
            storageRef: 'work-orders/WO-1/acceptance-m1.pdf',
            reviewStatus: 'APPROVED',
          },
        ],
        targetState: 'COMPLETED',
      }).allowed
    ).toBe(true);
  });

  it('runs idempotent dry-run migration V3.1->V3.5 and classifies owner env tiers', () => {
    const mig = runDryRunMigrationV31ToV35(['A', 'B'], ['A', 'B', 'C']);
    expect(mig.dryRun).toBe(true);
    expect(mig.created).toBe(1);
    expect(mig.skipped).toBe(2);
    expect(OWNER_ENV_REQUIREMENTS_V35.some((r) => r.tier === 'REQUIRED_NOW')).toBe(true);
    expect(OWNER_ENV_REQUIREMENTS_V35.some((r) => r.tier === 'COMMERCIAL_ONLY')).toBe(true);
  });
});

describe('Vercel Hobby & Pre-Commercial Safety Locks', () => {
  it('keeps serverless api/ file count <= 12 and index.html noindex, nofollow', () => {
    const apiDir = path.resolve(process.cwd(), 'api');
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });
    const apiFiles = walk(apiDir);
    expect(apiFiles.length).toBeLessThanOrEqual(12);

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html.toLowerCase()).toContain('noindex');
    expect(html.toLowerCase()).toContain('nofollow');
  });
});
