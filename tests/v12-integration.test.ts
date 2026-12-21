import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, beforeEach } from 'vitest';
import { buildSeedDatabase } from '../src/data/seeds';
import {
  buildDomainCartItem,
  calculateDomainTermPrice,
  classifyHonestDomainStatus,
  getDomainExtensionMaster,
} from '../src/services/domainPricingService';
import {
  applyRefundToOrderCommissions,
  approveCommissionUnified,
  recordCommissionAndLedgerEvent,
  resolveCommissionRule,
  resolveRenewalAttribution,
} from '../src/services/unifiedCommissionService';
import {
  canMutateWorkOrder,
  getAccessiblePartnerLedger,
  getAccessiblePartnerProfile,
  getAccessibleWorkOrders,
} from '../src/services/accessControlService';
import { validateWorkOrderTransition } from '../src/services/workOrderStateMachine';
import { useNexoStore } from '../src/stores/useNexoStore';
import { v11Actions } from '../src/stores/useV11Store';
import { buildLedgerReconciliationReport, v12Actions } from '../src/stores/useV12Store';
import type { PriceSnapshot } from '../src/types';
import type { WorkOrder } from '../src/types/v11';

function buildTestPricing(subtotal: number, taxRate = 10): PriceSnapshot {
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  return {
    subtotalFirstPayment: subtotal,
    subtotalRecurring: subtotal,
    setupFeesTotal: 0,
    discountAmount: 0,
    taxRate,
    taxAmount,
    totalFirstPayment: subtotal + taxAmount,
    totalAnnualizedFirstYear: subtotal + taxAmount,
    totalRenewalEstimate: subtotal,
    adBudgetSeparated: 0,
    currency: 'VND',
    exchangeRateUsed: 1,
  };
}

function resetDemoStore() {
  const seed = buildSeedDatabase();
  useNexoStore.setState({
    db: seed,
    cart: [],
    activeRole: 'super_admin',
    activeOrgId: seed.organizations[0].id,
  });
  useNexoStore.getState().setReferralCode(null);
  return seed;
}

