import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { AuthenticatedActor } from '../server/lib/auth';
import {
  assertResourceAccess,
  hasActiveVerifiedPartnerMembership,
  rejectSpoofedRoleClaim,
} from '../server/lib/authorization';
import {
  executePublicSearch,
  FORBIDDEN_PUBLIC_DTO_KEYS,
  isApprovedPublicProductPrice,
  isPubliclyEligibleRecord,
} from '../src/services/publicSearchProjection';
import {
  canCompleteWorkOrderMilestone,
  canTransitionCommission,
  evaluateCrossSellRecommendations,
  evaluateCustomerHealthScore,
  OWNER_ENV_REQUIREMENTS_V39,
  prepareEcosystemLeadHandoff,
  runDryRunMigrationV36ToV39,
  validateWebhookDeliveryEnvelope,
} from '../src/data/businessEngineV35';
import type { Category, Product } from '../src/types';

function makeProduct(overrides: Partial<Product> & Record<string, unknown> = {}): Product & Record<string, unknown> {
  return {
    id: 'PRD-TEST-1',
    code: 'PRD-001',
    slug: 'test-hosting',
    name: 'Test Hosting',
    nameEn: 'Test Hosting',
    categoryId: 'CAT-PUB',
    subcategory: 'Cloud',
    serviceType: 'HOSTING',
    pricingModel: 'monthly',
    shortDescription: 'Fast hosting',
    fullDescription: 'Fast hosting',
    targetAudience: ['SME'],
    basePrice: 200000,
    costPrice: 50000,
    setupFee: 0,
    renewalPrice: 200000,
    partnerPrice: 120000,
    requiresQuote: false,
    isFeatured: false,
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
  };
}

const PUB_CAT: Category = {
  id: 'CAT-PUB',
  code: 'PUB',
  slug: 'hosting',
  name: 'Hosting',
  nameEn: 'Hosting',
  description: 'Hosting',
  icon: 'Server',
  sortOrder: 1,
  isFeatured: true,
  isVisible: true,
  status: 'active',
  createdAt: '',
  updatedAt: '',
};

const HIDDEN_CAT: Category = {
  ...PUB_CAT,
  id: 'CAT-HID',
  code: 'HID',
  slug: 'hidden',
  isVisible: false,
  status: 'draft',
};

function makeActor(overrides: Partial<AuthenticatedActor> = {}): AuthenticatedActor {
  return {
    uid: 'u1',
    email: 'u1@nexoone.asia',
    emailVerified: true,
    displayName: 'U1',
    role: 'individual_customer',
    isSuperAdmin: false,
    isAuthenticated: true,
    status: 'active',
    organizationId: 'ORG-1',
    memberOrgIds: ['ORG-1'],
    orgRoles: { 'ORG-1': 'employee' },
    orgMembershipStatuses: { 'ORG-1': 'active' },
    partnerIds: [],
    partnerMembershipStatuses: {},
    ...overrides,
  };
}

describe('V3.6 P0 — Fail-Closed Publication & Explicit Public Pricing Approval', () => {
  it('blocks records missing publication proof and never equates APPROVED with PUBLISHED', () => {
    expect(isPubliclyEligibleRecord({})).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'DRAFT' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'REVIEW' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'APPROVED' })).toBe(false);
    expect(isPubliclyEligibleRecord({ publicationStatus: 'APPROVED' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'ARCHIVED' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'PRIVATE' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'INTERNAL' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'UNKNOWN' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'published', visibility: 'private' })).toBe(false);
    expect(isPubliclyEligibleRecord({ status: 'published' })).toBe(true);
    expect(isPubliclyEligibleRecord({ publicationStatus: 'PUBLISHED' })).toBe(true);
    expect(isPubliclyEligibleRecord({ isVisible: true, status: 'active' })).toBe(true);
  });

  it('rejects missing price approval, expired rule, future rule, or invalid currency', () => {
    const now = Date.parse('2026-12-23T00:00:00Z');
    expect(isApprovedPublicProductPrice(makeProduct(), now)).toBe(false);
    expect(isApprovedPublicProductPrice(makeProduct({ priceApproved: undefined }), now)).toBe(false);
    expect(isApprovedPublicProductPrice(makeProduct({ priceApproved: null }), now)).toBe(false);
    expect(
      isApprovedPublicProductPrice(
        makeProduct({ priceApproved: true, effectiveTo: '2026-12-01T00:00:00Z' }),
        now
      )
    ).toBe(false);
    expect(
      isApprovedPublicProductPrice(
        makeProduct({ priceApproved: true, effectiveFrom: '2027-01-01T00:00:00Z' }),
        now
      )
    ).toBe(false);
    expect(
      isApprovedPublicProductPrice(
        makeProduct({ priceApproved: true, currency: 'BAD' }),
        now
      )
    ).toBe(false);
    expect(
      isApprovedPublicProductPrice(
        makeProduct({
          priceApproved: true,
          priceRuleStatus: 'APPROVED',
          approvedUnitPrice: 250000,
          effectiveFrom: '2026-01-01T00:00:00Z',
          effectiveTo: '2027-12-31T00:00:00Z',
          currency: 'VND',
        }),
        now
      )
    ).toBe(true);
  });

  it('hides hidden categories and strips forbidden private commercial keys from public search DTO', () => {
    const res = executePublicSearch({
      query: 'hosting',
      categories: [PUB_CAT, HIDDEN_CAT],
      products: [
        makeProduct({
          id: 'P1',
          name: 'Hosting Alpha',
          costPrice: 12345,
          partnerPrice: 23456,
          supplierCost: 11111,
          internalNotes: 'secret margin',
        }),
        makeProduct({ id: 'P2', name: 'Hosting Hidden Cat', categoryId: 'CAT-HID' }),
      ],
      knowledgeArticles: [],
      blogPosts: [],
    });
    expect(res.products.map((p) => p.id)).toEqual(['P1']);
    const dtoKeys = Object.keys(res.products[0]);
    for (const key of FORBIDDEN_PUBLIC_DTO_KEYS) {
      expect(dtoKeys).not.toContain(key);
    }
  });
});

