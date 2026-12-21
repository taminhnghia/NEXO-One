import { describe, expect, it } from 'vitest';
import { AppError } from '../server/lib/errors';
import { hasPermission, isStaffRole, normalizeRole } from '../server/lib/permissions';
import { buildDryRunMigrationReport } from '../server/lib/migrationPlanner';
import {
  assertFulfillmentStatusTransition,
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
  assertQuoteStatusTransition,
} from '../server/services/orderStateMachine';
import { computePricingFromCatalogRecords, type ServerCatalogProduct } from '../server/services/pricingService';
import { leadsHandler, ordersHandler, quotesHandler, ticketsHandler } from '../server/handlers/businessApis';

function createMockRes() {
  const headers: Record<string, string | string[]> = {};
  let statusCode = 200;
  let body: unknown = null;
  return {
    setHeader(k: string, v: string | string[]) {
      headers[k.toLowerCase()] = v;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      body = payload;
      return this;
    },
    getStatus: () => statusCode,
    getBody: () => body as Record<string, unknown>,
  };
}

describe('NEXO ONE V1.1 Real Business Operations Unit Suite', () => {
  const approvedCatalog = new Map<string, ServerCatalogProduct>([
    [
      'PRD-WEB-01',
      {
        id: 'PRD-WEB-01',
        code: 'WEB-01',
        name: 'Website Doanh nghiệp',
        status: 'published',
        priceApproved: true,
        unitPrice: 10_000_000,
        setupFee: 2_000_000,
        taxRate: 8,
        currency: 'VND',
        addons: [{ id: 'ADD-SEO', name: 'SEO Technical', price: 1_500_000, status: 'active' }],
      },
    ],
    [
      'PRD-DRAFT-01',
      {
        id: 'PRD-DRAFT-01',
        code: 'DRF-01',
        name: 'Sản phẩm nháp',
        status: 'draft',
        priceApproved: false,
        unitPrice: 5_000_000,
        setupFee: 0,
        taxRate: 8,
        currency: 'VND',
      },
    ],
    [
      'PRD-QUOTE-01',
      {
        id: 'PRD-QUOTE-01',
        code: 'QT-01',
        name: 'NEXO ERP Enterprise',
        status: 'active',
        requiresQuote: true,
        priceApproved: true,
        unitPrice: 0,
        setupFee: 0,
        taxRate: 8,
        currency: 'VND',
      },
    ],
  ]);

  it('OPS-01: Blocks unapproved/draft products and missing catalog items with PRICE_NOT_APPROVED', () => {
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-DRAFT-01', quantity: 1 }],
        productsById: approvedCatalog,
      })
    ).toThrowError(AppError);

    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'NON-EXISTENT', quantity: 1 }],
        productsById: approvedCatalog,
      })
    ).toThrowError(/PRICE_NOT_APPROVED|chưa có trong danh mục/);
  });

  it('OPS-02: Blocks direct checkout for quote-only products', () => {
    expect(() =>
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-QUOTE-01', quantity: 1 }],
        productsById: approvedCatalog,
      })
    ).toThrowError(/báo giá/);
  });

  it('OPS-03: Detects PRICE_CHANGED when expected client total diverges from authoritative server price', () => {
    try {
      computePricingFromCatalogRecords({
        items: [{ productId: 'PRD-WEB-01', quantity: 1, addonIds: ['ADD-SEO'] }],
        productsById: approvedCatalog,
        expectedTotalFirstPayment: 1_000, // tampered client total
      });
      throw new Error('Should have thrown PRICE_CHANGED');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe('PRICE_CHANGED');
      expect((err as AppError).status).toBe(409);
    }
  });

  it('OPS-04: Computes approved addons + integer VND VAT accurately', () => {
    const res = computePricingFromCatalogRecords({
      items: [{ productId: 'PRD-WEB-01', quantity: 2, addonIds: ['ADD-SEO'] }],
      productsById: approvedCatalog,
      coupon: { code: 'SAVE10', active: true, discountType: 'percent', value: 10, maxDiscount: 2_000_000 },
    });
    // (10M + 1.5M)*2 = 23M subtotal, 2M*2 = 4M setup => 27M gross, discount capped at 2M => 25M taxable, VAT 8% = 2M => 27M total
    expect(res.subtotalFirstPayment).toBe(23_000_000);
    expect(res.setupFeesTotal).toBe(4_000_000);
    expect(res.discountAmount).toBe(2_000_000);
    expect(res.taxAmount).toBe(2_000_000);
    expect(res.totalFirstPayment).toBe(27_000_000);
    expect(res.priceSource).toBe('firestore_approved_catalog');
  });

  it('OPS-05: Order / Payment / Fulfillment / Quote state machines block illegal transitions', () => {
    expect(() => assertOrderStatusTransition('pending_review', 'confirmed')).not.toThrow();
    expect(() => assertOrderStatusTransition('pending_review', 'completed')).toThrowError(AppError);
    expect(() => assertOrderStatusTransition('cancelled', 'confirmed')).toThrowError(AppError);

    expect(() => assertPaymentStatusTransition('unpaid', 'pending')).not.toThrow();
    expect(() => assertPaymentStatusTransition('refunded', 'paid')).toThrowError(AppError);

    expect(() => assertFulfillmentStatusTransition('not_started', 'provisioning')).not.toThrow();
    expect(() => assertFulfillmentStatusTransition('delivered', 'provisioning')).toThrowError(AppError);

    expect(() => assertQuoteStatusTransition('approved', 'converted')).not.toThrow();
    expect(() => assertQuoteStatusTransition('rejected', 'converted')).toThrowError(AppError);
  });

  it('OPS-06: 14-role RBAC enforces least privilege (finance vs support vs customer vs guest)', () => {
    expect(normalizeRole('admin')).toBe('system_admin');
    expect(normalizeRole('member')).toBe('individual_customer');
    expect(isStaffRole('sales_staff')).toBe(true);
    expect(isStaffRole('individual_customer')).toBe(false);

    expect(hasPermission('finance', 'orders:manage_payment')).toBe(true);
    expect(hasPermission('sales_staff', 'orders:manage_payment')).toBe(false);
    expect(hasPermission('customer_support', 'tickets:reply_staff')).toBe(true);
    expect(hasPermission('individual_customer', 'leads:read_all')).toBe(false);
    expect(hasPermission('guest', 'orders:read_all')).toBe(false);
  });

  it('OPS-07: Protected GET endpoints reject unauthenticated access with 401', async () => {
    const req = { method: 'GET', headers: {}, query: {} } as never;
    for (const handler of [leadsHandler, quotesHandler, ordersHandler, ticketsHandler]) {
      const res = createMockRes();
      await handler(req, res as never);
      expect(res.getStatus()).toBe(401);
      expect(res.getBody().code).toBe('UNAUTHENTICATED');
    }
  });

  it('OPS-08: POST /api/orders returns honest 503 SERVER_DB_NOT_CONFIGURED (never fake 201) when Admin SDK creds absent', async () => {
    const res = createMockRes();
    await ordersHandler(
      {
        method: 'POST',
        headers: { 'idempotency-key': 'ops08-test-key' },
        socket: { remoteAddress: '127.0.0.55' },
        body: {
          customerType: 'business',
          fullName: 'Cong ty ABC',
          email: 'abc@company.vn',
          phone: '0901234567',
          paymentMethod: 'quote_only',
          items: [{ productId: 'PRD-WEB-01', quantity: 1, billingCycle: 'one_time' }],
        },
      } as never,
      res as never
    );
    expect(res.getStatus()).toBe(503);
    expect(res.getBody().ok).toBe(false);
    expect(['SERVER_DB_NOT_CONFIGURED', 'RECEIPT_SIGNING_NOT_CONFIGURED']).toContain(
      res.getBody().code
    );
  });

  it('OPS-09: Dry-run migration planner strictly excludes demo transactional collections', () => {
    const report = buildDryRunMigrationReport();
    expect(report.mode).toBe('dry_run');
    expect(report.groupC.map((e) => e.collection)).toContain('orders');
    expect(report.groupC.map((e) => e.collection)).toContain('leads');
    expect(report.groupC.every((e) => e.includeInProduction === false)).toBe(true);
    expect(report.groupB.every((e) => e.includeInProduction === false)).toBe(true);
  });
});
