/**
 * NEXO ONE V2.0 Unified Client Pricing & TCO Engine
 * Used consistently by Solution Builder V2, AI Sales Consultant V2, and Quote previews.
 *
 * Key guarantees:
 * - Zero hardcoded promotional discounts (15% / 5% removed).
 * - Setup fees and one-time project prices are counted EXACTLY ONCE in Year 1.
 * - First-term discounts are NEVER silently carried over into renewal years (Year 2 & Year 3).
 * - Rejects mixing multiple currencies without an approved exchange rate.
 */

export type TcoBillingCycle = 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';

export interface TcoLineInput {
  id: string;
  name: string;
  currency?: string;
  isOneTime: boolean; // PROJECT / DIGITAL_DOWNLOAD / one_time
  setupFee: number;
  baseMonthlyOrUnitPrice: number; // for recurring: monthly price; for one-time: one-time price
  renewalMonthlyOrAnnualPrice?: number; // explicit renewal price (if recurring)
  renewalBillingCycle?: 'monthly' | 'quarterly' | 'annually';
  addonTotalPerCycle?: number;
  implementationFee?: number;
  maintenanceMonthly?: number;
  firstYearDiscountAmount?: number; // ONLY from approved Pricing Engine rule, default 0
  taxRatePct?: number; // e.g. 8 or 10
  priceApproved?: boolean;
}

export interface TcoYearBreakdown {
  year: 1 | 2 | 3;
  setupAndOneTime: number;
  implementation: number;
  recurringAndMaintenance: number;
  addons: number;
  discountApplied: number;
  subtotalExclTax: number;
  taxAmount: number;
  totalInclTax: number;
}

export interface SolutionTcoResult {
  valid: boolean;
  currency: 'VND';
  errorReason: string | null;
  hasUnapprovedItems: boolean;
  firstPaymentExclTax: number;
  firstPaymentTax: number;
  firstPaymentTotal: number;
  renewalYearlyExclTax: number;
  tco12MonthsExclTax: number;
  tco12MonthsInclTax: number;
  tco36MonthsExclTax: number;
  tco36MonthsInclTax: number;
  yearlyBreakdown: [TcoYearBreakdown, TcoYearBreakdown, TcoYearBreakdown];
}

function normalizeAnnualRenewal(item: TcoLineInput): number {
  if (item.isOneTime) return 0;
  const addonMonthly = item.addonTotalPerCycle || 0;
  const maintMonthly = item.maintenanceMonthly || 0;
  if (typeof item.renewalMonthlyOrAnnualPrice === 'number' && item.renewalMonthlyOrAnnualPrice > 0) {
    if (item.renewalBillingCycle === 'annually') {
      return Math.round(item.renewalMonthlyOrAnnualPrice + (addonMonthly + maintMonthly) * 12);
    }
    if (item.renewalBillingCycle === 'quarterly') {
      return Math.round(item.renewalMonthlyOrAnnualPrice * 4 + (addonMonthly + maintMonthly) * 12);
    }
    return Math.round((item.renewalMonthlyOrAnnualPrice + addonMonthly + maintMonthly) * 12);
  }
  return Math.round((item.baseMonthlyOrUnitPrice + addonMonthly + maintMonthly) * 12);
}