describe('V3.6 P0 — Partner & Spoofed Claim Authorization Hardening', () => {
  it('blocks revoked/suspended/expired partner memberships even if listed in partnerIds', () => {
    for (const st of ['revoked', 'suspended', 'expired'] as const) {
      const actor = makeActor({
        partnerIds: ['PTN-1'],
        partnerMembershipStatuses: { 'PTN-1': st },
      });
      expect(hasActiveVerifiedPartnerMembership(actor, 'PTN-1')).toBe(false);
      expect(() =>
        assertResourceAccess(actor, { organizationId: 'ORG-OTHER', partnerId: 'PTN-1' }, { allowPartnerMember: true })
      ).toThrow();
    }
  });

  it('allows active verified partner membership and rejects spoofed commercial/role claims', () => {
    const activePartner = makeActor({
      partnerIds: ['PTN-1'],
      partnerMembershipStatuses: { 'PTN-1': 'active' },
    });
    expect(hasActiveVerifiedPartnerMembership(activePartner, 'PTN-1')).toBe(true);
    expect(() => rejectSpoofedRoleClaim({ realPayoutEnabled: true })).toThrow();
    expect(() => rejectSpoofedRoleClaim({ priceApproved: true })).toThrow();
    expect(() => rejectSpoofedRoleClaim({ customerConsentGiven: true })).toThrow();
    expect(() => rejectSpoofedRoleClaim({ orgMembershipStatuses: { 'ORG-1': 'active' } })).toThrow();
  });
});

