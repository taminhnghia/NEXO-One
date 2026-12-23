import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AuthenticatedActor } from '../server/lib/auth.js';
import {
  assertActiveAuthenticatedActor,
  assertGlobalAnalyticsAccess,
  assertResourceAccess,
  isGlobalAdminActor,
  rejectSpoofedRoleClaim,
  resolveScopedOrganizationId,
} from '../server/lib/authorization.js';
import {
  aggregateExecutiveKpis,
  canClaimExecutionLease,
  computeCommissionEstimate,
  computeRetryBackoffMs,
  evaluateAutomationExecution,
  planInternalAutomationAction,
  verifyReferralAttribution,
  type KpiOrderFixture,
} from '../server/services/opsService.js';
import { CLIENT_REFERENCE_PROJECTS, INTEGRATION_REGISTRY } from '../src/data/ecosystemV2.js';
import { SEED_ECOSYSTEM_PRODUCTS } from '../src/data/seeds/catalogSeed.js';
import { sanitizeCmsHtml, sanitizeExternalOrRelativeUrl } from '../src/utils/safeUrl.js';

const ROOT = process.cwd();

function makeActor(overrides: Partial<AuthenticatedActor> = {}): AuthenticatedActor {
  return {
    uid: 'uid-1',
    email: 'user@example.com',
    emailVerified: true,
    displayName: 'Test User',
    role: 'individual_customer',
    isSuperAdmin: false,
    isAuthenticated: true,
    organizationId: 'ORG-A',
    status: 'active',
    memberOrgIds: ['ORG-A'],
    orgRoles: { 'ORG-A': 'individual_customer' },
    orgMembershipStatuses: { 'ORG-A': 'active' },
    partnerIds: [],
    ...overrides,
  };
}

describe('V3.0 Security & Organization Isolation (Section 04)', () => {
  it('blocks unauthenticated and disabled/suspended actors', () => {
    expect(() => assertActiveAuthenticatedActor(makeActor({ isAuthenticated: false }))).toThrow(/đăng nhập/i);
    expect(() => assertActiveAuthenticatedActor(makeActor({ status: 'disabled' }))).toThrow(/tạm khóa/i);
    expect(() => assertActiveAuthenticatedActor(makeActor({ status: 'suspended' }))).toThrow(/tạm khóa/i);
  });

  it('allows global KPI access ONLY to super_admin / system_admin', () => {
    expect(isGlobalAdminActor(makeActor({ role: 'super_admin', isSuperAdmin: true }))).toBe(true);
    expect(isGlobalAdminActor(makeActor({ role: 'system_admin' }))).toBe(true);
    expect(isGlobalAdminActor(makeActor({ role: 'sales_manager' }))).toBe(false);
    expect(() => assertGlobalAnalyticsAccess(makeActor({ role: 'sales_manager' }))).toThrow(/toàn hệ thống/i);
    expect(() => assertGlobalAnalyticsAccess(makeActor({ role: 'system_admin' }))).not.toThrow();
  });

  it('prevents cross-organization access even if client spoofs organizationId', () => {
    const orgAAdmin = makeActor({
      role: 'business_manager',
      organizationId: 'ORG-A',
      memberOrgIds: ['ORG-A'],
      orgRoles: { 'ORG-A': 'business_manager' },
      orgMembershipStatuses: { 'ORG-A': 'active' },
    });
    expect(resolveScopedOrganizationId(orgAAdmin, 'ORG-A')).toBe('ORG-A');
    expect(resolveScopedOrganizationId(orgAAdmin, null)).toBe('ORG-A');
    expect(() => resolveScopedOrganizationId(orgAAdmin, 'ORG-B')).toThrow(/tư cách thành viên|tổ chức/i);
  });

  it('blocks resource access across organizations and enforces owner/assigned/partner checks', () => {
    const orgAStaff = makeActor({
      uid: 'staff-a',
      role: 'sales_manager',
      organizationId: 'ORG-A',
      memberOrgIds: ['ORG-A'],
      orgRoles: { 'ORG-A': 'sales_manager' },
      orgMembershipStatuses: { 'ORG-A': 'active' },
    });
    expect(() =>
      assertResourceAccess(
        orgAStaff,
        { organizationId: 'ORG-B', ownerUid: 'cust-b' },
        { readAllPermission: 'orders:read_all' }
      )
    ).toThrow(/tư cách thành viên|tổ chức/i);

    const partnerUser = makeActor({
      uid: 'p-user',
      role: 'partner',
      organizationId: 'ORG-P',
      memberOrgIds: ['ORG-P'],
      orgRoles: { 'ORG-P': 'partner' },
      orgMembershipStatuses: { 'ORG-P': 'active' },
      partnerIds: ['PARTNER-1'],
    });
    expect(() =>
      assertResourceAccess(partnerUser, { partnerId: 'PARTNER-1', organizationId: 'ORG-P' }, { allowPartnerMember: true })
    ).not.toThrow();
    expect(() =>
      assertResourceAccess(partnerUser, { partnerId: 'PARTNER-2', organizationId: 'ORG-P' }, { allowPartnerMember: true })
    ).toThrow(/không có quyền/i);
  });

  it('rejects spoofed privilege elevation fields in request bodies', () => {
    expect(() => rejectSpoofedRoleClaim({ isSuperAdmin: true })).toThrow(/phân quyền/i);
    expect(() => rejectSpoofedRoleClaim({ overrideRole: 'super_admin' })).toThrow(/phân quyền/i);
    expect(() => rejectSpoofedRoleClaim({ fullName: 'Nguyen Van A' })).not.toThrow();
  });
});

