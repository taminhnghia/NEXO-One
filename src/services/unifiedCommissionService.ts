import type { Commission, NexoDatabase, Order } from '../types';
import type { CommissionRule, PartnerLedgerEntry } from '../types/v11';
import type { CustomerOwnershipRecord } from '../types/v12';
import { appendLedgerEntryImmutable, reverseCommissionBalance } from './partnerLedgerService';
import { calculateCommissionByRule, calculatePartialRefundReversal } from './commissionService';
import { genId } from '../utils/format';

export interface ResolvedCommissionPolicy {
  rule: CommissionRule | null;
  ratePct: number;
  baseType: CommissionRule['baseType'];
  partnerId: string | null;
  splitSecondary?: { partnerId: string; ratePct: number };
  reason: string;
}

/**
 * Resolves the authoritative CommissionRule for a product category/service type & effective date.
 * Eliminates hardcoded commissionRatePct: 8 defaults.
 */
export function resolveCommissionRule(
  db: NexoDatabase,
  serviceType: string,
  asOfIso: string
): CommissionRule | null {
  const map: Record<string, string> = {
    DOMAIN: 'domain',
    HOSTING: 'hosting',
    CLOUD_SERVER: 'cloud',
    EMAIL_LICENSE: 'email',
    SAAS: 'saas',
    PROJECT: 'website',
    MARKETING_RETAINER: 'marketing',
    CREATIVE_SERVICE: 'branding',
    MANAGED_SERVICE: 'managed',
    DIGITAL_DOWNLOAD: 'digital',
    CONSULTING: 'consulting',
    CUSTOM_QUOTE: 'erp',
  };
  const key = map[serviceType] || serviceType.toLowerCase();
  const asOfMs = new Date(asOfIso).getTime();

  const exact = db.v11.commissionRules.find((r) => {
    if (!r.active) return false;
    const effMs = r.effectiveFrom ? new Date(r.effectiveFrom).getTime() : 0;
    return r.categoryKey.toLowerCase() === key && effMs <= asOfMs;
  });
  if (exact) return exact;

  return db.v11.commissionRules.find((r) => r.active && r.effectiveFrom && new Date(r.effectiveFrom).getTime() <= asOfMs) || null;
}

/**
 * Resolves renewal attribution strictly from CustomerOwnershipRecord & original subscription contract.
 * P0 Fix: NEVER reads browser activePartnerReferralCode for renewals.
 */
export function resolveRenewalAttribution(
  db: NexoDatabase,
  subscriptionId: string,
  organizationId: string,
  serviceType: string,
  asOfIso: string
): ResolvedCommissionPolicy {
  const ownership: CustomerOwnershipRecord | undefined =
    db.v12?.customerOwnerships.find((o) => o.subscriptionId === subscriptionId) ||
    db.v12?.customerOwnerships.find((o) => o.organizationId === organizationId && !o.subscriptionId);

  if (!ownership) {
    return {
      rule: null,
      ratePct: 0,
      baseType: 'net_revenue',
      partnerId: null,
      reason: 'Không có hồ sơ Customer Ownership gắn với thuê bao gốc — không tự động gán mã giới thiệu trình duyệt.',
    };
  }

  if (ownership.renewalPolicy === 'no_renewal_commission') {
    return {
      rule: null,
      ratePct: 0,
      baseType: 'net_revenue',
      partnerId: null,
      reason: 'Chính sách hợp đồng gốc không chi trả hoa hồng gia hạn.',
    };
  }

  if (
    ownership.renewalPolicy === 'time_limited_commission' &&
    ownership.commissionExpiresAt &&
    new Date(ownership.commissionExpiresAt).getTime() < new Date(asOfIso).getTime()
  ) {
    return {
      rule: null,
      ratePct: 0,
      baseType: 'net_revenue',
      partnerId: null,
      reason: 'Đã hết thời hạn hưởng hoa hồng gia hạn theo hợp đồng.',
    };
  }

  const rule = resolveCommissionRule(db, serviceType, asOfIso);
  const baseRate =
    ownership.renewalPolicy === 'contract_specific_commission' && ownership.contractCommissionRatePct !== undefined
      ? ownership.contractCommissionRatePct
      : rule?.renewalRate ?? 0;

  if (ownership.renewalPolicy === 'current_account_manager') {
    const pid = ownership.renewalPartnerId || ownership.currentAccountManagerId || null;
    return {
      rule,
      ratePct: pid ? baseRate : 0,
      baseType: rule?.baseType || 'net_revenue',
      partnerId: pid,
      reason: 'Hưởng hoa hồng theo Current Account Manager của hợp đồng.',
    };
  }

  if (ownership.renewalPolicy === 'shared_commission' && ownership.sharedSplitPct) {
    const origId = ownership.originalReferralPartnerId || ownership.originalSalesPartnerId || null;
    const curId = ownership.currentAccountManagerId || ownership.renewalPartnerId || null;
    const origRate = Math.round(((baseRate * ownership.sharedSplitPct.original) / 100) * 100) / 100;
    const curRate = Math.round(((baseRate * ownership.sharedSplitPct.current) / 100) * 100) / 100;
    return {
      rule,
      ratePct: origId ? origRate : 0,
      baseType: rule?.baseType || 'net_revenue',
      partnerId: origId,
      splitSecondary: curId && curId !== origId ? { partnerId: curId, ratePct: curRate } : undefined,
      reason: `Chia sẻ hoa hồng gia hạn (${ownership.sharedSplitPct.original}% / ${ownership.sharedSplitPct.current}%).`,
    };
  }

  // Default: original_partner
  const origPartnerId = ownership.originalReferralPartnerId || ownership.originalSalesPartnerId || null;
  return {
    rule,
    ratePct: origPartnerId ? baseRate : 0,
    baseType: rule?.baseType || 'net_revenue',
    partnerId: origPartnerId,
    reason: 'Hưởng hoa hồng theo đối tác bán gốc của hợp đồng (Original Partner).',
  };
}