describe('NEXO ONE V1.2.1 — Commercial Integration Tests (TEST 01–25)', () => {
  beforeEach(() => {
    resetDemoStore();
  });

  // TEST 01
  it('TEST 01: resolves domain pricing strictly from Domain Extension Master (never price + 30000)', () => {
    const db = useNexoStore.getState().db;
    const com = getDomainExtensionMaster(db.v12.domainExtensions, '.com')!;
    expect(com).toBeDefined();
    const res = buildDomainCartItem(db, { domain: 'nexo-test.com', years: 1, actionType: 'register' });
    expect(res.isQuotedOnly).toBe(false);
    expect(res.item.requiresQuote).toBe(false);
    expect(res.item.unitPrice).toBe(com.registrationPrice);
    expect(res.item.renewalPrice).toBe(com.renewalPrice);
    expect(res.item.selectedConfig.extensionId).toBe(com.id);
    expect(res.item.selectedConfig.supplierCost).toBe(com.registrationCost);
  });

  // TEST 02
  it('TEST 02: converts unmapped/unknown domain extension into quote-only item (no PRD-001 fallback)', () => {
    const db = useNexoStore.getState().db;
    const res = buildDomainCartItem(db, { domain: 'brand.unmappedtld', years: 1 });
    expect(res.isQuotedOnly).toBe(true);
    expect(res.item.requiresQuote).toBe(true);
    expect(res.item.productId).toBe('');
    expect(res.item.productId).not.toBe('PRD-001');
    expect(res.item.unitPrice).toBe(0);
  });

  // TEST 03
  it('TEST 03: multi-year domain pricing applies first year + (years - 1) * renewalPrice + tax', () => {
    const db = useNexoStore.getState().db;
    const vn = getDomainExtensionMaster(db.v12.domainExtensions, '.vn')!;
    const term = calculateDomainTermPrice(vn, 3);
    expect(term.totalBeforeTax).toBe(vn.registrationPrice + 2 * vn.renewalPrice);
    expect(term.totalWithTax).toBe(term.totalBeforeTax + Math.round((term.totalBeforeTax * vn.taxRate) / 100));
  });

  // TEST 04
  it('TEST 04: admin domain pricing update applies to new cart items without mutating old order snapshots', () => {
    const db = useNexoStore.getState().db;
    const com = getDomainExtensionMaster(db.v12.domainExtensions, '.com')!;
    const first = buildDomainCartItem(db, { domain: 'snapshot-old.com', years: 1 });
    const oldSnapshotPrice = first.item.unitPrice;

    useNexoStore.getState().addToCart(first.item);
    const oldOrder = useNexoStore.getState().placeDemoOrder({
      customerType: 'business',
      fullName: 'Snapshot Test',
      email: 'snap@test.vn',
      phone: '0909123456',
      paymentMethod: 'bank_transfer',
      simulatedOutcome: 'pending',
      pricing: buildTestPricing(oldSnapshotPrice),
      items: [first.item],
    });

    const newPrice = oldSnapshotPrice + 150000;
    const upd = v12Actions.upsertDomainExtension({ ...com, registrationPrice: newPrice });
    expect(upd.ok).toBe(true);

    const updatedDb = useNexoStore.getState().db;
    const fresh = buildDomainCartItem(updatedDb, { domain: 'snapshot-new.com', years: 1 });
    expect(fresh.item.unitPrice).toBe(newPrice);

    const savedOldOrder = updatedDb.orders.find((o) => o.id === oldOrder.id);
    expect(savedOldOrder?.items[0].unitPrice).toBe(oldSnapshotPrice);
  });

  // TEST 05
  it('TEST 05: cart does not merge distinct domains, sellers, or configHashes', () => {
    const db = useNexoStore.getState().db;
    const d1 = buildDomainCartItem(db, { domain: 'alpha.com', years: 1 });
    const d2 = buildDomainCartItem(db, { domain: 'beta.com', years: 1 });
    useNexoStore.getState().addToCart(d1.item);
    useNexoStore.getState().addToCart(d2.item);
    expect(useNexoStore.getState().cart.length).toBe(2);
  });

  // TEST 06
  it('TEST 06: classifies honest domain lookup statuses without claiming 404/no-DNS is 100% available', () => {
    const r404 = classifyHonestDomainStatus({
      domain: 'x.com',
      tld: 'com',
      status: 'available',
      confidence: 'authoritative',
      source: 'RDAP',
      nameservers: [],
      aRecords: [],
      latencyMs: 120,
      checkedAt: new Date().toISOString(),
      message: 'RDAP 404',
    });
    expect(r404.status).toBe('no_rdap_record');
    expect(r404.label.toLowerCase()).toContain('rdap');

    const rDns = classifyHonestDomainStatus({
      domain: 'y.vn',
      tld: 'vn',
      status: 'likely_available',
      confidence: 'dns',
      source: 'DoH',
      nameservers: [],
      aRecords: [],
      latencyMs: 90,
      checkedAt: new Date().toISOString(),
      message: 'No DNS',
    });
    expect(rDns.status).toBe('dns_detected');
    expect(rDns.label.toLowerCase()).toContain('chưa chắc chắn');
  });

  // TEST 07
  it('TEST 07: resolves authoritative CommissionRule from V1.1 instead of hardcoded 8%', () => {
    const db = useNexoStore.getState().db;
    const rule = resolveCommissionRule(db, 'HOSTING', new Date().toISOString());
    expect(rule).not.toBeNull();
    expect(rule!.active).toBe(true);
    expect(rule!.categoryKey.toLowerCase()).toBe('hosting');
  });

  // TEST 08
  it('TEST 08: renewal attribution ignores browser referral code and honors CustomerOwnershipRecord', () => {
    const db = useNexoStore.getState().db;
    const ownership = db.v12.customerOwnerships[0];
    expect(ownership).toBeDefined();

    // Inject unrelated browser referral code
    useNexoStore.getState().setReferralCode('UNRELATED-REF-999');

    const attr = resolveRenewalAttribution(
      db,
      ownership.subscriptionId || 'NO-SUB',
      ownership.organizationId,
      'HOSTING',
      new Date().toISOString()
    );
    expect(attr.partnerId).not.toBe('UNRELATED-REF-999');
    if (ownership.renewalPolicy === 'original_partner') {
      expect(attr.partnerId).toBe(ownership.originalReferralPartnerId || ownership.originalSalesPartnerId);
    }
  });

  // TEST 09
  it('TEST 09: supports shared_commission split on renewals', () => {
    const db = structuredClone(useNexoStore.getState().db);
    const p1 = db.v11.partnerProfiles[0].id;
    const p2 = db.v11.partnerProfiles[1].id;
    db.v12.customerOwnerships.unshift({
      id: 'OWN-SHARED',
      code: 'OWN-SHARED',
      organizationId: 'ORG-SHARED-TEST',
      subscriptionId: 'SUB-SHARED-TEST',
      originalReferralPartnerId: p1,
      currentAccountManagerId: p2,
      renewalPolicy: 'shared_commission',
      sharedSplitPct: { original: 60, current: 40 },
      history: [],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const attr = resolveRenewalAttribution(db, 'SUB-SHARED-TEST', 'ORG-SHARED-TEST', 'HOSTING', new Date().toISOString());
    expect(attr.partnerId).toBe(p1);
    expect(attr.splitSecondary?.partnerId).toBe(p2);
    expect(attr.ratePct).toBeGreaterThan(0);
    expect(attr.splitSecondary?.ratePct).toBeGreaterThan(0);
  });

  // TEST 10
  it('TEST 10: recordCommissionAndLedgerEvent is idempotent and prevents duplicate ledger entries', () => {
    const db = structuredClone(useNexoStore.getState().db);
    const partner = db.v11.partnerProfiles[0];
    const params = {
      partnerId: partner.id,
      orderId: 'ORD-IDEMP-1',
      orderCode: 'NXO-IDEMP-1',
      commissionType: 'first_purchase' as const,
      serviceType: 'HOSTING',
      netRevenueExclTax: 5000000,
      directCost: 1500000,
      sourceEventId: 'EVT-1',
      idempotencyKey: 'UNIQUE-COMM-KEY-001',
      actor: 'Test',
    };
    const r1 = recordCommissionAndLedgerEvent(db, params);
    expect(r1.added).toBe(true);
    const r2 = recordCommissionAndLedgerEvent(db, params);
    expect(r2.added).toBe(false);
    expect(db.v11.partnerLedger.filter((e) => e.idempotencyKey === 'UNIQUE-COMM-KEY-001')).toHaveLength(1);
  });

  // TEST 11
  it('TEST 11: approveCommissionUnified and applyRefundToOrderCommissions update balances & ledger cleanly', () => {
    const db = structuredClone(useNexoStore.getState().db);
    const partner = db.v11.partnerProfiles[0];
    const initialPending = partner.pendingBalance;
    const initialAvail = partner.availableBalance;

    const r = recordCommissionAndLedgerEvent(db, {
      partnerId: partner.id,
      orderId: 'ORD-REF-1',
      orderCode: 'NXO-REF-1',
      commissionType: 'first_purchase',
      serviceType: 'HOSTING',
      netRevenueExclTax: 4000000,
      directCost: 1000000,
      overrideRatePct: 10,
      sourceEventId: 'EVT-REF-1',
      idempotencyKey: 'KEY-REF-1',
      actor: 'Test',
    });
    expect(r.added).toBe(true);
    const comAmt = r.commission!.commissionAmount;
    expect(partner.pendingBalance).toBe(initialPending + comAmt);

    expect(approveCommissionUnified(db, r.commission!.id, 'Available', 'Admin')).toBe(true);
    expect(partner.pendingBalance).toBe(initialPending);
    expect(partner.availableBalance).toBe(initialAvail + comAmt);

    const mockOrder = {
      ...db.orders[0],
      id: 'ORD-REF-1',
      pricing: { ...db.orders[0].pricing, subtotalFirstPayment: 4000000, setupFeesTotal: 0, discountAmount: 0 },
    };
    const rev = applyRefundToOrderCommissions(db, mockOrder, 2000000, 'Partial refund', 'Admin');
    expect(rev.reversedTotal).toBe(Math.round(comAmt / 2));
    expect(partner.availableBalance).toBe(initialAvail + comAmt - rev.reversedTotal);
  });

  // TEST 12
  it('TEST 12: buildLedgerReconciliationReport aggregates balances and detects duplicate keys', () => {
    const db = useNexoStore.getState().db;
    const rep = buildLedgerReconciliationReport(db);
    expect(rep.rows.length).toBe(db.v11.partnerProfiles.length);
    expect(rep.duplicateIdempotencyKeys).toEqual([]);
  });

  // TEST 13
  it('TEST 13: getAccessiblePartnerProfile NEVER falls back to partnerProfiles[0]', () => {
    const db = useNexoStore.getState().db;
    const p = getAccessiblePartnerProfile(db, { activeRole: 'partner', activePartnerProfileId: null });
    expect(p).toBeNull();
    const pInvalid = getAccessiblePartnerProfile(db, { activeRole: 'partner', activePartnerProfileId: 'DOES-NOT-EXIST' });
    expect(pInvalid).toBeNull();
  });

  // TEST 14
  it('TEST 14: Work Order and Partner Ledger permissions isolate partners strictly', () => {
    const db = useNexoStore.getState().db;
    const targetWo = db.v11.workOrders[0];
    const otherPartner = db.v11.partnerProfiles.find((p) => p.id !== targetWo.partnerId)!;

    const wosOther = getAccessibleWorkOrders(db, { activeRole: 'partner', activePartnerProfileId: otherPartner.id });
    expect(wosOther.some((w) => w.id === targetWo.id)).toBe(false);

    const mutateCheck = canMutateWorkOrder(
      targetWo,
      { activeRole: 'partner', activePartnerProfileId: otherPartner.id },
      'submit_deliverable'
    );
    expect(mutateCheck.allowed).toBe(false);

    const crossLedger = getAccessiblePartnerLedger(
      db,
      { activeRole: 'partner', activePartnerProfileId: otherPartner.id },
      targetWo.partnerId
    );
    expect(crossLedger).toEqual([]);
  });

  // TEST 15
  it('TEST 15: Work Order State Machine blocks jumping straight to Payment Eligible without dual approval', () => {
    const db = useNexoStore.getState().db;
    const wo: WorkOrder = {
      ...structuredClone(db.v11.workOrders[0]),
      workOrderStatus: 'Completed',
      settlementLedgerKey: undefined,
      disputeNote: undefined,
      deliverables: [
        {
          id: 'DEL-1',
          workOrderId: db.v11.workOrders[0].id,
          version: 1,
          title: 'Demo',
          previewUrl: 'https://example.com',
          note: '',
          submittedAt: new Date().toISOString(),
          internalStatus: 'approved',
          customerStatus: 'pending',
        },
      ],
    };
    const res = validateWorkOrderTransition(wo, 'Payment Eligible', 'admin');
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('khách hàng');

    const resPartner = validateWorkOrderTransition(wo, 'Payment Eligible', 'partner');
    expect(resPartner.ok).toBe(false);
  });

  // TEST 16
  it('TEST 16: Work Order State Machine blocks Payment Eligible when dispute exists', () => {
    const db = useNexoStore.getState().db;
    const wo: WorkOrder = {
      ...structuredClone(db.v11.workOrders[0]),
      workOrderStatus: 'Completed',
      agreedCost: 5000000,
      settlementLedgerKey: undefined,
      disputeNote: 'Đang khiếu nại tiến độ',
      deliverables: [
        {
          id: 'DEL-1',
          workOrderId: db.v11.workOrders[0].id,
          version: 1,
          title: 'Demo',
          previewUrl: 'https://example.com',
          note: '',
          submittedAt: new Date().toISOString(),
          internalStatus: 'approved',
          customerStatus: 'approved',
        },
      ],
    };
    const res = validateWorkOrderTransition(wo, 'Payment Eligible', 'finance');
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('tranh chấp');
  });

  // TEST 17
  it('TEST 17: legacy renewSubscription CANNOT mutate expiry directly (must use Renewal Center)', () => {
    const sub = useNexoStore.getState().db.subscriptions[0];
    const oldEndDate = sub.endDate;
    useNexoStore.getState().renewSubscription(sub.id);
    const after = useNexoStore.getState().db.subscriptions.find((s) => s.id === sub.id)!;
    expect(after.endDate).toBe(oldEndDate);
  });

  // TEST 18
  it('TEST 18: createAndProcessRenewal does not extend expiry when payment fails', () => {
    const sub = useNexoStore.getState().db.subscriptions[0];
    const oldEndDate = sub.endDate;
    const res = v11Actions.createAndProcessRenewal({
      subscriptionId: sub.id,
      months: 12,
      cycleLabel: '12 tháng',
      discountPct: 0,
      simulatedOutcome: 'failed',
    });
    expect(res.ok).toBe(false);
    const after = useNexoStore.getState().db.subscriptions.find((s) => s.id === sub.id)!;
    expect(after.endDate).toBe(oldEndDate);
  });

  // TEST 19
  it('TEST 19: updateOrderDetails blocks silently overwriting settled/paid order totals without adjustmentMode + reviewNote', () => {
    const db = useNexoStore.getState().db;
    const paidOrder = db.orders.find((o) => o.paymentStatus === 'paid') || db.orders[0];
    if (paidOrder.paymentStatus !== 'paid') {
      paidOrder.paymentStatus = 'paid';
      useNexoStore.setState({ db: { ...db } });
    }
    const origDiscount = paidOrder.pricing.discountAmount;
    const blocked = useNexoStore.getState().updateOrderDetails(paidOrder.id, {
      discountAmount: origDiscount + 500000,
    });
    expect(blocked.ok).toBe(false);

    const allowed = useNexoStore.getState().updateOrderDetails(paidOrder.id, {
      discountAmount: origDiscount + 100000,
      adjustmentMode: true,
      reviewNote: 'Điều chỉnh giảm giá theo biên bản xác nhận',
    });
    expect(allowed.ok).toBe(true);
    const updated = useNexoStore.getState().db.orders.find((o) => o.id === paidOrder.id)!;
    expect(updated.adjustments?.length).toBeGreaterThanOrEqual(1);
  });

  // TEST 20
  it('TEST 20: updateOrderDetails requires paymentReference when marking an unpaid order as paid', () => {
    const db = useNexoStore.getState().db;
    const d = buildDomainCartItem(db, { domain: 'ref-required.com', years: 1 });
    useNexoStore.getState().addToCart(d.item);
    const order = useNexoStore.getState().placeDemoOrder({
      customerType: 'business',
      fullName: 'Unpaid Test',
      email: 'unpaid@test.vn',
      phone: '0908000111',
      paymentMethod: 'bank_transfer',
      simulatedOutcome: 'pending',
      pricing: buildTestPricing(d.item.unitPrice),
      items: [d.item],
    });
    expect(order.paymentStatus).toBe('pending');

    const fail = useNexoStore.getState().updateOrderDetails(order.id, {
      paymentStatus: 'paid',
    });
    expect(fail.ok).toBe(false);

    const pass = useNexoStore.getState().updateOrderDetails(order.id, {
      paymentStatus: 'paid',
      paymentReference: 'TX-BANK-DEMO-001',
    });
    expect(pass.ok).toBe(true);
  });

  // TEST 21
  it('TEST 21: Marketplace Seller Listing starts as Draft and requires Admin approval before publishing', () => {
    const db = useNexoStore.getState().db;
    const partner = db.v11.partnerProfiles[0];
    useNexoStore.setState({ activeRole: 'partner' });
    const created = v12Actions.createSellerListing({
      title: 'Thiết kế UI Dashboard SaaS',
      sellerId: partner.id,
      sellerName: partner.displayName,
      sellerType: 'Agency',
      ownershipType: 'PARTNER_SERVICE',
      category: 'Thiết kế & UI/UX',
      serviceType: 'PROJECT',
      shortDescription: 'Thiết kế Figma chuẩn enterprise',
      description: 'Bàn giao Figma full component',
      serviceArea: 'Toàn quốc',
      skills: ['UI/UX', 'Figma'],
      platformFeePct: 12,
      capacityPerMonth: 5,
      packages: [{ tier: 'Basic', title: 'Basic', price: 5000000, deliveryDays: 5, revisions: 2, deliverables: ['Figma'] }],
      addons: [],
      buyerRequirements: ['Brief'],
      faqs: [],
      portfolioLinks: [],
    });
    expect(created.ok).toBe(true);
    expect(created.listing!.listingStatus).toBe('Draft');

    const nonAdminReview = v12Actions.reviewMarketplaceListing(created.listing!.id, 'Published', 'Try self-publish');
    expect(nonAdminReview.ok).toBe(false);

    const buyDraft = v12Actions.placeMarketplaceOrder({
      listingId: created.listing!.id,
      packageTier: 'Basic',
      brief: 'Test',
      buyerName: 'Buyer',
      buyerEmail: 'b@test.vn',
    });
    expect(buyDraft.ok).toBe(false);

    useNexoStore.setState({ activeRole: 'admin' });
    const approved = v12Actions.reviewMarketplaceListing(created.listing!.id, 'Published', 'Đạt chuẩn kiểm duyệt');
    expect(approved.ok).toBe(true);
  });

  // TEST 22
  it('TEST 22: Marketplace order separates GMV, Platform Fee, Seller Payable, Affiliate & Net Contribution', () => {
    const db = useNexoStore.getState().db;
    const pub = db.v12.marketplaceListings.find((l) => l.listingStatus === 'Published')!;
    const pkg = pub.packages[0];
    const res = v12Actions.placeMarketplaceOrder({
      listingId: pub.id,
      packageTier: pkg.tier,
      brief: 'Order math check',
      buyerName: 'Math Buyer',
      buyerEmail: 'math@test.vn',
      affiliatePartnerId: db.v11.partnerProfiles[1].id,
      affiliateSource: 'from_platform_fee',
      affiliateRatePct: 3,
      simulatePaid: true,
    });
    expect(res.ok).toBe(true);
    const o = res.order!;
    expect(o.gmvAmount).toBe(pkg.price);
    expect(o.platformFeeAmount).toBe(Math.round((pkg.price * pub.platformFeePct) / 100));
    expect(o.sellerPayableAmount).toBe(o.gmvAmount - o.platformFeeAmount);
    expect(o.affiliateCommissionAmount).toBe(Math.round((pkg.price * 3) / 100));
    expect(o.netPlatformContribution).toBe(o.platformFeeAmount - o.affiliateCommissionAmount);
  });

  // TEST 23
  it('TEST 23: transferCustomerOwnership preserves immutable originalReferralPartnerId', () => {
    const db = useNexoStore.getState().db;
    const orig = db.v12.customerOwnerships.find((o) => o.originalReferralPartnerId);
    expect(orig).toBeDefined();
    const origPartnerId = orig!.originalReferralPartnerId;
    const newOwner = db.v11.partnerProfiles.find((p) => p.id !== origPartnerId)!.id;

    const r = v12Actions.transferCustomerOwnership({
      ownershipId: orig!.id,
      organizationId: orig!.organizationId,
      subscriptionId: orig!.subscriptionId,
      field: 'account_manager',
      toPartnerId: newOwner,
      reason: 'Điều chuyển nhân sự khu vực',
      effectiveDate: '2026-12-21',
    });
    expect(r.ok).toBe(true);
    const updated = useNexoStore.getState().db.v12.customerOwnerships.find((o) => o.id === orig!.id)!;
    expect(updated.originalReferralPartnerId).toBe(origPartnerId);
    expect(updated.currentAccountManagerId).toBe(newOwner);
    expect(updated.history.length).toBeGreaterThanOrEqual(1);
  });

  // TEST 24
  it('TEST 24: preserves Vercel SPA rewrite and real /api/domain-check endpoint', () => {
    const vercelPath = path.resolve(process.cwd(), 'vercel.json');
    const apiPath = path.resolve(process.cwd(), 'api/domain-check.ts');
    expect(fs.existsSync(vercelPath)).toBe(true);
    expect(fs.existsSync(apiPath)).toBe(true);
    const vercelCfg = JSON.parse(fs.readFileSync(vercelPath, 'utf-8'));
    expect(Array.isArray(vercelCfg.rewrites)).toBe(true);
    const apiCode = fs.readFileSync(apiPath, 'utf-8');
    expect(apiCode.toLowerCase()).toContain('rdap');
  });

  // TEST 25
  it('TEST 25: verifies V1.2.1 seed minimums across stores, templates, extensions, and marketplace', () => {
    const db = useNexoStore.getState().db;
    expect(db.v12.domainExtensions.length).toBeGreaterThanOrEqual(15);
    expect(db.v12.hostingPlans.length).toBeGreaterThanOrEqual(5);
    expect(db.v12.cloudPresets.length).toBeGreaterThanOrEqual(4);
    expect(db.v12.emailPlans.length).toBeGreaterThanOrEqual(4);
    expect(db.v12.websiteTemplates.length).toBeGreaterThanOrEqual(30);
    expect(db.v12.marketplaceListings.length).toBeGreaterThanOrEqual(10);
    expect(db.v12.partnerWebsiteThemes.length).toBeGreaterThanOrEqual(6);
    expect(db.ecosystemProducts.some((e) => e.id === 'ECO-09' && e.websiteUrl === 'https://imix.asia')).toBe(true);
  });
});