describe('V3.0 Executive KPI Engine Accuracy (Section 03)', () => {
  it.each([0, 1, 99, 100, 101, 1000])(
    'computes accurate counts for %i orders and hides globalTotalOrders when scoped',
    (n) => {
      const orders: KpiOrderFixture[] = Array.from({ length: n }, (_, i) => ({
        id: `O-${i}`,
        organizationId: i % 2 === 0 ? 'ORG-A' : 'ORG-B',
        customerEmail: `c${i % 10}@acme.vn`,
        orderStatus: 'confirmed',
        paymentStatus: 'paid',
        currency: 'VND',
        totalFirstPayment: 1_000_000,
        createdAt: '2026-12-01T08:00:00.000Z',
      }));
      const orgView = aggregateExecutiveKpis({
        orders,
        leads: [],
        tickets: [],
        organizationId: 'ORG-A',
        canViewGlobalTotal: false,
      });
      expect(orgView.globalTotalOrders).toBeNull();
      expect(orgView.metrics.globalTotalOrders.status).toBe('NOT_AVAILABLE');
      expect(orgView.filteredTotalOrders).toBe(Math.ceil(n / 2));
      expect(orgView.pageCount).toBe(Math.min(Math.ceil(n / 2), 100));
    }
  );

  it('isolates VND and USD currencies and handles partial payments, refunds, cancellations & MRR', () => {
    const orders: KpiOrderFixture[] = [
      { id: '1', organizationId: 'ORG-A', customerId: 'C1', orderStatus: 'confirmed', paymentStatus: 'partial', currency: 'VND', totalFirstPayment: 10_000_000, collectedAmount: 4_000_000, createdAt: '2026-12-10T00:00:00Z' },
      { id: '2', organizationId: 'ORG-A', customerId: 'C2', orderStatus: 'completed', paymentStatus: 'refunded', currency: 'VND', totalFirstPayment: 5_000_000, collectedAmount: 5_000_000, refundedAmount: 2_000_000, createdAt: '2026-12-11T00:00:00Z' },
      { id: '3', organizationId: 'ORG-A', customerId: 'C3', orderStatus: 'cancelled', paymentStatus: 'unpaid', currency: 'VND', totalFirstPayment: 8_000_000, createdAt: '2026-12-12T00:00:00Z' },
      { id: '4', organizationId: 'ORG-A', customerId: 'C4', orderStatus: 'confirmed', paymentStatus: 'paid', currency: 'USD', totalFirstPayment: 1_000, createdAt: '2026-12-12T00:00:00Z' },
    ];
    const res = aggregateExecutiveKpis({
      orders,
      leads: [],
      tickets: [],
      subscriptions: [
        { id: 'S1', organizationId: 'ORG-A', status: 'active', currency: 'VND', billingCycle: 'annually', recurringPrice: 12_000_000 },
        { id: 'S2', organizationId: 'ORG-A', status: 'active', currency: 'VND', billingCycle: 'quarterly', recurringPrice: 3_000_000 },
      ],
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      timezone: 'Asia/Ho_Chi_Minh',
      canViewGlobalTotal: true,
    });
    expect(res.mixedCurrenciesDetected).toBe(true);
    expect(res.byCurrency.VND.confirmedOrderValue).toBe(15_000_000);
    expect(res.byCurrency.VND.canceledOrderValue).toBe(8_000_000);
    expect(res.byCurrency.VND.refundedAmount).toBe(2_000_000);
    expect(res.byCurrency.VND.collectedRevenue).toBe(7_000_000); // 4M + (5M - 2M)
    expect(res.byCurrency.VND.outstandingReceivables).toBe(6_000_000); // 15M - 7M - 2M
    expect(res.byCurrency.USD.confirmedOrderValue).toBe(1_000);
    expect(res.mrrExclSetup).toBe(2_000_000); // 12M/12 + 3M/3
  });

  it('reports MRR as NOT_AVAILABLE instead of fake 0 when active subscription lacks pricing fields', () => {
    const res = aggregateExecutiveKpis({
      orders: [],
      leads: [],
      tickets: [],
      subscriptions: [{ id: 'S-MISS', organizationId: 'ORG-A', status: 'active' }],
      canViewGlobalTotal: true,
    });
    expect(res.mrrExclSetup).toBeNull();
    expect(res.metrics.mrrExclSetup.status).toBe('NOT_AVAILABLE');
  });
});