/**
 * Synchronizes both legacy db.partners and V1.1 db.v11.partnerProfiles balances atomically
 * and records an immutable ledger entry (idempotency-protected).
 */
export function recordCommissionAndLedgerEvent(
  db: NexoDatabase,
  params: {
    partnerId: string;
    orderId: string;
    orderCode: string;
    subscriptionId?: string;
    commissionType: Commission['commissionType'];
    serviceType: string;
    netRevenueExclTax: number;
    directCost: number;
    adBudgetExcluded?: number;
    overrideRatePct?: number;
    sourceEventId: string;
    idempotencyKey: string;
    actor: string;
  }
): { added: boolean; commission?: Commission; ledgerEntry?: PartnerLedgerEntry } {
  const now = new Date().toISOString();
  if (db.v11.partnerLedger.some((e) => e.idempotencyKey === params.idempotencyKey)) {
    return { added: false };
  }

  const partnerLegacy = db.partners.find(
    (p) => p.id === params.partnerId || p.referralCode === params.partnerId
  );
  const partnerProfile = db.v11.partnerProfiles.find(
    (p) =>
      p.id === params.partnerId ||
      p.linkedPartnerId === params.partnerId ||
      (partnerLegacy && (p.linkedPartnerId === partnerLegacy.id || p.referralCode === partnerLegacy.referralCode))
  );

  const canonicalProfileId = partnerProfile?.id || partnerLegacy?.id || params.partnerId;
  const displayName = partnerProfile?.displayName || partnerLegacy?.name || params.partnerId;
  const rule = resolveCommissionRule(db, params.serviceType, now);

  let amount = 0;
  let ratePct = 0;
  let calcBase = Math.max(0, params.netRevenueExclTax - (params.adBudgetExcluded || 0));

  if (params.overrideRatePct !== undefined) {
    ratePct = Math.max(0, params.overrideRatePct);
    amount = Math.round((calcBase * ratePct) / 100);
  } else if (rule) {
    const res = calculateCommissionByRule({
      netRevenueExclTax: params.netRevenueExclTax,
      directCost: params.directCost,
      adBudgetExcluded: params.adBudgetExcluded,
      isRenewal: params.commissionType === 'recurring',
      rule,
    });
    if (!res.eligible) {
      return { added: false };
    }
    amount = res.commissionAmount;
    ratePct = params.commissionType === 'recurring' ? rule.renewalRate : rule.newRate;
    calcBase = res.baseAmount;
  } else {
    return { added: false };
  }

  if (amount <= 0) return { added: false };

  const comId = genId('COM');
  const commission: Commission = {
    id: comId,
    code: `COM-${3001 + db.commissions.length}`,
    partnerId: partnerLegacy?.id || canonicalProfileId,
    partnerName: displayName,
    orderId: params.orderId,
    orderCode: params.orderCode,
    orderAmount: calcBase,
    rate: ratePct,
    commissionAmount: amount,
    commissionType: params.commissionType,
    commissionStatus: 'Pending',
    ruleKey: params.idempotencyKey,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    isDemo: true,
  };

  db.commissions = [commission, ...db.commissions];

  if (partnerLegacy) {
    partnerLegacy.totalReferrals += 1;
    partnerLegacy.pendingBalance += amount;
  }
  if (partnerProfile) {
    partnerProfile.pendingBalance += amount;
  }

  const entry: PartnerLedgerEntry = {
    id: genId('LED'),
    transactionCode: `TX-${commission.code}`,
    partnerId: canonicalProfileId,
    sourceType: 'commission',
    sourceId: params.sourceEventId,
    orderId: params.orderId,
    commissionId: comId,
    entryType: 'commission_pending',
    amount,
    currency: 'VND',
    reference: `Hoa hồng ${params.commissionType} đơn ${params.orderCode} (${ratePct}% · ${rule?.code || 'CONTRACT'})`,
    idempotencyKey: params.idempotencyKey,
    createdAt: now,
    createdBy: params.actor,
  };

  const appended = appendLedgerEntryImmutable(db.v11.partnerLedger, entry);
  db.v11.partnerLedger = appended.entries;

  return { added: true, commission, ledgerEntry: entry };
}

