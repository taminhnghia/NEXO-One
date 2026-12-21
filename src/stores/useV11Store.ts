import { useNexoStore } from './useNexoStore';
import { demoRepository } from '../repositories/storage';
import { calculateRenewalExpiry, calculateRenewalQuote } from '../services/renewalService';
import { checkLeadDuplicate } from '../services/partnerMatchingService';
import { appendLedgerEntryImmutable, releaseReservedBalance, reservePayoutBalance, settleReservedPayout } from '../services/partnerLedgerService';
import { addDaysIso, genId, slugify } from '../utils/format';
import {
  recordCommissionAndLedgerEvent,
  resolveCommissionRule,
  resolveRenewalAttribution,
} from '../services/unifiedCommissionService';
import { validateWorkOrderTransition } from '../services/workOrderStateMachine';
import { canMutateWorkOrder } from '../services/accessControlService';
import type { BillingCycle, NexoDatabase, Order, Quotation, ServiceType } from '../types';
import type {
  AgencyTeamMember,
  CommissionRule,
  JobProposal,
  LeadDispute,
  MatchingWeights,
  PartnerApplication,
  PartnerApplicationStatus,
  PartnerLeadRegistration,
  PartnerLevelV11,
  PartnerProfile,
  PartnerStore,
  PartnerTypeCode,
  ProjectCostItem,
  PurchaseOrder,
  QuickServiceRegistration,
  RenewalOrder,
  ServiceJob,
  Supplier,
  WorkOrder,
  WorkOrderStatus,
} from '../types/v11';

function mutateV11(mutator: (db: NexoDatabase) => void) {
  const current = useNexoStore.getState().db;
  const cloned = structuredClone(current);
  mutator(cloned);
  demoRepository.save(cloned);
  useNexoStore.setState({ db: cloned });
}

