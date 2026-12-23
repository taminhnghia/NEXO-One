import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { AppError } from '../lib/errors.js';
import {
  createImmutablePricingSnapshot,
  resolveWinningPriceRule,
  type ImmutablePricingSnapshot,
  type PriceListRuleCandidate,
  type PricingResolutionParams,
} from './pricingV2.js';
export {
  computeGrossMarginSnapshot,
  createImmutablePricingSnapshot,
  resolveWinningPriceRule,
  type DirectCostBreakdown,
  type GrossMarginSnapshot,
  type ImmutablePricingSnapshot,
  type PriceListRuleCandidate,
  type PriceListTier,
  type PricingResolutionParams,
} from './pricingV2.js';

export type SupportedBillingCycle = 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';

export interface ServerCatalogProduct {
  id: string;
  code: string;
  name: string;
  status: string; // 'active' | 'published' | 'draft' | 'archived'
  requiresQuote?: boolean;
  priceApproved?: boolean;
  priceRuleId?: string | null;
  priceRuleVersion?: number | string | null;
  priceRules?: PriceListRuleCandidate[];
  effectiveFrom?: string;
  expiresAt?: string;
  unitPrice: number; // integer VND
  renewalPrice?: number; // integer VND
  setupFee: number; // integer VND
  taxRate: number; // 0..20
  currency: string;
  billingCycleMultipliers?: Partial<Record<SupportedBillingCycle, number>>;
  addons?: Array<{ id: string; name: string; price: number; status?: string }>;
}

export interface ServerCouponRecord {
  code: string;
  active: boolean;
  discountType: 'percent' | 'fixed';
  value: number;
  maxDiscount?: number;
  minOrderAmount?: number;
  expiresAt?: string;
}

export interface PricingRequestItem {
  productId: string;
  planId?: string;
  variantId?: string;
  billingCycle?: 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';
  quantity: number;
  addonIds?: string[];
  configuration?: Record<string, string>;
}

export interface PricedOrderLine {
  productId: string;
  productCode: string;
  productName: string;
  planId: string | null;
  billingCycle: 'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project';
  quantity: number;
  unitPrice: number;
  setupFee: number;
  addonTotal: number;
  selectedAddons: Array<{ id: string; name: string; price: number }>;
  lineSubtotal: number;
  taxRate: number;
  configuration: Record<string, string>;
  pricingSnapshot?: ImmutablePricingSnapshot;
}

export interface ServerPricingSummary {
  items: PricedOrderLine[];
  subtotalFirstPayment: number;
  setupFeesTotal: number;
  discountAmount: number;
  couponCode: string | null;
  taxRate: number;
  taxAmount: number;
  totalFirstPayment: number;
  currency: 'VND';
  priceSource: 'firestore_approved_catalog';
}

const DEFAULT_TAX_RATE = 8;

/**
 * Pure server pricing calculation using official catalog records.
 * Throws AppError if any product is missing, unpublished, requires quote, or has unapproved pricing.
 */