/**
 * Approves a pending commission and updates BOTH legacy partner & V1.1 profile + Ledger atomically.
 */
export function approveCommissionUnified(
  db: NexoDatabase,
  commissionId: string,
  nextStatus: 'Approved' | 'Available' | 'Paid',
  actor: string
): boolean {
  const c = db.commissions.find((x) => x.id === commissionId);
  if (!c) return false;
  const prev = c.commissionStatus;
  if (prev === nextStatus) return false;

  const p = db.partners.find((pt) => pt.id === c.partnerId);
  const pp = db.v11.partnerProfiles.find(
    (x) => x.id === c.partnerId || x.linkedPartnerId === c.partnerId || (p && x.referralCode === p.referralCode)
  );
  const canonicalProfileId = pp?.id || p?.id || c.partnerId;
  const now = new Date().toISOString();

  if (prev === 'Pending' && (nextStatus === 'Approved' || nextStatus === 'Available')) {
    if (p) {
      p.pendingBalance = Math.max(0, p.pendingBalance - c.commissionAmount);
      p.availableBalance += c.commissionAmount;
    }
    if (pp) {
      pp.pendingBalance = Math.max(0, pp.pendingBalance - c.commissionAmount);
      pp.availableBalance += c.commissionAmount;
    }
    db.v11.partnerLedger = appendLedgerEntryImmutable(db.v11.partnerLedger, {
      id: genId('LED'),
      transactionCode: `TX-APR-${c.code}`,
      partnerId: canonicalProfileId,
      sourceType: 'commission',
      sourceId: c.id,
      orderId: c.orderId,
      commissionId: c.id,
      entryType: 'commission_approved',
      amount: c.commissionAmount,
      currency: 'VND',
      reference: `Duyệt hoa hồng ${c.code} sang số dư khả dụng`,
      idempotencyKey: `COM_APPROVED:${c.id}`,
      createdAt: now,
      createdBy: actor,
    }).entries;
  } else if (nextStatus === 'Paid' && prev !== 'Paid') {
    if (p) {
      if (prev === 'Pending') p.pendingBalance = Math.max(0, p.pendingBalance - c.commissionAmount);
      else p.availableBalance = Math.max(0, p.availableBalance - c.commissionAmount);
      p.paidBalance += c.commissionAmount;
    }
    if (pp) {
      if (prev === 'Pending') pp.pendingBalance = Math.max(0, pp.pendingBalance - c.commissionAmount);
      else pp.availableBalance = Math.max(0, pp.availableBalance - c.commissionAmount);
      pp.paidBalance += c.commissionAmount;
    }
    db.v11.partnerLedger = appendLedgerEntryImmutable(db.v11.partnerLedger, {
      id: genId('LED'),
      transactionCode: `TX-PAID-${c.code}`,
      partnerId: canonicalProfileId,
      sourceType: 'commission',
      sourceId: c.id,
      orderId: c.orderId,
      commissionId: c.id,
      entryType: 'payout_paid',
      amount: -c.commissionAmount,
      currency: 'VND',
      reference: `Chi trả hoa hồng ${c.code}`,
      idempotencyKey: `COM_PAID:${c.id}`,
      createdAt: now,
      createdBy: actor,
    }).entries;
  }

  c.commissionStatus = nextStatus;
  c.updatedAt = now;
  return true;
}