export const v11Actions = {
  setActivePartnerProfile(profileId: string) {
    mutateV11((d) => {
      d.v11.activePartnerProfileId = profileId;
    });
  },

  // --- Renewal Orders (P0 fix: never extend expiry directly without payment success) ---
  createAndProcessRenewal(params: {
    subscriptionId: string;
    months: number;
    cycleLabel: string;
    discountPct: number;
    couponCode?: string;
    simulatedOutcome: 'paid' | 'failed';
    idempotencyKey?: string;
  }): { ok: boolean; message: string; order?: RenewalOrder } {
    const state = useNexoStore.getState();
    const sub = state.db.subscriptions.find((s) => s.id === params.subscriptionId);
    if (!sub) return { ok: false, message: 'Không tìm thấy thuê bao.' };

    const key = params.idempotencyKey || `RNW:${sub.id}:${params.months}:${new Date().toISOString().slice(0, 13)}`;
    if (state.db.v11.processedPaymentEvents.includes(key)) {
      return { ok: false, message: 'Giao dịch gia hạn này đã được xử lý trước đó (chống trùng).' };
    }

    const monthlyUnit =
      sub.billingCycle === 'annually'
        ? Math.round(sub.renewalPrice / 12)
        : sub.billingCycle === 'quarterly'
        ? Math.round(sub.renewalPrice / 3)
        : sub.renewalPrice;
    const coupon = params.couponCode
      ? state.db.coupons.find((c) => c.code.toUpperCase() === params.couponCode!.trim().toUpperCase() && c.status === 'active')
      : undefined;
    const rawGross = monthlyUnit * params.months;
    const couponDiscount = coupon
      ? coupon.discountType === 'percent'
        ? Math.min(Math.round((rawGross * coupon.value) / 100), coupon.maxDiscount || rawGross)
        : Math.min(coupon.value, rawGross)
      : 0;

    const now = new Date().toISOString();
    // P0 Fix: Resolve renewal attribution strictly from CustomerOwnershipRecord & CommissionRule
    // NEVER use hardcoded 8% or browser activePartnerReferralCode!
    const attribution = resolveRenewalAttribution(
      state.db,
      sub.id,
      sub.organizationId,
      sub.serviceType,
      now
    );

    const quote = calculateRenewalQuote({
      monthlyUnitPrice: monthlyUnit,
      monthlySupplierCost: Math.round(monthlyUnit * 0.55),
      months: params.months,
      discountPct: params.discountPct,
      couponDiscount,
      vatRate: state.db.taxSettings.enabled ? state.db.taxSettings.defaultVatRate : 0,
      commissionRatePct: attribution.ratePct,
    });

    const nextExpiry = calculateRenewalExpiry(sub.endDate, now, params.months, 'extend_from_expiry', 7);
    const renewalOrder: RenewalOrder = {
      id: genId('RNW'),
      code: `GH-${String(state.db.v11.renewalOrders.length + 1).padStart(4, '0')}`,
      subscriptionId: sub.id,
      organizationId: sub.organizationId,
      productName: sub.productName,
      cycleMonths: params.months,
      cycleLabel: params.cycleLabel,
      basePrice: quote.grossPrice,
      supplierCost: quote.supplierCost,
      discountAmount: quote.cycleDiscount + quote.couponDiscount,
      couponCode: coupon?.code,
      taxAmount: quote.taxAmount,
      totalAmount: quote.totalPayable,
      grossProfit: quote.grossProfit,
      renewalCommission: quote.commissionAmount,
      renewalOfficer: 'Đặng Ngọc Linh',
      customerExpiryBefore: sub.endDate,
      customerExpiryAfter: nextExpiry,
      supplierExpiryDate: addDaysIso(nextExpiry, -5),
      paymentStatus: params.simulatedOutcome,
      idempotencyKey: key,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };

    mutateV11((d) => {
      d.v11.renewalOrders = [renewalOrder, ...d.v11.renewalOrders];
      if (params.simulatedOutcome === 'paid') {
        d.v11.processedPaymentEvents.push(key);
        const sRec = d.subscriptions.find((s) => s.id === sub.id);
        if (sRec) {
          sRec.endDate = nextExpiry;
          sRec.nextBillingDate = nextExpiry;
          sRec.subStatus = 'Active';
          sRec.updatedAt = now;
          sRec.history.unshift({
            date: now,
            action: `Gia hạn ${params.cycleLabel} thành công (${renewalOrder.code})`,
            detail: `Demo Payment · ${attribution.reason}`,
            amount: quote.totalPayable,
          });
        }
        // Record renewal commission strictly from contract ownership policy (NEVER browser referral cookie)
        if (attribution.partnerId && attribution.ratePct > 0) {
          recordCommissionAndLedgerEvent(d, {
            partnerId: attribution.partnerId,
            orderId: renewalOrder.id,
            orderCode: renewalOrder.code,
            subscriptionId: sub.id,
            commissionType: 'recurring',
            serviceType: sub.serviceType,
            netRevenueExclTax: quote.netBeforeTax,
            directCost: quote.supplierCost,
            overrideRatePct: attribution.ratePct,
            sourceEventId: renewalOrder.id,
            idempotencyKey: `RNW_COM:${key}:${attribution.partnerId}`,
            actor: 'Unified Renewal Commission Engine',
          });
        }
        if (attribution.splitSecondary && attribution.splitSecondary.ratePct > 0) {
          recordCommissionAndLedgerEvent(d, {
            partnerId: attribution.splitSecondary.partnerId,
            orderId: renewalOrder.id,
            orderCode: renewalOrder.code,
            subscriptionId: sub.id,
            commissionType: 'recurring',
            serviceType: sub.serviceType,
            netRevenueExclTax: quote.netBeforeTax,
            directCost: quote.supplierCost,
            overrideRatePct: attribution.splitSecondary.ratePct,
            sourceEventId: renewalOrder.id,
            idempotencyKey: `RNW_COM_SPLIT:${key}:${attribution.splitSecondary.partnerId}`,
            actor: 'Unified Renewal Commission Engine',
          });
        }
      }
    });

    if (params.simulatedOutcome === 'failed') {
      state.addToast({ type: 'error', title: `Thanh toán gia hạn ${renewalOrder.code} thất bại. Thời hạn dịch vụ không thay đổi.` });
      return { ok: false, message: 'Thanh toán thất bại — không gia hạn.', order: renewalOrder };
    }
    state.addToast({ type: 'success', title: `Gia hạn thành công (${renewalOrder.code}) đến ${nextExpiry.slice(0, 10)}.` });
    return { ok: true, message: 'Gia hạn thành công.', order: renewalOrder };
  },

  // --- Installment Milestone Demo Payment ---
  payOrderMilestone(milestoneId: string, amount?: number) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      const m = d.v11.paymentSchedules.find((x) => x.id === milestoneId);
      if (!m || m.paymentStatus === 'paid') return;
      const payAmt = Math.min(m.outstandingAmount, Math.max(0, Math.round(amount ?? m.outstandingAmount)));
      m.receivedAmount += payAmt;
      m.outstandingAmount = Math.max(0, m.expectedAmount - m.receivedAmount);
      m.paymentStatus = m.outstandingAmount === 0 ? 'paid' : 'partial';
      m.paidAt = now;
      m.transactionRef = `DEMO-PM-${Date.now().toString(36).toUpperCase()}`;

      // Update parent order paymentStatus strictly from total milestones
      const siblings = d.v11.paymentSchedules.filter((x) => x.orderId === m.orderId);
      const totalExp = siblings.reduce((s, x) => s + x.expectedAmount, 0);
      const totalRec = siblings.reduce((s, x) => s + x.receivedAmount, 0);
      const ord = d.orders.find((o) => o.id === m.orderId);
      if (ord) {
        if (totalRec >= totalExp) {
          ord.paymentStatus = 'paid';
          ord.orderStatus = 'paid';
        } else if (totalRec > 0) {
          ord.paymentStatus = 'partial';
        }
        ord.paymentRecords = ord.paymentRecords || [];
        ord.paymentRecords.unshift({
          id: genId('PAYREC'),
          amount: payAmt,
          method: ord.paymentMethod,
          reference: m.transactionRef,
          recordedAt: now,
          recordedBy: 'Installment Milestone (Demo)',
          isDemo: true,
        });
        ord.timeline.push({
          time: now,
          label: `Thanh toán đợt "${m.label}" (+${payAmt.toLocaleString('vi-VN')} ₫)`,
          actor: 'Demo Payment',
        });
        if (ord.referralPartnerId && payAmt > 0) {
          const primaryService = ord.items[0]?.serviceType || 'PROJECT';
          const taxRatio = 1 + (ord.pricing.taxRate || 0) / 100;
          const netPortion = Math.round(payAmt / taxRatio);
          const rule = resolveCommissionRule(d, primaryService, now);
          if (rule) {
            recordCommissionAndLedgerEvent(d, {
              partnerId: ord.referralPartnerId,
              orderId: ord.id,
              orderCode: ord.code,
              commissionType: 'first_purchase',
              serviceType: primaryService,
              netRevenueExclTax: netPortion,
              directCost: Math.round(netPortion * 0.55),
              sourceEventId: m.id,
              idempotencyKey: `MILESTONE_COM:${m.id}:${ord.referralPartnerId}`,
              actor: 'Milestone Commission Engine',
            });
          }
        }
      }
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã ghi nhận thanh toán Demo cho đợt thanh toán.' });
  },

  // --- Partner Onboarding Applications ---
  submitPartnerApplication(input: Omit<PartnerApplication, 'id' | 'code' | 'approvedTypes' | 'applicationStatus' | 'status' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    const app: PartnerApplication = {
      ...input,
      id: genId('APP'),
      code: `HS-DT-${String(useNexoStore.getState().db.v11.partnerApplications.length + 1).padStart(3, '0')}`,
      approvedTypes: [],
      applicationStatus: 'Submitted',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    mutateV11((d) => {
      d.v11.partnerApplications = [app, ...d.v11.partnerApplications];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã gửi hồ sơ đăng ký đối tác ${app.code}` });
    return app;
  },

  reviewPartnerApplication(
    appId: string,
    status: PartnerApplicationStatus,
    options?: { approvedTypes?: PartnerTypeCode[]; level?: PartnerLevelV11; commissionRate?: number; note?: string }
  ) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      const app = d.v11.partnerApplications.find((a) => a.id === appId);
      if (!app) return;
      app.applicationStatus = status;
      if (options?.note) app.internalNote = options.note;
      if (options?.level) app.assignedLevel = options.level;
      if (options?.commissionRate !== undefined) app.assignedCommissionRate = options.commissionRate;
      if (options?.approvedTypes) app.approvedTypes = options.approvedTypes;
      app.updatedAt = now;

      if (status === 'Approved' && !app.createdPartnerId) {
        const refCode = `NXO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        const ppId = genId('PP');
        const profile: PartnerProfile = {
          id: ppId,
          code: `PTN-${String(d.v11.partnerProfiles.length + 1).padStart(3, '0')}`,
          slug: slugify(`${app.applicantName}-${ppId.slice(-4)}`),
          displayName: app.applicantName,
          legalName: app.legalName || app.applicantName,
          entityType: app.entityType,
          partnerTypes: app.approvedTypes.length ? app.approvedTypes : app.requestedTypes,
          representative: app.applicantName,
          email: app.email,
          phone: app.phone,
          country: 'Việt Nam',
          province: app.province,
          district: '',
          serviceArea: app.province,
          languages: ['Tiếng Việt'],
          intro: app.portfolioSummary,
          experienceYears: app.experienceYears,
          skills: app.skills,
          industries: app.industries,
          serviceCategories: app.serviceCategories,
          salesCategories: app.salesCategories,
          portfolioItems: [],
          certifications: [],
          availability: 'available',
          workMode: 'remote',
          capacityPerMonth: 3,
          currentWorkload: 0,
          hourlyRate: 300000,
          dailyRate: 2000000,
          projectRateFrom: 5000000,
          deliveryTimeDays: 10,
          accountManager: 'Nguyễn Quang Minh',
          level: app.assignedLevel || 'Registered',
          approvalStatus: 'approved',
          verificationStatus: 'demo_verified',
          visibility: 'public',
          rating: 5,
          onTimeRate: 100,
          revisionRate: 0,
          completedProjects: 0,
          referralCode: refCode,
          commissionRate: app.assignedCommissionRate || 10,
          joinDate: now,
          pendingBalance: 0,
          availableBalance: 0,
          reservedBalance: 0,
          paidBalance: 0,
          reversedBalance: 0,
          adjustmentBalance: 0,
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        };
        d.v11.partnerProfiles = [profile, ...d.v11.partnerProfiles];
        app.createdPartnerId = ppId;
      }
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã cập nhật trạng thái hồ sơ: ${status}` });
  },

  // --- Partner Lead Registration & Duplicate Protection ---
  registerPartnerLead(
    input: Omit<PartnerLeadRegistration, 'id' | 'code' | 'protectionUntil' | 'registrationStatus' | 'status' | 'createdAt' | 'updatedAt'>
  ): { ok: boolean; isDuplicate: boolean; message: string } {
    const db = useNexoStore.getState().db;
    const dup = checkLeadDuplicate(
      { email: input.email, phone: input.phone, taxId: input.taxId, companyName: input.companyName, website: input.website },
      db.v11.partnerLeadRegistrations
    );
    const now = new Date().toISOString();
    const record: PartnerLeadRegistration = {
      ...input,
      id: genId('PLD'),
      code: `PL-${String(db.v11.partnerLeadRegistrations.length + 1).padStart(3, '0')}`,
      protectionUntil: addDaysIso(now, input.protectionDays),
      registrationStatus: dup.isDuplicate ? 'duplicate_flagged' : 'pending',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    mutateV11((d) => {
      d.v11.partnerLeadRegistrations = [record, ...d.v11.partnerLeadRegistrations];
    });
    if (dup.isDuplicate) {
      useNexoStore.getState().addToast({
        type: 'warning',
        title: `Phát hiện trùng khớp (${dup.matchType}).`,
        message: 'Hệ thống bảo mật không hiển thị thông tin đối tác khác. Sales Manager sẽ thẩm định.',
      });
      return { ok: true, isDuplicate: true, message: `Đã gửi kèm cờ trùng lặp (${dup.matchType}).` };
    }
    useNexoStore.getState().addToast({ type: 'success', title: `Đã đăng ký bảo vệ Lead ${record.code} (${input.protectionDays} ngày).` });
    return { ok: true, isDuplicate: false, message: 'Đăng ký thành công.' };
  },

  updatePartnerLeadStatus(leadId: string, status: PartnerLeadRegistration['registrationStatus']) {
    mutateV11((d) => {
      const l = d.v11.partnerLeadRegistrations.find((x) => x.id === leadId);
      if (l) {
        l.registrationStatus = status;
        l.updatedAt = new Date().toISOString();
      }
    });
  },

  resolveLeadDispute(disputeId: string, status: LeadDispute['disputeStatus'], note: string) {
    mutateV11((d) => {
      const disp = d.v11.leadDisputes.find((x) => x.id === disputeId);
      if (disp) {
        disp.disputeStatus = status;
        disp.resolutionNote = note;
        disp.resolvedBy = 'Sales Manager (Demo)';
        disp.updatedAt = new Date().toISOString();
      }
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã ghi nhận quyết định xử lý tranh chấp Lead.' });
  },

  // --- Partner Mini Store ---
  savePartnerStore(store: PartnerStore) {
    mutateV11((d) => {
      const idx = d.v11.partnerStores.findIndex((s) => s.id === store.id || s.partnerId === store.partnerId);
      if (idx >= 0) d.v11.partnerStores[idx] = { ...store, updatedAt: new Date().toISOString() };
      else d.v11.partnerStores = [{ ...store, updatedAt: new Date().toISOString() }, ...d.v11.partnerStores];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã lưu cấu hình Partner Mini Store.' });
  },

  // --- Commission Rules CRUD ---
  saveCommissionRule(rule: CommissionRule) {
    mutateV11((d) => {
      const idx = d.v11.commissionRules.findIndex((r) => r.id === rule.id);
      if (idx >= 0) d.v11.commissionRules[idx] = { ...rule, updatedAt: new Date().toISOString() };
      else d.v11.commissionRules = [{ ...rule, updatedAt: new Date().toISOString() }, ...d.v11.commissionRules];
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã lưu chính sách hoa hồng ${rule.name}` });
  },

  // --- Partner Profile Payout Reservation (direct V1.1 Wallet) ---
  requestProfilePayout(partnerProfileId: string, amount: number, bankInfo: string) {
    const db = useNexoStore.getState().db;
    const pp = db.v11.partnerProfiles.find((x) => x.id === partnerProfileId);
    if (!pp) return { ok: false, message: 'Không tìm thấy đối tác.' };
    const res = reservePayoutBalance(
      {
        pendingBalance: pp.pendingBalance,
        availableBalance: pp.availableBalance,
        reservedBalance: pp.reservedBalance,
        paidBalance: pp.paidBalance,
        reversedBalance: pp.reversedBalance,
        adjustmentBalance: pp.adjustmentBalance,
      },
      amount
    );
    if (!res.ok) {
      useNexoStore.getState().addToast({ type: 'error', title: res.message });
      return res;
    }
    const now = new Date().toISOString();
    const reqId = genId('PAY');
    const code = `DS-${String(db.payoutRequests.length + 1).padStart(3, '0')}`;
    mutateV11((d) => {
      const pRec = d.v11.partnerProfiles.find((x) => x.id === partnerProfileId)!;
      Object.assign(pRec, res.next);
      const legacy = d.partners.find((x) => x.id === pRec.linkedPartnerId || x.referralCode === pRec.referralCode);
      if (legacy) {
        legacy.availableBalance = Math.max(0, legacy.availableBalance - Math.round(amount));
        legacy.reservedBalance = (legacy.reservedBalance || 0) + Math.round(amount);
      }
      d.payoutRequests = [
        {
          id: reqId,
          code,
          partnerId: partnerProfileId,
          partnerName: pRec.displayName,
          amount: Math.round(amount),
          bankInfo,
          payoutStatus: 'pending',
          note: 'Yêu cầu từ Ví Đối tác V1.1 (Demo)',
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        },
        ...d.payoutRequests,
      ];
      d.v11.partnerLedger = appendLedgerEntryImmutable(d.v11.partnerLedger, {
        id: genId('LED'),
        transactionCode: `TX-${code}`,
        partnerId: partnerProfileId,
        sourceType: 'payout',
        sourceId: reqId,
        entryType: 'payout_reserved',
        amount: -Math.round(amount),
        currency: 'VND',
        reference: `Giữ số dư yêu cầu thanh toán ${code}`,
        idempotencyKey: `PAY_RES:${reqId}`,
        createdAt: now,
        createdBy: pRec.displayName,
      }).entries;
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Đã tạm giữ ${Math.round(amount).toLocaleString('vi-VN')} ₫ cho ${code}.` });
    return res;
  },

  settleProfilePayout(payoutId: string, action: 'paid' | 'rejected') {
    const now = new Date().toISOString();
    mutateV11((d) => {
      const r = d.payoutRequests.find((x) => x.id === payoutId);
      if (!r || r.payoutStatus !== 'pending') return;
      const pp = d.v11.partnerProfiles.find((x) => x.id === r.partnerId || x.linkedPartnerId === r.partnerId);
      const legacy = pp
        ? d.partners.find((x) => x.id === pp.linkedPartnerId || x.referralCode === pp.referralCode)
        : d.partners.find((x) => x.id === r.partnerId);
      if (pp) {
        if (action === 'paid') {
          const settled = settleReservedPayout(pp, r.amount);
          if (settled.ok) Object.assign(pp, settled.next);
        } else {
          Object.assign(pp, releaseReservedBalance(pp, r.amount));
        }
        d.v11.partnerLedger = appendLedgerEntryImmutable(d.v11.partnerLedger, {
          id: genId('LED'),
          transactionCode: `TX-${action.toUpperCase()}-${r.code}`,
          partnerId: pp.id,
          sourceType: 'payout',
          sourceId: r.id,
          entryType: action === 'paid' ? 'payout_paid' : 'payout_released',
          amount: action === 'paid' ? -r.amount : r.amount,
          currency: 'VND',
          reference: action === 'paid' ? `Quyết toán Demo ${r.code}` : `Hoàn số dư khả dụng do từ chối ${r.code}`,
          idempotencyKey: `PAY_${action.toUpperCase()}:${r.id}`,
          createdAt: now,
          createdBy: 'Finance (Demo)',
        }).entries;
      }
      if (legacy) {
        if (action === 'paid') {
          legacy.reservedBalance = Math.max(0, (legacy.reservedBalance || 0) - r.amount);
          legacy.paidBalance += r.amount;
        } else {
          legacy.reservedBalance = Math.max(0, (legacy.reservedBalance || 0) - r.amount);
          legacy.availableBalance += r.amount;
        }
      }
      r.payoutStatus = action;
      r.updatedAt = now;
    });
    useNexoStore.getState().addToast({ type: 'success', title: action === 'paid' ? 'Đã quyết toán Demo.' : 'Đã từ chối và trả số dư về khả dụng.' });
  },

  // --- Service Jobs, Proposals, Work Orders & Dual Acceptance ---
  submitJobProposal(input: Omit<JobProposal, 'id' | 'code' | 'proposalStatus' | 'status' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      d.v11.jobProposals = [
        {
          ...input,
          id: genId('PRP'),
          code: `PR-${String(d.v11.jobProposals.length + 1).padStart(3, '0')}`,
          proposalStatus: 'submitted',
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        },
        ...d.v11.jobProposals,
      ];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã gửi đề xuất nhận việc.' });
  },

  acceptProposalAndCreateWorkOrder(proposalId: string) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      const prp = d.v11.jobProposals.find((p) => p.id === proposalId);
      if (!prp) return;
      const job = d.v11.serviceJobs.find((j) => j.id === prp.jobId);
      prp.proposalStatus = 'accepted';
      if (job) {
        job.jobStatus = 'assigned';
        job.selectedPartnerId = prp.partnerId;
      }
      const wo: WorkOrder = {
        id: genId('WO'),
        code: `WO-${String(d.v11.workOrders.length + 1).padStart(3, '0')}`,
        projectId: job?.projectId || d.projects[0]?.id || 'PRJ-01',
        projectTitle: job?.title || prp.jobTitle,
        organizationId: job?.organizationId || '',
        jobId: prp.jobId,
        partnerId: prp.partnerId,
        partnerName: prp.partnerName,
        title: prp.jobTitle,
        scope: job?.description || 'Theo đề xuất đã duyệt',
        paymentType: 'fixed',
        estimatedCost: prp.proposedPrice,
        agreedCost: prp.proposedPrice,
        startDate: now,
        deadline: addDaysIso(now, prp.proposedDays),
        acceptanceCriteria: 'Kiểm tra nội bộ và xác nhận khách hàng',
        workOrderStatus: 'Offered',
        deliverables: [],
        status: 'active',
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      d.v11.workOrders = [wo, ...d.v11.workOrders];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã duyệt đề xuất và tạo Work Order.' });
  },

  createServiceJob(job: Omit<ServiceJob, 'id' | 'code' | 'jobStatus' | 'invitedPartnerIds' | 'status' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      d.v11.serviceJobs = [
        {
          ...job,
          id: genId('JOB'),
          code: `JB-${String(d.v11.serviceJobs.length + 1).padStart(3, '0')}`,
          jobStatus: 'open',
          invitedPartnerIds: [],
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        },
        ...d.v11.serviceJobs,
      ];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã đăng Job lên Service Job Board.' });
  },

  updateWorkOrderStatus(woId: string, nextStatus: WorkOrderStatus): { ok: boolean; message: string } {
    const state = useNexoStore.getState();
    const target = state.db.v11.workOrders.find((w) => w.id === woId);
    if (!target) {
      state.addToast({ type: 'error', title: 'Không tìm thấy Work Order.' });
      return { ok: false, message: 'Không tìm thấy Work Order.' };
    }

    const ctx = {
      activeRole: state.activeRole,
      activePartnerProfileId: state.db.v11.activePartnerProfileId,
      activeOrgId: state.activeOrgId,
    };
    const permAction =
      nextStatus === 'Payment Eligible' || nextStatus === 'Settled'
        ? 'approve_payment'
        : nextStatus === 'Accepted'
        ? 'accept'
        : 'status_change';
    const perm = canMutateWorkOrder(target, ctx, permAction);
    if (!perm.allowed) {
      const msg = perm.reason || 'Không đủ quyền thay đổi trạng thái Work Order.';
      state.addToast({ type: 'error', title: msg });
      return { ok: false, message: msg };
    }

    const transition = validateWorkOrderTransition(target, nextStatus, state.activeRole);
    if (!transition.ok) {
      const msg = transition.reason || 'Chuyển trạng thái không hợp lệ.';
      state.addToast({ type: 'error', title: msg });
      return { ok: false, message: msg };
    }

    const now = new Date().toISOString();
    mutateV11((d) => {
      const wo = d.v11.workOrders.find((w) => w.id === woId);
      if (!wo) return;
      wo.workOrderStatus = nextStatus;
      wo.updatedAt = now;
      if (nextStatus === 'Payment Eligible' && !wo.settlementLedgerKey) {
        const key = `WO_INCOME:${wo.id}`;
        wo.settlementLedgerKey = key;
        const pp = d.v11.partnerProfiles.find((p) => p.id === wo.partnerId);
        if (pp) {
          const addedRes = appendLedgerEntryImmutable(d.v11.partnerLedger, {
            id: genId('LED'),
            transactionCode: `TX-${wo.code}`,
            partnerId: pp.id,
            sourceType: 'work_order',
            sourceId: wo.id,
            workOrderId: wo.id,
            entryType: 'service_income_approved',
            amount: wo.agreedCost,
            currency: 'VND',
            reference: `Thu nhập triển khai Work Order ${wo.code}`,
            idempotencyKey: key,
            createdAt: now,
            createdBy: state.activeRole,
          });
          d.v11.partnerLedger = addedRes.entries;
          if (addedRes.added) {
            pp.availableBalance += wo.agreedCost;
          }
        }
      }
    });
    state.addToast({ type: 'success', title: `Work Order ${target.code} → ${nextStatus}` });
    return { ok: true, message: `Đã chuyển trạng thái sang ${nextStatus}.` };
  },

  submitDeliverable(woId: string, title: string, previewUrl: string, note: string): { ok: boolean; message: string } {
    const state = useNexoStore.getState();
    const target = state.db.v11.workOrders.find((w) => w.id === woId);
    if (!target) {
      state.addToast({ type: 'error', title: 'Không tìm thấy Work Order.' });
      return { ok: false, message: 'Không tìm thấy Work Order.' };
    }
    const ctx = {
      activeRole: state.activeRole,
      activePartnerProfileId: state.db.v11.activePartnerProfileId,
      activeOrgId: state.activeOrgId,
    };
    const perm = canMutateWorkOrder(target, ctx, 'submit_deliverable');
    if (!perm.allowed) {
      const msg = perm.reason || 'Không đủ quyền nộp sản phẩm bàn giao.';
      state.addToast({ type: 'error', title: msg });
      return { ok: false, message: msg };
    }
    const transition = validateWorkOrderTransition(target, 'Submitted', state.activeRole);
    if (!transition.ok) {
      const msg = transition.reason || 'Không thể nộp bàn giao ở trạng thái hiện tại.';
      state.addToast({ type: 'error', title: msg });
      return { ok: false, message: msg };
    }
    const now = new Date().toISOString();
    mutateV11((d) => {
      const wo = d.v11.workOrders.find((w) => w.id === woId);
      if (!wo) return;
      wo.deliverables.unshift({
        id: genId('DLV'),
        workOrderId: woId,
        version: wo.deliverables.length + 1,
        title,
        previewUrl,
        note,
        submittedAt: now,
        internalStatus: 'pending',
        customerStatus: 'pending',
      });
      wo.workOrderStatus = 'Submitted';
      wo.updatedAt = now;
    });
    state.addToast({ type: 'success', title: 'Đã gửi sản phẩm bàn giao.' });
    return { ok: true, message: 'Đã gửi bàn giao.' };
  },

  reviewDeliverable(
    woId: string,
    deliverableId: string,
    level: 'internal' | 'customer',
    decision: 'approved' | 'revision_requested',
    feedback: string
  ): { ok: boolean; message: string } {
    const state = useNexoStore.getState();
    const target = state.db.v11.workOrders.find((w) => w.id === woId);
    if (!target) {
      state.addToast({ type: 'error', title: 'Không tìm thấy Work Order.' });
      return { ok: false, message: 'Không tìm thấy Work Order.' };
    }
    const ctx = {
      activeRole: state.activeRole,
      activePartnerProfileId: state.db.v11.activePartnerProfileId,
      activeOrgId: state.activeOrgId,
    };
    const perm = canMutateWorkOrder(target, ctx, level === 'internal' ? 'internal_review' : 'customer_review');
    if (!perm.allowed) {
      const msg = perm.reason || 'Không đủ quyền nghiệm thu.';
      state.addToast({ type: 'error', title: msg });
      return { ok: false, message: msg };
    }

    const now = new Date().toISOString();
    mutateV11((d) => {
      const wo = d.v11.workOrders.find((w) => w.id === woId);
      const del = wo?.deliverables.find((x) => x.id === deliverableId);
      if (!wo || !del) return;
      if (level === 'internal') del.internalStatus = decision;
      else del.customerStatus = decision;
      del.feedback = feedback;
      del.reviewedAt = now;
      if (decision === 'revision_requested') wo.workOrderStatus = 'Revision';
      else if (del.internalStatus === 'approved' && del.customerStatus === 'approved') wo.workOrderStatus = 'Approved';
      else if (del.internalStatus === 'approved') wo.workOrderStatus = 'Internal Review';
      wo.updatedAt = now;
    });
    state.addToast({ type: 'info', title: `Đã cập nhật nghiệm thu (${level}): ${decision}` });
    return { ok: true, message: 'Đã cập nhật nghiệm thu.' };
  },

  // --- Suppliers, Purchase Orders & Project Costs ---
  addSupplier(sup: Omit<Supplier, 'id' | 'code' | 'status' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      d.v11.suppliers = [
        { ...sup, id: genId('SUP'), code: `NCC-${String(d.v11.suppliers.length + 1).padStart(3, '0')}`, status: 'active', createdAt: now, updatedAt: now, isDemo: true },
        ...d.v11.suppliers,
      ];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã thêm nhà cung cấp.' });
  },

  addPurchaseOrder(po: Omit<PurchaseOrder, 'id' | 'code' | 'status' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      d.v11.purchaseOrders = [
        { ...po, id: genId('PO'), code: `PO-2026-${String(d.v11.purchaseOrders.length + 1).padStart(3, '0')}`, status: 'active', createdAt: now, updatedAt: now, isDemo: true },
        ...d.v11.purchaseOrders,
      ];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã tạo Purchase Order.' });
  },

  addProjectCostItem(item: Omit<ProjectCostItem, 'id'>) {
    mutateV11((d) => {
      d.v11.projectCosts = [{ ...item, id: genId('PC') }, ...d.v11.projectCosts];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã ghi nhận hạng mục chi phí dự án.' });
  },

  updateMatchingWeights(weights: MatchingWeights) {
    mutateV11((d) => {
      d.v11.matchingWeights = weights;
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã cập nhật trọng số Matching Engine.' });
  },

  // --- Agency Team ---
  addAgencyMember(member: Omit<AgencyTeamMember, 'id'>) {
    mutateV11((d) => {
      d.v11.agencyTeamMembers = [...d.v11.agencyTeamMembers, { ...member, id: genId('ATM') }];
    });
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã thêm thành viên đội ngũ Agency.' });
  },

  // --- Partner Academy Quiz & Internal Demo Certification ---
  completeCourseQuiz(partnerId: string, courseId: string, selectedOptionIndex: number): boolean {
    const course = useNexoStore.getState().db.v11.partnerCourses.find((c) => c.id === courseId);
    if (!course) return false;
    const passed = selectedOptionIndex === course.correctOptionIndex;
    mutateV11((d) => {
      const idx = d.v11.partnerEnrollments.findIndex((e) => e.partnerId === partnerId && e.courseId === courseId);
      const record = {
        partnerId,
        courseId,
        progress: passed ? 100 : 50,
        score: passed ? 100 : 0,
        completed: passed,
        completedAt: passed ? new Date().toISOString() : undefined,
        demoCertificateCode: passed ? `CERT-DEMO-${course.code}-${partnerId.slice(-3)}` : undefined,
      };
      if (idx >= 0) d.v11.partnerEnrollments[idx] = record;
      else d.v11.partnerEnrollments.push(record);
    });
    useNexoStore.getState().addToast({
      type: passed ? 'success' : 'warning',
      title: passed ? 'Hoàn thành khóa học! Đã cấp chứng nhận nội bộ (Demo).' : 'Đáp án chưa chính xác, vui lòng thử lại.',
    });
    return passed;
  },

  // --- 1-Tap Quick Service Registration -> Progressive Profile -> Customer ---
  createQuickRegistration(params: {
    productId: string;
    productCode: string;
    productName: string;
    serviceType: string;
    planId?: string;
    planName?: string;
    billingCycle: BillingCycle;
    quantity?: number;
    selectedConfig?: Record<string, string | number | boolean>;
    unitPrice: number;
    setupFee?: number;
    renewalPrice?: number;
    requiresQuote?: boolean;
  }): QuickServiceRegistration {
    const state = useNexoStore.getState();
    const now = new Date().toISOString();
    const regId = genId('QREG');
    const qty = Math.max(1, params.quantity || 1);
    const setupFee = params.setupFee || 0;
    const refCode = state.db.activePartnerReferralCode || undefined;
    const refPartner = refCode
      ? state.db.partners.find((p) => p.referralCode.toUpperCase() === refCode.toUpperCase())
      : undefined;
    const leadId = genId('LD');
    const estValue = (params.unitPrice + setupFee) * qty;

    const record: QuickServiceRegistration = {
      id: regId,
      code: `QREG-${1001 + (state.db.v11.quickRegistrations?.length || 0)}`,
      productId: params.productId,
      productCode: params.productCode,
      productName: params.productName,
      serviceType: params.serviceType,
      planId: params.planId,
      planName: params.planName || 'Gói tiêu chuẩn',
      billingCycle: params.billingCycle,
      quantity: qty,
      selectedConfig: params.selectedConfig || {},
      unitPrice: params.unitPrice,
      setupFee,
      renewalPrice: params.renewalPrice || params.unitPrice,
      requiresQuote: Boolean(params.requiresQuote),
      referralCode: refCode,
      leadId,
      regStatus: 'pending_profile',
      expiresAt: addDaysIso(now, 1),
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };

    mutateV11((d) => {
      if (!Array.isArray(d.v11.quickRegistrations)) d.v11.quickRegistrations = [];
      d.v11.quickRegistrations = [record, ...d.v11.quickRegistrations];

      // Immediately capture high-intent lead in CRM Pipeline
      d.leads = [
        {
          id: leadId,
          code: `LD-${String(d.leads.length + 1).padStart(3, '0')}`,
          name: `Khách 1 chạm (${record.code})`,
          companyName: 'Chờ khai báo thông tin',
          email: '',
          phone: '',
          source: '1-Tap Quick Register',
          interest: `${params.productName}${params.planName ? ` — ${params.planName}` : ''}`,
          estimatedValue: estValue,
          stage: 'New Lead',
          assignedTo: 'Sales Desk',
          notes: `Đăng ký nhanh 1 chạm mã ${record.code}. Đang chờ khách khai báo thông tin.`,
          referralPartnerId: refPartner?.id,
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        },
        ...d.leads,
      ];
    });

    state.addToast({
      type: 'success',
      title: `Đã đăng ký nhanh 1 chạm (${record.code})`,
      message: 'Khai báo thêm thông tin để hoàn tất hồ sơ khách hàng.',
    });
    return record;
  },

  saveQuickRegistrationDraft(
    regId: string,
    draft: Partial<
      Pick<
        QuickServiceRegistration,
        'customerType' | 'fullName' | 'email' | 'phone' | 'companyName' | 'taxCode' | 'address' | 'companySize' | 'notes'
      >
    >
  ) {
    const now = new Date().toISOString();
    mutateV11((d) => {
      const reg = d.v11.quickRegistrations?.find((r) => r.id === regId);
      if (!reg || reg.regStatus !== 'pending_profile') return;
      Object.assign(reg, draft);
      reg.updatedAt = now;
    });
  },

  completeQuickRegistration(
    regId: string,
    profile: {
      customerType: 'personal' | 'business';
      fullName: string;
      email: string;
      phone: string;
      companyName?: string;
      taxCode?: string;
      address?: string;
      companySize?: 'individual' | 'startup' | 'sme' | 'enterprise';
      notes?: string;
    }
  ): {
    ok: boolean;
    message: string;
    registration?: QuickServiceRegistration;
    customerId?: string;
    organizationId?: string;
    orderId?: string;
    quotationId?: string;
  } {
    const state = useNexoStore.getState();
    const existingReg = state.db.v11.quickRegistrations?.find((r) => r.id === regId);
    if (!existingReg) return { ok: false, message: 'Không tìm thấy yêu cầu đăng ký 1 chạm.' };
    if (existingReg.regStatus === 'converted_customer') {
      return {
        ok: true,
        message: 'Hồ sơ này đã được chuyển thành khách hàng trước đó.',
        registration: existingReg,
        customerId: existingReg.customerId,
        organizationId: existingReg.organizationId,
        orderId: existingReg.orderId,
        quotationId: existingReg.quotationId,
      };
    }

    const fullName = profile.fullName.trim();
    const email = profile.email.trim().toLowerCase();
    const phone = profile.phone.trim();
    const companyName =
      profile.customerType === 'business'
        ? (profile.companyName || '').trim() || fullName
        : fullName;

    if (fullName.length < 2) return { ok: false, message: 'Vui lòng nhập họ và tên người liên hệ.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Email không hợp lệ.' };
    if (phone.length < 8) return { ok: false, message: 'Số điện thoại tối thiểu 8 ký tự.' };
    if (profile.customerType === 'business' && (profile.companyName || '').trim().length < 2) {
      return { ok: false, message: 'Vui lòng nhập tên doanh nghiệp.' };
    }

    const now = new Date().toISOString();
    const orgId = genId('ORG');
    const cusId = genId('CUS');
    let createdOrderId: string | undefined;
    let createdQuotationId: string | undefined;
    let updatedReg: QuickServiceRegistration | undefined;

    mutateV11((d) => {
      const reg = d.v11.quickRegistrations?.find((r) => r.id === regId);
      if (!reg) return;

      // Reuse existing organization with same email if present; otherwise create a new customer org
      const matchedOrg = d.organizations.find((o) => o.email.toLowerCase() === email);
      const targetOrgId = matchedOrg ? matchedOrg.id : orgId;

      if (!matchedOrg) {
        d.organizations = [
          {
            id: targetOrgId,
            code: `ORG-${slugify(companyName).replace(/-/g, '').slice(0, 6).toUpperCase() || String(d.organizations.length + 1)}`,
            name: companyName,
            taxCode: (profile.taxCode || '').trim(),
            industry: profile.customerType === 'business' ? 'Doanh nghiệp SME' : 'Cá nhân',
            size: profile.customerType === 'personal' ? 'individual' : profile.companySize || 'sme',
            employeeCount: profile.customerType === 'personal' ? 1 : 10,
            branchCount: 1,
            email,
            phone,
            address: (profile.address || '').trim() || 'Chưa cập nhật địa chỉ',
            ownerUserId: cusId,
            status: 'active',
            createdAt: now,
            updatedAt: now,
            isDemo: true,
          },
          ...d.organizations,
        ];
      }

      // Create official CustomerRecord (or reuse if exact email already converted)
      const matchedCus = d.customers.find((c) => c.email.toLowerCase() === email);
      const targetCusId = matchedCus ? matchedCus.id : cusId;
      if (!matchedCus) {
        d.customers = [
          {
            id: targetCusId,
            code: `CUS-${String(d.customers.length + 1).padStart(3, '0')}`,
            organizationId: targetOrgId,
            fullName,
            companyName,
            email,
            phone,
            segment:
              profile.customerType === 'personal'
                ? 'Personal'
                : profile.companySize === 'enterprise'
                ? 'Enterprise'
                : profile.companySize === 'startup'
                ? 'Startup'
                : 'SME',
            totalSpent: 0,
            activeServicesCount: 0,
            accountOwner: 'Sales Desk',
            status: 'active',
            createdAt: now,
            updatedAt: now,
            isDemo: true,
          },
          ...d.customers,
        ];
      }

      // Update CRM lead linked during 1-tap registration
      if (reg.leadId) {
        const lead = d.leads.find((l) => l.id === reg.leadId);
        if (lead) {
          lead.name = fullName;
          lead.companyName = companyName;
          lead.email = email;
          lead.phone = phone;
          lead.stage = 'Won';
          lead.convertedCustomerId = targetCusId;
          lead.notes = `${lead.notes}\nĐã khai báo hoàn tất và chuyển thành Khách hàng ${targetCusId}.`;
          lead.updatedAt = now;
        }
      }

      // Create pending_payment Order (never auto-paid) or draft Quotation
      const subtotal = (reg.unitPrice + reg.setupFee) * reg.quantity;
      const taxRate = d.taxSettings.enabled ? d.taxSettings.defaultVatRate : 0;
      const taxAmount = Math.round((subtotal * taxRate) / 100);
      const total = subtotal + taxAmount;

      if (reg.requiresQuote) {
        const qId = genId('QUO');
        createdQuotationId = qId;
        const quote: Quotation = {
          id: qId,
          code: `BG-${2026}-${100 + d.quotations.length}`,
          organizationId: targetOrgId,
          customerName: companyName,
          customerEmail: email,
          title: `Yêu cầu báo giá: ${reg.productName}`,
          items: [
            {
              id: genId('QI'),
              productId: reg.productId,
              name: reg.productName,
              description: `${reg.planName || 'Cấu hình tùy chỉnh'} (Từ đăng ký 1 chạm ${reg.code})`,
              quantity: reg.quantity,
              unitPrice: reg.unitPrice,
              setupFee: reg.setupFee,
              billingCycle: reg.billingCycle,
              discount: 0,
            },
          ],
          subtotal,
          discountTotal: 0,
          taxRate,
          taxAmount,
          totalAmount: total,
          validUntil: addDaysIso(now, 14),
          notes: profile.notes || `Chuyển từ đăng ký 1 chạm ${reg.code}.`,
          terms: 'Báo giá có hiệu lực 14 ngày (Demo Mode).',
          quoteStatus: 'draft',
          salesOwner: 'Sales Desk',
          leadId: reg.leadId,
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        };
        d.quotations = [quote, ...d.quotations];
      } else {
        const oId = genId('ORD');
        createdOrderId = oId;
        const prod = d.products.find((p) => p.id === reg.productId);
        const refPartner = reg.referralCode
          ? d.partners.find((p) => p.referralCode.toUpperCase() === reg.referralCode!.toUpperCase())
          : undefined;
        const order: Order = {
          id: oId,
          code: `NXO-ORD-${1061 + d.orders.length}`,
          organizationId: targetOrgId,
          customerId: targetCusId,
          customerName: companyName,
          customerEmail: email,
          customerType: profile.customerType,
          companyName: profile.customerType === 'business' ? companyName : undefined,
          taxCode: (profile.taxCode || '').trim() || undefined,
          billingAddress: (profile.address || '').trim() || undefined,
          deploymentNotes: profile.notes || undefined,
          items: [
            {
              id: genId('OI'),
              productId: reg.productId,
              productCode: reg.productCode,
              productName: reg.productName,
              serviceType: reg.serviceType as ServiceType,
              planName: reg.planName,
              billingCycle: reg.billingCycle,
              quantity: reg.quantity,
              unitPrice: reg.unitPrice,
              costPrice: prod?.costPrice || Math.round(reg.unitPrice * 0.55),
              setupFee: reg.setupFee,
              renewalPrice: reg.renewalPrice,
              selectedConfig: reg.selectedConfig,
              selectedAddonNames: [],
              lineTotal: subtotal,
            },
          ],
          pricing: {
            subtotalFirstPayment: reg.unitPrice * reg.quantity,
            subtotalRecurring: reg.renewalPrice * reg.quantity,
            setupFeesTotal: reg.setupFee * reg.quantity,
            discountAmount: 0,
            taxRate,
            taxAmount,
            totalFirstPayment: total,
            totalAnnualizedFirstYear:
              reg.billingCycle === 'monthly'
                ? reg.unitPrice * reg.quantity * 12 + reg.setupFee * reg.quantity
                : reg.billingCycle === 'quarterly'
                ? reg.unitPrice * reg.quantity * 4 + reg.setupFee * reg.quantity
                : total,
            totalRenewalEstimate: reg.renewalPrice * reg.quantity,
            adBudgetSeparated: 0,
            currency: 'VND',
            exchangeRateUsed: 1,
          },
          paymentMethod: 'demo_sim',
          paymentStatus: 'pending',
          orderStatus: 'pending_payment',
          referralPartnerId: refPartner?.id,
          referralCode: refPartner?.referralCode,
          timeline: [
            { time: reg.createdAt, label: `Đăng ký nhanh 1 chạm (${reg.code})`, actor: 'Khách truy cập' },
            { time: now, label: 'Hoàn tất khai báo thông tin & trở thành khách hàng', actor: fullName },
          ],
          status: 'active',
          createdAt: now,
          updatedAt: now,
          isDemo: true,
        };
        d.orders = [order, ...d.orders];
      }

      reg.customerType = profile.customerType;
      reg.fullName = fullName;
      reg.email = email;
      reg.phone = phone;
      reg.companyName = companyName;
      reg.taxCode = (profile.taxCode || '').trim() || undefined;
      reg.address = (profile.address || '').trim() || undefined;
      reg.companySize = profile.companySize;
      reg.notes = (profile.notes || '').trim() || undefined;
      reg.regStatus = 'converted_customer';
      reg.customerId = targetCusId;
      reg.organizationId = targetOrgId;
      reg.orderId = createdOrderId;
      reg.quotationId = createdQuotationId;
      reg.completedAt = now;
      reg.updatedAt = now;
      updatedReg = structuredClone(reg);
    });

    // Switch active workspace org to the newly registered customer org for seamless portal entry
    if (updatedReg?.organizationId) {
      useNexoStore.getState().setActiveOrgId(updatedReg.organizationId);
    }

    state.addToast({
      type: 'success',
      title: `Chào mừng ${companyName} trở thành khách hàng NEXO ONE!`,
      message: createdOrderId
        ? 'Đã tạo đơn hàng chờ thanh toán trong Cổng Khách hàng.'
        : 'Đã tạo yêu cầu báo giá trong Cổng Khách hàng.',
    });

    return {
      ok: true,
      message: 'Đã hoàn tất khai báo và trở thành khách hàng chính thức.',
      registration: updatedReg,
      customerId: updatedReg?.customerId,
      organizationId: updatedReg?.organizationId,
      orderId: createdOrderId,
      quotationId: createdQuotationId,
    };
  },
};