export function calculateSolutionTco(
  items: TcoLineInput[],
  options: { billingCycle?: 'monthly' | 'quarterly' | 'annually'; defaultTaxRatePct?: number } = {}
): SolutionTcoResult {
  const defaultTax = typeof options.defaultTaxRatePct === 'number' ? Math.max(0, Math.min(20, options.defaultTaxRatePct)) : 8;
  const cycle = options.billingCycle || 'annually';

  // Currency consistency guard: never sum mixed currencies without approved FX table
  const currencies = Array.from(new Set(items.map((i) => (i.currency || 'VND').toUpperCase())));
  if (currencies.length > 1 || (currencies.length === 1 && currencies[0] !== 'VND')) {
    const emptyYear = (year: 1 | 2 | 3): TcoYearBreakdown => ({
      year,
      setupAndOneTime: 0,
      implementation: 0,
      recurringAndMaintenance: 0,
      addons: 0,
      discountApplied: 0,
      subtotalExclTax: 0,
      taxAmount: 0,
      totalInclTax: 0,
    });
    return {
      valid: false,
      currency: 'VND',
      errorReason: `Không thể cộng trực tiếp nhiều loại tiền tệ (${currencies.join(', ')}) khi chưa cấu hình tỷ giá quy đổi được duyệt.`,
      hasUnapprovedItems: false,
      firstPaymentExclTax: 0,
      firstPaymentTax: 0,
      firstPaymentTotal: 0,
      renewalYearlyExclTax: 0,
      tco12MonthsExclTax: 0,
      tco12MonthsInclTax: 0,
      tco36MonthsExclTax: 0,
      tco36MonthsInclTax: 0,
      yearlyBreakdown: [emptyYear(1), emptyYear(2), emptyYear(3)],
    };
  }

  let y1Setup = 0;
  let y1Impl = 0;
  let y1Recurring = 0;
  let y1Addons = 0;
  let y1Discount = 0;
  let y1Tax = 0;

  let renewalAnnualRecurring = 0;
  let renewalAnnualAddons = 0;
  let renewalAnnualTax = 0;

  let firstPayRecurring = 0;
  let firstPayAddons = 0;
  let firstPayTax = 0;

  let hasUnapprovedItems = false;

  for (const item of items) {
    if (item.priceApproved === false) {
      hasUnapprovedItems = true;
    }
    const taxRate = typeof item.taxRatePct === 'number' ? Math.max(0, Math.min(20, item.taxRatePct)) : defaultTax;
    const setup = Math.max(0, Math.round(item.setupFee || 0));
    const impl = Math.max(0, Math.round(item.implementationFee || 0));
    const addon = Math.max(0, Math.round(item.addonTotalPerCycle || 0));
    const maint = Math.max(0, Math.round(item.maintenanceMonthly || 0));
    const discount = Math.max(0, Math.round(item.firstYearDiscountAmount || 0));

    if (item.isOneTime) {
      const oneTimeBase = Math.max(0, Math.round(item.baseMonthlyOrUnitPrice || 0));
      const itemY1Gross = oneTimeBase + setup + impl + addon;
      const effDiscount = Math.min(itemY1Gross, discount);
      const itemY1Net = itemY1Gross - effDiscount;
      const itemTax = Math.round((itemY1Net * taxRate) / 100);

      y1Setup += oneTimeBase + setup;
      y1Impl += impl;
      y1Addons += addon;
      y1Discount += effDiscount;
      y1Tax += itemTax;
      firstPayTax += itemTax;
      firstPayAddons += addon;
    } else {
      const monthlyBase = Math.max(0, Math.round(item.baseMonthlyOrUnitPrice || 0));
      const itemY1Rec = (monthlyBase + maint) * 12;
      const itemY1Addon = addon * 12;
      const itemY1Gross = setup + impl + itemY1Rec + itemY1Addon;
      const effDiscount = Math.min(itemY1Gross, discount);
      const itemY1Net = itemY1Gross - effDiscount;
      const itemY1Tax = Math.round((itemY1Net * taxRate) / 100);

      y1Setup += setup;
      y1Impl += impl;
      y1Recurring += itemY1Rec;
      y1Addons += itemY1Addon;
      y1Discount += effDiscount;
      y1Tax += itemY1Tax;

      // Renewal years (Year 2 & Year 3): NO setup fee, NO implementation, NO first-year discount
      const renewalAnnualBaseAndAddon = normalizeAnnualRenewal(item);
      const renewalAddonPart = addon * 12;
      const renewalBasePart = Math.max(0, renewalAnnualBaseAndAddon - renewalAddonPart);
      renewalAnnualRecurring += renewalBasePart;
      renewalAnnualAddons += renewalAddonPart;
      renewalAnnualTax += Math.round((renewalAnnualBaseAndAddon * taxRate) / 100);

      // First invoice period based on selected billing cycle (no hardcoded % discount)
      const periodMonths = cycle === 'annually' ? 12 : cycle === 'quarterly' ? 3 : 1;
      const periodRec = (monthlyBase + maint) * periodMonths;
      const periodAddon = addon * periodMonths;
      const periodNet = Math.max(0, setup + impl + periodRec + periodAddon - Math.min(periodRec + setup, discount));
      firstPayRecurring += periodRec;
      firstPayAddons += periodAddon;
      firstPayTax += Math.round((periodNet * taxRate) / 100);
    }
  }

  const y1Sub = Math.max(0, y1Setup + y1Impl + y1Recurring + y1Addons - y1Discount);
  const y1: TcoYearBreakdown = {
    year: 1,
    setupAndOneTime: y1Setup,
    implementation: y1Impl,
    recurringAndMaintenance: y1Recurring,
    addons: y1Addons,
    discountApplied: y1Discount,
    subtotalExclTax: y1Sub,
    taxAmount: y1Tax,
    totalInclTax: y1Sub + y1Tax,
  };

  const renewalSub = renewalAnnualRecurring + renewalAnnualAddons;
  const makeRenewalYear = (year: 2 | 3): TcoYearBreakdown => ({
    year,
    setupAndOneTime: 0,
    implementation: 0,
    recurringAndMaintenance: renewalAnnualRecurring,
    addons: renewalAnnualAddons,
    discountApplied: 0,
    subtotalExclTax: renewalSub,
    taxAmount: renewalAnnualTax,
    totalInclTax: renewalSub + renewalAnnualTax,
  });

  const y2 = makeRenewalYear(2);
  const y3 = makeRenewalYear(3);

  const firstPaymentExclTax = Math.max(0, y1Setup + y1Impl + firstPayRecurring + firstPayAddons - y1Discount);
  return {
    valid: true,
    currency: 'VND',
    errorReason: null,
    hasUnapprovedItems,
    firstPaymentExclTax,
    firstPaymentTax: firstPayTax,
    firstPaymentTotal: firstPaymentExclTax + firstPayTax,
    renewalYearlyExclTax: renewalSub,
    tco12MonthsExclTax: y1.subtotalExclTax,
    tco12MonthsInclTax: y1.totalInclTax,
    tco36MonthsExclTax: y1.subtotalExclTax + y2.subtotalExclTax + y3.subtotalExclTax,
    tco36MonthsInclTax: y1.totalInclTax + y2.totalInclTax + y3.totalInclTax,
    yearlyBreakdown: [y1, y2, y3],
  };
}