/**
 * Applies a partial or full refund to all commissions associated with an Order and appends immutable reversal ledger entries.
 */
export function applyRefundToOrderCommissions(
  db: NexoDatabase,
  order: Order,
  refundAmount: number,
  reason: string,
  actor: string
): { reversedTotal: number; entriesAdded: number } {
  const orderBase = Math.max(1, order.pricing.subtotalFirstPayment + order.pricing.setupFeesTotal - order.pricing.discountAmount);
  const clampedRefund = Math.min(Math.max(0, Math.round(refundAmount)), orderBase);
  if (clampedRefund <= 0) return { reversedTotal: 0, entriesAdded: 0 };

  const now = new Date().toISOString();
  let reversedTotal = 0;
  let entriesAdded = 0;

  const related = db.commissions.filter((c) => c.orderId === order.id && c.commissionStatus !== 'Reversed');
  for (const c of related) {
    const revAmt = calculatePartialRefundReversal(orderBase, clampedRefund, c.commissionAmount);
    if (revAmt <= 0) continue;

    const p = db.partners.find((pt) => pt.id === c.partnerId);
    const pp = db.v11.partnerProfiles.find(
      (x) => x.id === c.partnerId || x.linkedPartnerId === c.partnerId || (p && x.referralCode === p.referralCode)
    );
    const canonicalProfileId = pp?.id || p?.id || c.partnerId;
    const prevStatus = (c.commissionStatus === 'Pending' || c.commissionStatus === 'Approved' || c.commissionStatus === 'Available' || c.commissionStatus === 'Paid')
      ? c.commissionStatus
      : 'Pending';

    if (p) {
      const r = reverseCommissionBalance(
        {
          pendingBalance: p.pendingBalance,
          availableBalance: p.availableBalance,
          reservedBalance: p.reservedBalance || 0,
          paidBalance: p.paidBalance,
          reversedBalance: p.reversedBalance || 0,
          adjustmentBalance: 0,
        },
        revAmt,
        prevStatus
      );
      p.pendingBalance = r.next.pendingBalance;
      p.availableBalance = r.next.availableBalance;
      p.reservedBalance = r.next.reservedBalance;
      p.paidBalance = r.next.paidBalance;
      p.reversedBalance = r.next.reversedBalance;
    }

    if (pp) {
      const r = reverseCommissionBalance(pp, revAmt, prevStatus);
      Object.assign(pp, r.next);
    }

    const key = `REFUND_REV:${order.id}:${c.id}:${clampedRefund}`;
    const res = appendLedgerEntryImmutable(db.v11.partnerLedger, {
      id: genId('LED'),
      transactionCode: `TX-RFD-${c.code}`,
      partnerId: canonicalProfileId,
      sourceType: 'refund',
      sourceId: order.id,
      orderId: order.id,
      commissionId: c.id,
      entryType: prevStatus === 'Paid' ? 'clawback' : 'commission_reversed',
      amount: -revAmt,
      currency: 'VND',
      reference: `Điều chỉnh hoa hồng do hoàn tiền ${clampedRefund.toLocaleString('vi-VN')} ₫ (${reason})`,
      idempotencyKey: key,
      createdAt: now,
      createdBy: actor,
    });
    db.v11.partnerLedger = res.entries;
    if (res.added) entriesAdded += 1;

    if (clampedRefund >= orderBase) {
      c.commissionStatus = 'Reversed';
    } else {
      c.commissionAmount = Math.max(0, c.commissionAmount - revAmt);
    }
    c.updatedAt = now;
    reversedTotal += revAmt;
  }

  return { reversedTotal, entriesAdded };
}