describe('V3.0 Persistent Automation Engine & Lease Recovery (Sections 07–08)', () => {
  it('claims pending events, reclaims expired leases, and blocks active leases/DLQ', () => {
    const now = Date.now();
    expect(canClaimExecutionLease({ status: 'PENDING', attempt: 0, maxRetries: 3, leaseExpiresAtMs: null, nextRetryAtMs: null }, now).claimable).toBe(true);
    expect(canClaimExecutionLease({ status: 'RUNNING', attempt: 1, maxRetries: 3, leaseExpiresAtMs: now + 30_000, nextRetryAtMs: null }, now).claimable).toBe(false);
    expect(canClaimExecutionLease({ status: 'RUNNING', attempt: 1, maxRetries: 3, leaseExpiresAtMs: now - 1_000, nextRetryAtMs: null }, now)).toMatchObject({ claimable: true, isLeaseRecovery: true });
    expect(canClaimExecutionLease({ status: 'DEAD_LETTER', attempt: 3, maxRetries: 3, leaseExpiresAtMs: null, nextRetryAtMs: null }, now).claimable).toBe(false);
    expect(canClaimExecutionLease({ status: 'RETRYING', attempt: 1, maxRetries: 3, leaseExpiresAtMs: null, nextRetryAtMs: now + 5_000 }, now).claimable).toBe(false);
  });

  it('plans persisted internal actions for core business lifecycle events', () => {
    const leadAction = planInternalAutomationAction({
      eventId: 'EV-1',
      eventType: 'lead.created',
      entityType: 'lead',
      entityId: 'L-1',
      organizationId: 'ORG-A',
      actorUid: 'system',
      workflowCode: 'WF001',
      payload: { code: 'NEXO-LEAD-1' },
    });
    expect(leadAction?.collection).toBe('notifications');

    const woAction = planInternalAutomationAction({
      eventId: 'EV-2',
      eventType: 'order.confirmed',
      entityType: 'order',
      entityId: 'O-1',
      organizationId: 'ORG-A',
      actorUid: 'admin',
      workflowCode: 'WF008',
    });
    expect(woAction?.collection).toBe('internalTasks');

    const obAction = planInternalAutomationAction({
      eventId: 'EV-3',
      eventType: 'order.fulfilled',
      entityType: 'order',
      entityId: 'O-1',
      organizationId: 'ORG-A',
      actorUid: 'admin',
      workflowCode: 'WF011',
    });
    expect(obAction?.collection).toBe('onboardingChecklists');
  });

  it('computes bounded exponential retry backoff and skips external/financial rules in precommercial', () => {
    expect(computeRetryBackoffMs(1)).toBe(30_000);
    expect(computeRetryBackoffMs(2)).toBe(60_000);
    expect(computeRetryBackoffMs(20)).toBeLessThanOrEqual(15 * 60_000);

    const ext = evaluateAutomationExecution({ workflowCode: 'WF013', idempotencyKey: 'K1', businessMode: 'precommercial' });
    expect(ext.state).toBe('SKIPPED');
    expect(ext.blockedByPrecommercialPolicy).toBe(true);
  });
});

