import type {
  BillingCycle,
  CartItem,
  Coupon,
  CurrencyCode,
  CurrencyConfig,
  PriceSnapshot,
  Product,
  ServicePlan,
  TaxSettings,
} from '../types';
import { DEFAULT_CURRENCIES } from './format';

/**
 * All currency calculations use rounded integer VND amounts to avoid floating-point drift.
 */
export function calculateConfiguredUnitPrice(
  product: Product,
  plan: ServicePlan | undefined,
  config: Record<string, string | number | boolean>,
  cycle: BillingCycle
): { unitPrice: number; setupFee: number; recurringUnitPrice: number; renewalPrice: number } {
  const base = plan ? plan.salePrice : product.basePrice;
  const baseSetup = plan ? plan.setupFee : product.setupFee;
  const baseRenewal = plan ? plan.renewalPrice : product.renewalPrice;

  let attrDelta = 0;
  for (const attr of product.attributes) {
    const val = config[attr.key];
    if (attr.type === 'select' && attr.options) {
      const opt = attr.options.find((o) => o.value === String(val));
      if (opt) attrDelta += Math.round(opt.priceDelta);
    } else if (attr.type === 'number' && typeof attr.pricePerUnit === 'number') {
      const numVal = Number(val ?? attr.defaultValue);
      const baseNum = Number(attr.defaultValue);
      if (Number.isFinite(numVal) && numVal > baseNum) {
        attrDelta += Math.round((numVal - baseNum) * attr.pricePerUnit);
      }
    } else if (attr.type === 'boolean' && val === true && typeof attr.pricePerUnit === 'number') {
      attrDelta += Math.round(attr.pricePerUnit);
    }
  }

  const rawUnit = Math.max(0, Math.round(base + attrDelta));

  // Cycle multiplier & discount rules (applied to monthly/quarterly/annual plans)
  let unitPrice = rawUnit;
  let recurringUnitPrice = rawUnit;
  let renewalPrice = Math.max(0, Math.round(baseRenewal + attrDelta));

  if (product.serviceType !== 'PROJECT' && product.serviceType !== 'DIGITAL_DOWNLOAD' && product.serviceType !== 'CUSTOM_QUOTE') {
    const planCycle = plan?.billingCycle || (product.pricingModel === 'annually' ? 'annually' : 'monthly');
    if (planCycle === 'monthly') {
      if (cycle === 'quarterly') {
        unitPrice = Math.round(rawUnit * 3 * 0.95);
        recurringUnitPrice = unitPrice;
        renewalPrice = Math.round(renewalPrice * 3);
      } else if (cycle === 'annually') {
        unitPrice = Math.round(rawUnit * 12 * 0.85);
        recurringUnitPrice = unitPrice;
        renewalPrice = Math.round(renewalPrice * 12 * 0.9);
      }
    } else if (planCycle === 'annually' && cycle === 'monthly') {
      unitPrice = Math.round(rawUnit / 10);
      recurringUnitPrice = unitPrice;
    }
  }

  return {
    unitPrice,
    setupFee: Math.round(baseSetup),
    recurringUnitPrice: cycle === 'one_time' || cycle === 'project' ? 0 : recurringUnitPrice,
    renewalPrice,
  };
}

export function calculateCouponDiscount(
  subtotal: number,
  coupon: Coupon | null | undefined
): number {
  if (!coupon || coupon.status !== 'active') return 0;
  if (coupon.usedCount >= coupon.usageLimit) return 0;
  if (new Date(coupon.validUntil).getTime() < Date.now()) return 0;
  if (subtotal < coupon.minOrderValue) return 0;

  if (coupon.discountType === 'percent') {
    const raw = Math.round((subtotal * coupon.value) / 100);
    return coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
  }
  return Math.min(Math.round(coupon.value), subtotal);
}

