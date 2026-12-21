import { useNexoStore } from './useNexoStore';
import { demoRepository } from '../repositories/storage';
import { calculateRenewalExpiry, calculateRenewalQuote } from '../services/renewalService';
import { checkLeadDuplicate } from '../services/partnerMatchingService';
import { appendLedgerEntryImmutable, releaseReservedBalance, reservePayoutBalance, settleReservedPayout } from '../services/partnerLedgerService';
import { addDaysIso, genId, slugify } from '../utils/format';
import type { NexoDatabase } from '../types';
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

    const quote = calculateRenewalQuote({
      monthlyUnitPrice: monthlyUnit,
      monthlySupplierCost: Math.round(monthlyUnit * 0.55),
      months: params.months,
      discountPct: params.discountPct,
      couponDiscount,
      vatRate: state.db.taxSettings.enabled ? state.db.taxSettings.defaultVatRate : 0,
      commissionRatePct: 8,
    });

    const now = new Date().toISOString();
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
            detail: `Demo Payment · Lãi gộp ước tính nội bộ được ghi nhận`,
            amount: quote.totalPayable,
          });
        }
        // Record renewal commission on active partner if referral active
        if (d.activePartnerReferralCode) {
          const pp = d.v11.partnerProfiles.find((p) => p.referralCode === d.activePartnerReferralCode);
          if (pp) {
            pp.pendingBalance += quote.commissionAmount;
            const res = appendLedgerEntryImmutable(d.v11.partnerLedger, {
              id: genId('LED'),
              transactionCode: `TX-RNW-${renewalOrder.code}`,
              partnerId: pp.id,
              sourceType: 'commission',
              sourceId: renewalOrder.id,
              entryType: 'commission_pending',
              amount: quote.commissionAmount,
              currency: 'VND',
              reference: `Hoa hồng gia hạn ${renewalOrder.code}`,
              idempotencyKey: `RNW_COM:${key}:${pp.id}`,
              createdAt: now,
              createdBy: 'Renewal Engine (Demo)',
            });
            d.v11.partnerLedger = res.entries;
          }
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
        ord.timeline.push({
          time: now,
          label: `Thanh toán đợt "${m.label}" (+${payAmt.toLocaleString('vi-VN')} ₫)`,
          actor: 'Demo Payment',
        });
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

  updateWorkOrderStatus(woId: string, nextStatus: WorkOrderStatus) {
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
          pp.availableBalance += wo.agreedCost;
          d.v11.partnerLedger = appendLedgerEntryImmutable(d.v11.partnerLedger, {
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
            createdBy: 'Project Manager (Demo)',
          }).entries;
        }
      }
    });
    useNexoStore.getState().addToast({ type: 'success', title: `Work Order → ${nextStatus}` });
  },

  submitDeliverable(woId: string, title: string, previewUrl: string, note: string) {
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
    useNexoStore.getState().addToast({ type: 'success', title: 'Đã gửi sản phẩm bàn giao.' });
  },

  reviewDeliverable(woId: string, deliverableId: string, level: 'internal' | 'customer', decision: 'approved' | 'revision_requested', feedback: string) {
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
    });
    useNexoStore.getState().addToast({ type: 'info', title: `Đã cập nhật nghiệm thu (${level}): ${decision}` });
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
};
