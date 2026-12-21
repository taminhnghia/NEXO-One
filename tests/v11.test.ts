import { describe, expect, it } from 'vitest';
import { addMonthsIso } from '../src/utils/format';
import { calculateRenewalExpiry, calculateRenewalQuote } from '../src/services/renewalService';
import { calculateCommissionByRule, calculatePartialRefundReversal, validateSplitCommission } from '../src/services/commissionService';
import {
  appendLedgerEntryImmutable,
  releaseReservedBalance,
  reservePayoutBalance,
  reverseCommissionBalance,
  settleReservedPayout,
} from '../src/services/partnerLedgerService';
import { buildInstallmentSchedule, calculateProjectProfitability, canStartDelivery, deriveOrderPaymentStatus } from '../src/services/paymentService';
import { canReadOrgRecord, filterByActiveOrganization } from '../src/services/permissionService';
import { checkLeadDuplicate, matchPartnersForJob } from '../src/services/partnerMatchingService';
import { buildSeedDatabase } from '../src/data/seeds';
import { normalizeDomainInput } from '../src/services/domainLookupService';
import { useNexoStore } from '../src/stores/useNexoStore';
import { v11Actions } from '../src/stores/useV11Store';

describe('NEXO ONE V1.1 — Core Business Logic', () => {
  it('enforces strict organization isolation & membership checks', () => {
    const db = buildSeedDatabase();
    const ctxRoar = {
      activeRole: 'org_owner' as const,
      currentUserId: 'USR-ROAR-OWNER',
      activeOrganizationId: 'ORG-ROAR',
      users: db.users,
    };
    expect(canReadOrgRecord(ctxRoar, 'ORG-ROAR')).toBe(true);
    expect(canReadOrgRecord(ctxRoar, 'ORG-OTHER')).toBe(false);
    const filtered = filterByActiveOrganization(
      [
        { id: '1', organizationId: 'ORG-ROAR' },
        { id: '2', organizationId: 'ORG-OTHER' },
      ],
      ctxRoar
    );
    expect(filtered.map((x) => x.id)).toEqual(['1']);
  });

  it('handles month-end and leap-year date additions accurately', () => {
    // Jan 31, 2024 (leap year) + 1 month => Feb 29, 2024
    expect(addMonthsIso('2024-01-31T00:00:00.000Z', 1).slice(0, 10)).toBe('2024-02-29');
    // Jan 31, 2025 (non-leap) + 1 month => Feb 28, 2025
    expect(addMonthsIso('2025-01-31T00:00:00.000Z', 1).slice(0, 10)).toBe('2025-02-28');
  });

  it('calculates renewal expiry and multi-year quote accurately', () => {
    const extended = calculateRenewalExpiry('2026-12-30T00:00:00.000Z', '2026-12-20T00:00:00.000Z', 12);
    expect(extended.slice(0, 10)).toBe('2027-12-30');
    const q = calculateRenewalQuote({
      monthlyUnitPrice: 500000,
      monthlySupplierCost: 250000,
      months: 12,
      discountPct: 10,
      vatRate: 8,
      commissionRatePct: 10,
    });
    expect(q.netBeforeTax).toBe(5400000);
    expect(q.grossProfit).toBe(2400000);
    expect(q.commissionAmount).toBe(540000);
  });

  it('enforces mandatory payout reservation & cancellation workflow (10M -> 8M -> 2M -> reject 8M -> cancel -> 10M)', () => {
    const start = {
      pendingBalance: 0,
      availableBalance: 10000000,
      reservedBalance: 0,
      paidBalance: 0,
      reversedBalance: 0,
      adjustmentBalance: 0,
    };
    const r1 = reservePayoutBalance(start, 8000000);
    expect(r1.ok).toBe(true);
    expect(r1.next.availableBalance).toBe(2000000);
    expect(r1.next.reservedBalance).toBe(8000000);

    // Second 8M request MUST be rejected
    const r2 = reservePayoutBalance(r1.next, 8000000);
    expect(r2.ok).toBe(false);
    expect(r2.next.availableBalance).toBe(2000000);

    // Cancel first request => Available returns to 10M
    const released = releaseReservedBalance(r1.next, 8000000);
    expect(released.availableBalance).toBe(10000000);
    expect(released.reservedBalance).toBe(0);

    // Settle valid request
    const r3 = reservePayoutBalance(released, 4000000);
    const settled = settleReservedPayout(r3.next, 4000000);
    expect(settled.ok).toBe(true);
    expect(settled.next.paidBalance).toBe(4000000);
    expect(settled.next.availableBalance).toBe(6000000);
  });

  it('calculates net-revenue & gross-profit commission, margin guard, split budget, and partial refund reversal', () => {
    const ruleNet = {
      id: 'R1', code: 'R1', name: 'Website', categoryKey: 'website',
      baseType: 'net_revenue' as const, newRate: 15, renewalRate: 5,
      minGrossMarginPercent: 20, holdingDays: 14, effectiveFrom: '2026-01-01',
      active: true, status: 'active' as const, createdAt: '', updatedAt: '',
    };
    const res = calculateCommissionByRule({
      netRevenueExclTax: 20000000,
      directCost: 10000000,
      adBudgetExcluded: 5000000,
      isRenewal: false,
      rule: ruleNet,
    });
    expect(res.eligible).toBe(true);
    expect(res.commissionAmount).toBe(2250000); // 15% of 15M net

    const ruleGP = { ...ruleNet, baseType: 'gross_profit' as const, newRate: 20 };
    const gpRes = calculateCommissionByRule({
      netRevenueExclTax: 30000000,
      directCost: 20000000,
      isRenewal: false,
      rule: ruleGP,
    });
    expect(gpRes.commissionAmount).toBe(2000000); // 20% of 10M profit

    expect(calculatePartialRefundReversal(10000000, 2500000, 1000000)).toBe(250000);
    expect(validateSplitCommission([1000000, 500000], 1500000).ok).toBe(true);
    expect(validateSplitCommission([1000000, 600000], 1500000).ok).toBe(false);

    const rev = reverseCommissionBalance(
      { pendingBalance: 0, availableBalance: 500000, reservedBalance: 0, paidBalance: 1000000, reversedBalance: 0, adjustmentBalance: 0 },
      1000000,
      'Paid'
    );
    expect(rev.clawbackNeeded).toBe(1000000);
    expect(rev.next.adjustmentBalance).toBe(-1000000);
  });

  it('prevents duplicate immutable ledger entries', () => {
    const entry = {
      id: 'L1', transactionCode: 'TX-1', partnerId: 'PP-001',
      sourceType: 'commission' as const, sourceId: 'C1',
      entryType: 'commission_approved' as const, amount: 500000,
      currency: 'VND' as const, reference: 'Test', idempotencyKey: 'KEY-1',
      createdAt: '', createdBy: 'test',
    };
    const a = appendLedgerEntryImmutable([], entry);
    expect(a.added).toBe(true);
    const b = appendLedgerEntryImmutable(a.entries, entry);
    expect(b.added).toBe(false);
    expect(b.entries).toHaveLength(1);
  });

  it('builds 40/30/20/10 installment schedule and enforces project profitability example', () => {
    const sch = buildInstallmentSchedule('ORD-1', 30000000);
    expect(sch.map((m) => m.expectedAmount)).toEqual([12000000, 9000000, 6000000, 3000000]);
    expect(deriveOrderPaymentStatus(sch)).toBe('unpaid');
    expect(canStartDelivery({ policy: 'deposit_paid', totalExpected: 30000000, totalReceived: 12000000, depositThresholdPct: 40 })).toBe(true);

    const db = buildSeedDatabase();
    const prof = calculateProjectProfitability(30000000, db.v11.projectCosts);
    expect(prof.actualCostTotal).toBe(19000000);
    expect(prof.contributionAfterCommission).toBe(11000000);
    expect(prof.contributionMarginPct).toBe(36.67);
  });

  it('detects duplicate partner leads without exposing other partner info & ranks matches', () => {
    const db = buildSeedDatabase();
    const existing = db.v11.partnerLeadRegistrations[0];
    const dup = checkLeadDuplicate({ email: existing.email.toUpperCase(), phone: '000' }, db.v11.partnerLeadRegistrations);
    expect(dup.isDuplicate).toBe(true);
    expect(dup.matchType).toBe('email');

    const matches = matchPartnersForJob(db.v11.serviceJobs[0], db.v11.partnerProfiles);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].score).toBeGreaterThanOrEqual(matches[matches.length - 1].score);
  });

  it('verifies V1.1 demo master data minimums', () => {
    const db = buildSeedDatabase();
    expect(db.v11.partnerProfiles.length).toBeGreaterThanOrEqual(60);
    expect(db.v11.partnerApplications.length).toBeGreaterThanOrEqual(10);
    expect(db.v11.partnerStores.length).toBeGreaterThanOrEqual(10);
    expect(db.v11.professionalSkills.length).toBeGreaterThanOrEqual(30);
    expect(db.v11.referralLinks.length).toBeGreaterThanOrEqual(30);
    expect(db.v11.partnerLeadRegistrations.length).toBeGreaterThanOrEqual(50);
    expect(db.v11.serviceJobs.length).toBeGreaterThanOrEqual(20);
    expect(db.v11.jobProposals.length).toBeGreaterThanOrEqual(30);
    expect(db.v11.workOrders.length).toBeGreaterThanOrEqual(15);
    expect(db.v11.purchaseOrders.length).toBeGreaterThanOrEqual(10);
    expect(db.v11.partnerCourses.length).toBeGreaterThanOrEqual(10);
    expect(db.v11.salesMaterials.length).toBeGreaterThanOrEqual(20);
    expect(db.v11.commissionRules.length).toBe(12);
  });

  it('normalizes domain search inputs accurately including Vietnamese URLs and custom TLDs', () => {
    const vn = normalizeDomainInput('https://www.ROARCoffee.com.vn/lien-he');
    expect(vn.baseLabel).toBe('roarcoffee');
    expect(vn.detectedExt).toBe('.com.vn');
    expect(vn.exactCustomDomain).toBeNull();

    const custom = normalizeDomainInput('MyBrand.co');
    expect(custom.exactCustomDomain).toBe('mybrand.co');
    expect(custom.baseLabel).toBe('mybrand');
  });

  it('executes 1-tap service registration -> complete profile -> customer & pending order without auto-pay', () => {
    const prevLeadCount = useNexoStore.getState().db.leads.length;
    const prevCusCount = useNexoStore.getState().db.customers.length;
    const prevOrdCount = useNexoStore.getState().db.orders.length;

    const reg = v11Actions.createQuickRegistration({
      productId: 'PRD-001',
      productCode: 'NXO-DOM-001',
      productName: 'Tên miền nexoone.vn',
      serviceType: 'DOMAIN',
      planName: 'Đăng ký 1 năm',
      billingCycle: 'annually',
      unitPrice: 610000,
    });
    expect(reg.regStatus).toBe('pending_profile');
    expect(useNexoStore.getState().db.leads.length).toBe(prevLeadCount + 1);

    const invalid = v11Actions.completeQuickRegistration(reg.id, {
      customerType: 'business',
      fullName: 'A',
      email: 'bad-email',
      phone: '123',
      companyName: '',
    });
    expect(invalid.ok).toBe(false);

    const done = v11Actions.completeQuickRegistration(reg.id, {
      customerType: 'business',
      fullName: 'Nguyễn Minh Anh',
      email: 'minhanh@abc-demo.vn',
      phone: '0901234567',
      companyName: 'Công ty ABC Demo',
      taxCode: '0312345678',
      companySize: 'sme',
    });
    expect(done.ok).toBe(true);
    expect(done.registration?.regStatus).toBe('converted_customer');

    const after = useNexoStore.getState().db;
    expect(after.customers.length).toBe(prevCusCount + 1);
    expect(after.orders.length).toBe(prevOrdCount + 1);
    const createdOrder = after.orders.find((o) => o.id === done.orderId);
    expect(createdOrder?.paymentStatus).toBe('pending');
    expect(createdOrder?.orderStatus).toBe('pending_payment');
    const createdLead = after.leads.find((l) => l.id === reg.leadId);
    expect(createdLead?.stage).toBe('Won');
    expect(createdLead?.convertedCustomerId).toBe(done.customerId);
  });
});