export function calculateCartPricing(
  items: CartItem[],
  taxSettings: TaxSettings,
  coupon: Coupon | null,
  currency: CurrencyCode = 'VND',
  currencies: CurrencyConfig[] = DEFAULT_CURRENCIES
): PriceSnapshot {
  const billableItems = items.filter((i) => !i.requiresQuote);
  let subtotalFirstPayment = 0;
  let subtotalRecurring = 0;
  let setupFeesTotal = 0;
  let totalAnnualizedFirstYear = 0;
  let totalRenewalEstimate = 0;
  let adBudgetSeparated = 0;

  for (const item of billableItems) {
    const addonFirst = item.selectedAddons.reduce((s, a) => s + Math.round(a.price), 0);
    const lineUnit = Math.round(item.unitPrice) * item.quantity;
    const lineSetup = Math.round(item.setupFee) * item.quantity;
    const lineAddons = addonFirst * item.quantity;

    subtotalFirstPayment += lineUnit + lineAddons;
    setupFeesTotal += lineSetup;

    if (item.billingCycle === 'monthly') {
      subtotalRecurring += lineUnit;
      totalAnnualizedFirstYear += lineSetup + lineUnit * 12 + lineAddons;
      totalRenewalEstimate += Math.round(item.renewalPrice) * item.quantity * 12;
    } else if (item.billingCycle === 'quarterly') {
      subtotalRecurring += lineUnit;
      totalAnnualizedFirstYear += lineSetup + lineUnit * 4 + lineAddons;
      totalRenewalEstimate += Math.round(item.renewalPrice) * item.quantity * 4;
    } else if (item.billingCycle === 'annually') {
      subtotalRecurring += lineUnit;
      totalAnnualizedFirstYear += lineSetup + lineUnit + lineAddons;
      totalRenewalEstimate += Math.round(item.renewalPrice) * item.quantity;
    } else {
      totalAnnualizedFirstYear += lineSetup + lineUnit + lineAddons;
    }

    if (item.adBudgetSeparate && item.adBudgetSeparate > 0) {
      adBudgetSeparated += Math.round(item.adBudgetSeparate);
    }
  }

  const preDiscount = subtotalFirstPayment + setupFeesTotal;
  const discountAmount = calculateCouponDiscount(preDiscount, coupon);
  const taxableBase = Math.max(0, preDiscount - discountAmount);
  const taxRate = taxSettings.enabled ? taxSettings.defaultVatRate : 0;
  const taxAmount = Math.round((taxableBase * taxRate) / 100);
  const totalFirstPayment = taxableBase + taxAmount;

  const currCfg = currencies.find((c) => c.code === currency) || DEFAULT_CURRENCIES[0];

  return {
    subtotalFirstPayment,
    subtotalRecurring,
    setupFeesTotal,
    discountAmount,
    couponCode: coupon && discountAmount > 0 ? coupon.code : undefined,
    taxRate,
    taxAmount,
    totalFirstPayment,
    totalAnnualizedFirstYear: Math.max(0, totalAnnualizedFirstYear - discountAmount + taxAmount),
    totalRenewalEstimate,
    adBudgetSeparated,
    currency,
    exchangeRateUsed: currCfg.rateFromVnd,
  };
}

export function calculateProration(
  currentMonthlyPrice: number,
  newMonthlyPrice: number,
  daysRemaining: number,
  cycleDays = 30
): { credit: number; newCharge: number; netDue: number } {
  const ratio = Math.max(0, Math.min(1, daysRemaining / Math.max(1, cycleDays)));
  const credit = Math.round(currentMonthlyPrice * ratio);
  const newCharge = Math.round(newMonthlyPrice * ratio);
  return {
    credit,
    newCharge,
    netDue: newCharge - credit,
  };
}

export function calculateCommission(
  orderSubtotalExclTax: number,
  commissionRatePercent: number
): number {
  return Math.max(0, Math.round((orderSubtotalExclTax * commissionRatePercent) / 100));
}

export function calculateRefundAmount(
  paidTotal: number,
  refundPercent: number
): number {
  const pct = Math.max(0, Math.min(100, refundPercent));
  return Math.round((paidTotal * pct) / 100);
}