describe('V3.0 Affiliate Attribution & Commission Reversal (Section 09)', () => {
  const basePartner = {
    id: 'P-1',
    referralCode: 'PARTNER01',
    status: 'active' as const,
    ownerUid: 'UID-P1',
    ownerEmail: 'partner@acme.vn',
    campaignId: 'CAMP-2026',
    campaignActive: true,
    campaignStartAt: '2026-01-01T00:00:00Z',
    campaignEndAt: '2027-01-01T00:00:00Z',
    eligibleProductCodes: ['HOST-PRO'],
    displayName: 'Partner Secret Corp',
  };

  it('blocks expired campaigns, wrong product, email self-referral, and masks public metadata', () => {
    expect(
      verifyReferralAttribution({
        rawCode: 'PARTNER01',
        partners: [basePartner],
        nowMs: Date.parse('2028-01-01T00:00:00Z'),
      }).reason
    ).toBe('CAMPAIGN_EXPIRED');

    expect(
      verifyReferralAttribution({
        rawCode: 'PARTNER01',
        partners: [basePartner],
        productCode: 'OTHER-SKU',
      }).reason
    ).toBe('PRODUCT_NOT_ELIGIBLE');

    expect(
      verifyReferralAttribution({
        rawCode: 'PARTNER01',
        partners: [basePartner],
        actorEmail: 'partner@acme.vn',
      }).reason
    ).toBe('SELF_REFERRAL_BLOCKED');

    const masked = verifyReferralAttribution({
      rawCode: 'PARTNER01',
      partners: [basePartner],
      actorUid: 'CUST-1',
      maskInternalPartnerMetadata: true,
    });
    expect(masked.valid).toBe(true);
    expect(masked.partnerId).toBeUndefined();
    expect(masked.partnerDisplayName).toBeUndefined();
  });

  it('computes traceable commission estimates, blocks duplicates, reverses refunds, and keeps payouts disabled', () => {
    const est = computeCommissionEstimate({
      ruleId: 'RULE-STD',
      ruleVersion: 2,
      orderRef: 'ORD-100',
      currency: 'VND',
      eligibleAmount: 10_000_000,
      ratePercent: 10,
      orderStatus: 'confirmed',
    });
    expect(est.estimatedCommission).toBe(1_000_000);
    expect(est.realPayoutEnabled).toBe(false);
    expect(est.autoSettlementEnabled).toBe(false);

    const dup = computeCommissionEstimate({
      ruleId: 'RULE-STD',
      ruleVersion: 2,
      orderRef: 'ORD-100',
      currency: 'VND',
      eligibleAmount: 10_000_000,
      ratePercent: 10,
      existingConvertedOrderRefs: ['ORD-100'],
    });
    expect(dup.status).toBe('BLOCKED_DUPLICATE');

    const rev = computeCommissionEstimate({
      ruleId: 'RULE-STD',
      ruleVersion: 2,
      orderRef: 'ORD-101',
      currency: 'VND',
      eligibleAmount: 10_000_000,
      ratePercent: 10,
      paymentStatus: 'refunded',
    });
    expect(rev.status).toBe('REVERSED');
    expect(rev.estimatedCommission).toBe(0);
  });
});

describe('V3.0 Domains, Asset Hygiene & URL/HTML Sanitization', () => {
  it('sets NESTRA official website URL to https://nestra.asia without fake API/SSO claims', () => {
    const nestraReg = INTEGRATION_REGISTRY.find((x) => x.slug === 'nestra');
    expect(nestraReg?.publicWebsiteUrl).toBe('https://nestra.asia');
    expect(nestraReg?.apiEndpointConfigured).toBe(false);
    expect(nestraReg?.ssoConnected).toBe(false);

    const nestraSeed = SEED_ECOSYSTEM_PRODUCTS.find((x) => x.slug === 'nestra');
    expect(nestraSeed?.websiteUrl).toBe('https://nestra.asia');
  });

  it('includes vista24.asia, hochanh.asia, vietsource.asia in both registries and roarcoffee.vn case study', () => {
    for (const [slug, url] of [
      ['vista24', 'https://vista24.asia'],
      ['hochanh', 'https://hochanh.asia'],
      ['vietsource', 'https://vietsource.asia'],
    ] as const) {
      const reg = INTEGRATION_REGISTRY.find((x) => x.slug === slug);
      expect(reg?.publicWebsiteUrl).toBe(url);
      expect(reg?.status).toBe('External Link');
      expect(reg?.apiEndpointConfigured).toBe(false);
      expect(reg?.ssoConnected).toBe(false);

      const seed = SEED_ECOSYSTEM_PRODUCTS.find((x) => x.slug === slug);
      expect(seed?.websiteUrl).toBe(url);
      expect(seed?.apiConfigured).toBe(false);
      expect(seed?.ssoReady).toBe(false);
    }

    const roarRef = CLIENT_REFERENCE_PROJECTS.find((p) => p.liveUrl.includes('roarcoffee.vn'));
    expect(roarRef).toBeDefined();
    expect(roarRef?.name).toContain('ROAR COFFEE');
  });

  it('removes internal prompt files from public/assets/aistudio/', () => {
    expect(fs.existsSync(path.join(ROOT, 'public/assets/aistudio'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'docs/internal-prompts'))).toBe(true);
  });

  it('sanitizes unsafe URLs and CMS HTML scripts/event handlers', () => {
    expect(sanitizeExternalOrRelativeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('//evil.com')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('https://nexoone.asia')).toBe('https://nexoone.asia/');
    const cleaned = sanitizeCmsHtml('<p onclick="evil()">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">Link</a>');
    expect(cleaned).not.toContain('<script');
    expect(cleaned).not.toContain('onclick=');
    expect(cleaned).not.toContain('javascript:');
  });

  it('keeps Vercel API serverless functions <= 12', () => {
    const apiDir = path.join(ROOT, 'api');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else files.push(full);
      }
    };
    walk(apiDir);
    expect(files.length).toBeLessThanOrEqual(12);
  });
});
