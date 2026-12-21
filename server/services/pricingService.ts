import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { AppError } from '../lib/errors.js';

export interface ServerCatalogProduct {
  id: string;
  code: string;
  name: string;
  status: string; // 'active' | 'published' | 'draft' | 'archived'
  requiresQuote?: boolean;
  priceApproved?: boolean;
  unitPrice: number; // integer VND
  setupFee: number; // integer VND
  taxRate: number; // 0..20
  currency: 'VND';
  billingCycleMultipliers?: Partial<Record<'one_time' | 'monthly' | 'quarterly' | 'annually' | 'project', number>>;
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
}): ServerPricingSummary {
  const { items, productsById, coupon, taxEnabled = true, expectedTotalFirstPayment } = params;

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
    if (!isPublished || product.priceApproved === false) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Sản phẩm "${product.name}" chưa được phê duyệt giá bán chính thức.`
      );
    }

    if (product.requiresQuote) {
      throw new AppError(
        409,
        'PRICE_NOT_APPROVED',
        `Sản phẩm "${product.name}" yêu cầu báo giá riêng, không thể đặt mua trực tiếp.`
      );
    }

    const qty = Math.max(1, Math.min(1000, Math.floor(reqItem.quantity)));
    const cycle = reqItem.billingCycle || 'monthly';
    const cycleMult =
      product.billingCycleMultipliers && typeof product.billingCycleMultipliers[cycle] === 'number'
        ? product.billingCycleMultipliers[cycle]!
        : 1;

    const unitPrice = Math.max(0, Math.round(product.unitPrice * cycleMult));
    const setupFee = Math.max(0, Math.round(product.setupFee || 0));

    if (unitPrice <= 0 && setupFee <= 0) {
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
      if (!addon || addon.status === 'inactive') {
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
      priceApproved: raw.priceApproved !== false,
      unitPrice: Number(raw.unitPrice ?? raw.basePrice ?? 0),
      setupFee: Number(raw.setupFee ?? 0),
      taxRate: Number(raw.taxRate ?? DEFAULT_TAX_RATE),
      currency: 'VND',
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
  });
}