describe('V3.7–V3.8 — Multilingual Cross-Sell, Consent, Webhook, Health, Evidence & Migration', () => {
  it('matches Vietnamese (có dấu & không dấu), EN, ZH, and JA cross-sell synonyms', () => {
    expect(evaluateCrossSellRecommendations('Thiết kế web bán hàng online').some((r) => r.slugOrId === 'socivi')).toBe(true);
    expect(evaluateCrossSellRecommendations('thiet ke web ban hang').some((r) => r.slugOrId === 'domains')).toBe(true);
    expect(evaluateCrossSellRecommendations('quản lý khách sạn homestay').some((r) => r.slugOrId === 'ntrip')).toBe(true);
    expect(evaluateCrossSellRecommendations('招聘 人事 系统').some((r) => r.slugOrId === 'viecai')).toBe(true);
    expect(evaluateCrossSellRecommendations('ウェブサイト ECサイト').some((r) => r.slugOrId === 'hosting')).toBe(true);
    expect(evaluateCrossSellRecommendations('quản trị kho kế toán doanh nghiệp').some((r) => r.slugOrId === 'vinaoffice')).toBe(true);
  });

  it('rejects revoked, mismatched, and duplicate Ecosystem Lead Handoffs', () => {
    const revoked = prepareEcosystemLeadHandoff({
      leadId: 'L1',
      targetEcosystemSlug: 'ntrip',
      consentRecord: {
        consentId: 'C1',
        customerIdentity: 'cust-1',
        targetEcosystemSlug: 'ntrip',
        purpose: 'handoff',
        dataScope: ['displayName'],
        consentTimestamp: '2026-12-23T00:00:00Z',
        consentVersion: '1.0',
        revokedAt: '2026-12-23T01:00:00Z',
      },
      minimalContact: { displayName: 'A', needSummary: 'Booking' },
    });
    expect(revoked.allowed).toBe(false);

    const dup = prepareEcosystemLeadHandoff({
      leadId: 'L1',
      targetEcosystemSlug: 'ntrip',
      existingHandoffKeys: ['L1::ntrip'],
      consentRecord: {
        consentId: 'C2',
        customerIdentity: 'cust-1',
        targetEcosystemSlug: 'ntrip',
        purpose: 'handoff',
        dataScope: ['displayName'],
        consentTimestamp: '2026-12-23T00:00:00Z',
        consentVersion: '1.0',
      },
      minimalContact: { displayName: 'A', needSummary: 'Booking' },
    });
    expect(dup.allowed).toBe(false);
    expect(dup.reason).toContain('Duplicate');
  });

  it('validates webhook timestamp replay window and idempotency key', () => {
    const now = Date.parse('2026-12-23T00:00:00Z');
    expect(
      validateWebhookDeliveryEnvelope({
        signatureHeader: 'sha256=abcdef',
        idempotencyKey: 'idem-key-0001',
        timestampHeader: '2026-12-22T23:58:00Z',
        nowMs: now,
      }).valid
    ).toBe(true);
    expect(
      validateWebhookDeliveryEnvelope({
        signatureHeader: 'sha256=abcdef',
        idempotencyKey: 'idem-key-0001',
        timestampHeader: '2026-12-22T20:00:00Z',
        nowMs: now,
      }).valid
    ).toBe(false);
    expect(
      validateWebhookDeliveryEnvelope({
        signatureHeader: 'sha256=abcdef',
        idempotencyKey: 'idem-key-0001',
        timestampHeader: '2026-12-22T23:59:00Z',
        seenIdempotencyKeys: new Set(['idem-key-0001']),
        nowMs: now,
      }).valid
    ).toBe(false);
  });

  it('returns INSUFFICIENT_DATA for invalid, negative, or stale customer health metrics', () => {
    expect(
      evaluateCustomerHealthScore({
        verifiedActiveServicesCount: -1,
        verifiedOpenOverdueTickets: 0,
        verifiedDaysSinceLastTouchpoint: 5,
        verifiedRenewalOnTimeRate: 0.9,
      }).status
    ).toBe('INSUFFICIENT_DATA');
    expect(
      evaluateCustomerHealthScore({
        verifiedActiveServicesCount: 2,
        verifiedOpenOverdueTickets: 0,
        verifiedDaysSinceLastTouchpoint: 5,
        verifiedRenewalOnTimeRate: 1.5,
      }).status
    ).toBe('INSUFFICIENT_DATA');
    expect(
      evaluateCustomerHealthScore({
        verifiedActiveServicesCount: 2,
        verifiedOpenOverdueTickets: 0,
        verifiedDaysSinceLastTouchpoint: 5,
        verifiedRenewalOnTimeRate: 0.9,
        lastCalculatedAt: '2026-01-01T00:00:00Z',
        nowMs: Date.parse('2026-12-23T00:00:00Z'),
        maxDataAgeDays: 30,
      }).status
    ).toBe('INSUFFICIENT_DATA');
  });

  it('blocks mismatched/pending Work Order evidence and enforces server commission lock', () => {
    expect(
      canCompleteWorkOrderMilestone({
        workOrderId: 'WO-1',
        organizationId: 'ORG-1',
        milestoneId: 'M1',
        requiresEvidence: true,
        evidenceRecords: [
          {
            attachmentId: 'ATT-1',
            workOrderId: 'WO-OTHER',
            organizationId: 'ORG-1',
            uploadedBy: 'u1',
            uploadedAt: '2026-12-23T00:00:00Z',
            fileType: 'application/pdf',
            storageRef: 'wo/1.pdf',
            reviewStatus: 'APPROVED',
          },
        ],
        targetState: 'COMPLETED',
      }).allowed
    ).toBe(false);
    expect(canTransitionCommission('PAYABLE', 'PAID').allowed).toBe(false);
  });

  it('detects duplicate IDs, missing refs, and admin-modified conflicts during dry-run migration', () => {
    const report = runDryRunMigrationV36ToV39({
      entityType: 'products',
      existingRecords: [{ id: 'P-EXIST', modifiedByAdmin: true }],
      targetRecords: [
        { id: 'P-EXIST', categoryId: 'CAT-1' },
        { id: 'P-NEW', categoryId: 'CAT-1' },
        { id: 'P-NEW', categoryId: 'CAT-1' },
        { id: 'P-BADREF', categoryId: 'CAT-MISSING' },
      ],
      validCategoryIds: new Set(['CAT-1']),
    });
    expect(report.dryRun).toBe(true);
    expect(report.duplicates).toEqual(['P-NEW']);
    expect(report.canApplySafely).toBe(false);
    expect(report.issues.some((i) => i.code === 'CONFLICT_MODIFIED')).toBe(true);
    expect(report.issues.some((i) => i.code === 'MISSING_REFERENCE')).toBe(true);
    expect(OWNER_ENV_REQUIREMENTS_V39.some((e) => e.key === 'FIREBASE_SERVICE_ACCOUNT_JSON')).toBe(true);
  });

  it('preserves Vercel Hobby <= 12 API functions and precommercial noindex lock', () => {
    const apiDir = path.resolve(process.cwd(), 'api');
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });
    expect(walk(apiDir).length).toBeLessThanOrEqual(12);

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html.toLowerCase()).toContain('noindex');
    expect(html.toLowerCase()).toContain('nofollow');
  });
});