export function computePricingFromCatalogRecords(params: {
  items: PricingRequestItem[];
  productsById: Map<string, ServerCatalogProduct>;
  coupon?: ServerCouponRecord | null;
  taxEnabled?: boolean;
  expectedTotalFirstPayment?: number;
  actorContext?: Pick<
    PricingResolutionParams,
    'isAuthenticated' | 'customerId' | 'organizationId' | 'segment' | 'activeAuthorizedPartner' | 'contractIds' | 'publicDisplayOnly'
  >;
  nowMs?: number;
}): ServerPricingSummary {
  const { items, productsById, coupon, taxEnabled = true, expectedTotalFirstPayment, actorContext } = params;

  if (!items.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Đơn hàng phải có ít nhất 1 sản phẩm.');
  }

  let subtotalFirstPayment = 0;
  let setupFeesTotal = 0;
  let highestTaxRate = DEFAULT_TAX_RATE;
  const pricedLines: PricedOrderLine[] = [];

  for (const reqItem of items) {
    const product = productsById.get(reqItem.productId);
    if (!product) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Sản phẩm "${reqItem.productId}" chưa có trong danh mục giá chính thức trên server.`
      );
    }

    const isPublished = product.status === 'active' || product.status === 'published';
    if (!isPublished || product.priceApproved !== true) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Sản phẩm "${product.name}" chưa được phê duyệt giá bán chính thức (priceApproved phải là true).`
      );
    }

    const nowMs = params.nowMs ?? Date.now();
    if (product.effectiveFrom) {
      const fromMs = Date.parse(product.effectiveFrom);
      if (!Number.isFinite(fromMs) || fromMs > nowMs) {
        throw new AppError(
          409,
          'PRICE_NOT_APPROVED',
          `Bảng giá của "${product.name}" chưa đến ngày hiệu lực hoặc ngày không hợp lệ.`
        );
      }
    }
    if (product.expiresAt) {
      const expMs = Date.parse(product.expiresAt);
      if (!Number.isFinite(expMs) || expMs < nowMs) {
        throw new AppError(
          409,
          'PRICE_NOT_APPROVED',
          `Bảng giá của "${product.name}" đã hết hiệu lực hoặc ngày không hợp lệ. Vui lòng yêu cầu báo giá mới.`
        );
      }
    }

    if (product.currency !== 'VND') {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Loại tiền tệ "${product.currency}" của "${product.name}" chưa được hỗ trợ quy đổi tự động.`
      );
    }

    if (product.requiresQuote) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Sản phẩm "${product.name}" yêu cầu báo giá riêng, không thể đặt mua trực tiếp.`
      );
    }

    if (!Number.isInteger(reqItem.quantity) || reqItem.quantity < 1 || reqItem.quantity > 1000) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Số lượng sản phẩm "${product.name}" phải là số nguyên từ 1 đến 1000.`
      );
    }
    const qty = reqItem.quantity;
    const cycle: SupportedBillingCycle = reqItem.billingCycle || 'monthly';
    const configuredMult = product.billingCycleMultipliers?.[cycle];
    let cycleMult: number;
    if (typeof configuredMult === 'number' && Number.isFinite(configuredMult) && configuredMult > 0) {
      cycleMult = configuredMult;
    } else if (product.billingCycleMultipliers && Object.keys(product.billingCycleMultipliers).length > 0) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Chu kỳ thanh toán "${cycle}" không được hỗ trợ cho sản phẩm "${product.name}".`
      );
    } else if (cycle === 'one_time' || cycle === 'project' || cycle === 'monthly') {
      cycleMult = 1;
    } else {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Chưa cấu hình hệ số giá chính thức cho chu kỳ "${cycle}" của "${product.name}".`
      );
    }

    // Canonical approved price rule resolution (V3.9.2 §03)
    let baseUnitPrice = product.unitPrice;
    let baseSetupFee = Number.isFinite(product.setupFee) ? product.setupFee : 0;
    let winningRuleId: string | null = product.priceRuleId ?? null;
    let winningRuleVersion: number | string | null = product.priceRuleVersion ?? null;
    let winningTier: PriceListRuleCandidate['tier'] | null = null;
    let ruleMatchesBillingCycle = false;

    if (Array.isArray(product.priceRules) && product.priceRules.length > 0) {
      const winner = resolveWinningPriceRule(product.priceRules, {
        nowMs,
        currency: product.currency,
        productId: product.id,
        planId: reqItem.planId,
        variantId: reqItem.variantId,
        billingCycle: cycle,
        requirePlanLevelMatch: Boolean(reqItem.planId),
        isAuthenticated: actorContext?.isAuthenticated,
        customerId: actorContext?.customerId,
        organizationId: actorContext?.organizationId,
        segment: actorContext?.segment,
        activeAuthorizedPartner: actorContext?.activeAuthorizedPartner,
        contractIds: actorContext?.contractIds,
        publicDisplayOnly: actorContext?.publicDisplayOnly,
      });
      if (!winner.rule) {
        throw new AppError(
          409,
          'PRICE_NOT_APPROVED',
          winner.conflictDetected
            ? `Xung đột bảng giá cho "${product.name}". Vui lòng liên hệ báo giá.`
            : `Không có pricing rule hợp lệ đã phê duyệt cho "${product.name}".`
        );
      }
      baseUnitPrice = winner.rule.unitPrice;
      baseSetupFee = winner.rule.setupFee ?? baseSetupFee;
      winningRuleId = winner.rule.id;
      winningRuleVersion = winner.rule.ruleVersion ?? null;
      winningTier = winner.rule.tier;
      ruleMatchesBillingCycle = Boolean(
        winner.rule.billingCycle && winner.rule.billingCycle.trim().toLowerCase() === cycle
      );
    } else if (!Number.isFinite(baseUnitPrice) || baseUnitPrice <= 0) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Giá bán của "${product.name}" chưa hợp lệ hoặc chưa được phê duyệt. Vui lòng gửi yêu cầu báo giá.`
      );
    }

    // Never multiply billing cycle twice if the winning rule is already scoped to this billingCycle
    const effectiveMult = ruleMatchesBillingCycle ? 1 : cycleMult;
    const unitPrice = Math.max(0, Math.round(baseUnitPrice * effectiveMult));
    const setupFee = Math.max(0, Math.round(baseSetupFee));

    if (!Number.isFinite(unitPrice) || (unitPrice <= 0 && setupFee <= 0)) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Giá bán của "${product.name}" chưa hợp lệ. Vui lòng gửi yêu cầu báo giá.`
      );
    }

    const availableAddons = new Map((product.addons || []).map((a) => [a.id, a]));
    const selectedAddons: Array<{ id: string; name: string; price: number }> = [];
    let addonTotal = 0;

    for (const addonId of reqItem.addonIds || []) {
      const addon = availableAddons.get(addonId);
      if (!addon || addon.status === 'inactive' || !Number.isFinite(addon.price) || addon.price < 0) {
        throw new AppError(
          409,
          'PRICE_NOT_APPROVED',
          `Tiện ích mở rộng "${addonId}" của "${product.name}" không hợp lệ hoặc chưa mở bán.`
        );
      }
      const price = Math.max(0, Math.round(addon.price));
      selectedAddons.push({ id: addon.id, name: addon.name, price });
      addonTotal += price;
    }

    const lineSubtotal = (unitPrice + addonTotal) * qty;
    const lineSetup = setupFee * qty;
    const lineTaxRate = typeof product.taxRate === 'number' ? Math.max(0, Math.min(20, product.taxRate)) : DEFAULT_TAX_RATE;
    highestTaxRate = lineTaxRate;

    subtotalFirstPayment += lineSubtotal;
    setupFeesTotal += lineSetup;

    const pricingSnapshot = createImmutablePricingSnapshot({
      ruleId: winningRuleId,
      ruleVersion: winningRuleVersion,
      tier: winningTier,
      productId: product.id,
      planId: reqItem.planId || null,
      variantId: reqItem.variantId || null,
      unitPrice,
      setupFee,
      currency: product.currency,
      billingCycle: cycle,
      quantity: qty,
      taxRate: lineTaxRate,
      lineSubtotal,
      resolvedAtMs: nowMs,
    });

    pricedLines.push({
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      planId: reqItem.planId || null,
      billingCycle: cycle,
      quantity: qty,
      unitPrice,
      setupFee,
      addonTotal,
      selectedAddons,
      lineSubtotal,
      taxRate: lineTaxRate,
      configuration: reqItem.configuration || {},
      pricingSnapshot,
    });
  }

  let discountAmount = 0;
  let appliedCouponCode: string | null = null;
  const grossBeforeDiscount = subtotalFirstPayment + setupFeesTotal;

  if (coupon && coupon.active) {
    const expired = coupon.expiresAt ? Date.parse(coupon.expiresAt) < Date.now() : false;
    const meetsMin = !coupon.minOrderAmount || grossBeforeDiscount >= coupon.minOrderAmount;
    if (!expired && meetsMin) {
      if (coupon.discountType === 'percent') {
        const pct = Math.max(0, Math.min(100, coupon.value));
        discountAmount = Math.round((grossBeforeDiscount * pct) / 100);
        if (typeof coupon.maxDiscount === 'number' && coupon.maxDiscount > 0) {
          discountAmount = Math.min(discountAmount, Math.round(coupon.maxDiscount));
        }
      } else {
        discountAmount = Math.min(grossBeforeDiscount, Math.max(0, Math.round(coupon.value)));
      }
      appliedCouponCode = coupon.code.toUpperCase();
    }
  }

  const taxableBase = Math.max(0, grossBeforeDiscount - discountAmount);
  const safeTaxRate = taxEnabled ? highestTaxRate : 0;
  const taxAmount = Math.round((taxableBase * safeTaxRate) / 100);
  const totalFirstPayment = taxableBase + taxAmount;

  if (
    typeof expectedTotalFirstPayment === 'number' &&
    Math.round(expectedTotalFirstPayment) !== totalFirstPayment
  ) {
    throw new AppError(
      409,
      'PRICE_CHANGED',
      'Bảng giá dịch vụ đã thay đổi trên hệ thống. Vui lòng kiểm tra lại tổng tiền mới nhất trước khi xác nhận.',
      {
        expectedTotalFirstPayment: Math.round(expectedTotalFirstPayment),
        serverTotalFirstPayment: totalFirstPayment,
      }
    );
  }

  return {
    items: pricedLines,
    subtotalFirstPayment,
    setupFeesTotal,
    discountAmount,
    couponCode: appliedCouponCode,
    taxRate: safeTaxRate,
    taxAmount,
    totalFirstPayment,
    currency: 'VND',
    priceSource: 'firestore_approved_catalog',
  };
}

/**
 * Loads official products and optional coupon from Firestore (inside a transaction) and calculates server-authoritative totals.
 */
export async function calculateAuthoritativeOrderPricing(
  db: Firestore,
  tx: Transaction,
  params: {
    items: PricingRequestItem[];
    couponCode?: string;
    expectedTotalFirstPayment?: number;
    actorContext?: Pick<
      PricingResolutionParams,
      'isAuthenticated' | 'customerId' | 'organizationId' | 'segment' | 'activeAuthorizedPartner' | 'contractIds' | 'publicDisplayOnly'
    >;
  }
): Promise<ServerPricingSummary> {
  const uniqueIds = Array.from(new Set(params.items.map((i) => i.productId)));
  const productsById = new Map<string, ServerCatalogProduct>();

  for (const productId of uniqueIds) {
    const prodRef = db.collection('products').doc(productId);
    const prodSnap = await tx.get(prodRef);
    if (!prodSnap.exists) continue;
    const raw = prodSnap.data() || {};
    productsById.set(productId, {
      id: prodSnap.id,
      code: typeof raw.code === 'string' ? raw.code : prodSnap.id,
      name: typeof raw.name === 'string' ? raw.name : prodSnap.id,
      status: typeof raw.status === 'string' ? raw.status : 'draft',
      requiresQuote: Boolean(raw.requiresQuote),
      priceApproved: raw.priceApproved === true,
      priceRuleId: typeof raw.priceRuleId === 'string' ? raw.priceRuleId : null,
      priceRuleVersion:
        typeof raw.priceRuleVersion === 'number' || typeof raw.priceRuleVersion === 'string'
          ? raw.priceRuleVersion
          : null,
      priceRules: Array.isArray(raw.priceRules) ? (raw.priceRules as PriceListRuleCandidate[]) : undefined,
      effectiveFrom: typeof raw.effectiveFrom === 'string' ? raw.effectiveFrom : undefined,
      expiresAt: typeof raw.expiresAt === 'string' ? raw.expiresAt : undefined,
      // V3.9.1 A01: NEVER fall back to unapproved legacy raw.basePrice
      unitPrice: typeof raw.unitPrice === 'number' && Number.isFinite(raw.unitPrice) ? raw.unitPrice : 0,
      renewalPrice: typeof raw.renewalPrice === 'number' ? raw.renewalPrice : undefined,
      setupFee: Number(raw.setupFee ?? 0),
      taxRate: Number(raw.taxRate ?? DEFAULT_TAX_RATE),
      currency: typeof raw.currency === 'string' ? raw.currency.trim().toUpperCase() : '',
      billingCycleMultipliers: raw.billingCycleMultipliers as ServerCatalogProduct['billingCycleMultipliers'],
      addons: Array.isArray(raw.addons) ? (raw.addons as ServerCatalogProduct['addons']) : [],
    });
  }

  let coupon: ServerCouponRecord | null = null;
  if (params.couponCode && params.couponCode.trim()) {
    const normalized = params.couponCode.trim().toUpperCase();
    const couponSnap = await tx.get(db.collection('coupons').doc(normalized));
    if (couponSnap.exists) {
      const c = couponSnap.data() || {};
      coupon = {
        code: normalized,
        active: Boolean(c.active),
        discountType: c.discountType === 'fixed' ? 'fixed' : 'percent',
        value: Number(c.value ?? 0),
        maxDiscount: typeof c.maxDiscount === 'number' ? c.maxDiscount : undefined,
        minOrderAmount: typeof c.minOrderAmount === 'number' ? c.minOrderAmount : undefined,
        expiresAt: typeof c.expiresAt === 'string' ? c.expiresAt : undefined,
      };
    }
  }

  return computePricingFromCatalogRecords({
    items: params.items,
    productsById,
    coupon,
    taxEnabled: true,
    expectedTotalFirstPayment: params.expectedTotalFirstPayment,
    actorContext: params.actorContext,
  });
}
