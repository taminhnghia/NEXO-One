import type { Request, Response } from 'express';
import { z } from 'zod';
import { getServerBusinessMode, getServerIntegrationBooleans } from '../envConfig.js';
import {
  applyApiSecurityHeaders,
  checkRateLimit,
  generateBusinessCode,
  getCachedIdempotency,
  getClientIp,
  parseJsonBody,
  sanitizeIdempotencyKey,
  saveIdempotency,
} from '../httpUtils.js';

const contactBodySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(32),
  company: z.string().trim().max(160).optional().default(''),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(5).max(3000),
  website: z.string().optional(), // honeypot anti-spam
});

const leadBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  companyName: z.string().trim().max(160).optional().default('Khách hàng cá nhân'),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(32),
  interest: z.string().trim().min(2).max(200),
  source: z.string().trim().max(80).optional().default('Website Form'),
  estimatedValue: z.number().finite().min(0).max(50_000_000_000).optional().default(0),
});

const quoteItemSchema = z.object({
  productId: z.string().trim().max(64).optional(),
  name: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(1000),
  unitPrice: z.number().finite().min(0).max(10_000_000_000),
  setupFee: z.number().finite().min(0).max(10_000_000_000).optional().default(0),
  billingCycle: z.enum(['one_time', 'monthly', 'quarterly', 'annually', 'project']).default('monthly'),
});

const quoteBodySchema = z.object({
  title: z.string().trim().min(2).max(240),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(254),
  customerPhone: z.string().trim().max(32).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
  items: z.array(quoteItemSchema).min(1).max(50),
});

const orderBodySchema = z.object({
  customerType: z.enum(['personal', 'business']),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(32),
  companyName: z.string().trim().max(160).optional().default(''),
  taxCode: z.string().trim().max(40).optional().default(''),
  billingAddress: z.string().trim().max(400).optional().default(''),
  deploymentNotes: z.string().trim().max(2000).optional().default(''),
  paymentMethod: z.enum(['quote_only', 'bank_transfer', 'vietqr', 'vnpay', 'payos', 'card', 'demo_sim']),
  taxEnabled: z.boolean().optional().default(true),
  taxRate: z.number().finite().min(0).max(20).optional().default(8),
  // Explicit client-tampered fields are intentionally stripped/recalculated server-side.
  items: z.array(quoteItemSchema).min(1).max(50),
});

const ticketBodySchema = z.object({
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(4000),
  category: z.enum(['technical', 'billing', 'sales', 'domain', 'general']).optional().default('general'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  contactEmail: z.string().trim().email().max(254).optional(),
});

export function recalculateServerPricing(
  items: Array<{ quantity: number; unitPrice: number; setupFee?: number }>,
  taxEnabled = true,
  taxRate = 8
) {
  let subtotalFirstPayment = 0;
  let setupFeesTotal = 0;
  for (const item of items) {
    const qty = Math.max(1, Math.min(1000, Math.round(item.quantity)));
    const unit = Math.max(0, Math.round(item.unitPrice));
    const setup = Math.max(0, Math.round(item.setupFee || 0));
    subtotalFirstPayment += unit * qty;
    setupFeesTotal += setup * qty;
  }
  const safeTaxRate = taxEnabled ? Math.max(0, Math.min(20, taxRate)) : 0;
  const taxableBase = subtotalFirstPayment + setupFeesTotal;
  const taxAmount = Math.round((taxableBase * safeTaxRate) / 100);
  return {
    subtotalFirstPayment,
    setupFeesTotal,
    discountAmount: 0,
    taxRate: safeTaxRate,
    taxAmount,
    totalFirstPayment: taxableBase + taxAmount,
    currency: 'VND' as const,
  };
}

function getPersistenceMeta() {
  const ints = getServerIntegrationBooleans();
  return {
    serverPersistenceConfigured: ints.firebaseAdminConfigured,
    persistenceMode: ints.firebaseAdminConfigured ? 'server_firestore' : 'client_firestore_required',
    note: ints.firebaseAdminConfigured
      ? 'Configured for server-side persistence.'
      : 'Server-side Firebase Admin SDK is not configured on this runtime. Client must persist records via Firebase Firestore client SDK under security rules.',
  };
}

function enforceRateLimit(req: Request, res: Response, scope: string, max = 20): boolean {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`${scope}:${ip}`, max, 60_000);
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.resetInSec));
    res.status(429).json({
      ok: false,
      code: 'RATE_LIMITED',
      error: `Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ${rl.resetInSec} giây.`,
    });
    return false;
  }
  return true;
}

export function contactHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  if (!enforceRateLimit(req, res, 'contact', 10)) return;

  const body = parseJsonBody(req);
  // Honeypot anti-spam trap: silently acknowledge bots
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    res.status(200).json({ ok: true, accepted: true });
    return;
  }

  const parsed = contactBodySchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Thông tin liên hệ chưa hợp lệ.',
    });
    return;
  }

  const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
  const cached = getCachedIdempotency<Record<string, unknown>>('contact', idempotencyKey);
  if (cached) {
    res.status(200).json({ ...cached, idempotentReplay: true });
    return;
  }

  const code = generateBusinessCode('LEAD');
  const payload = {
    ok: true,
    leadCode: code,
    status: 'new',
    receivedAt: new Date().toISOString(),
    ...getPersistenceMeta(),
  };
  saveIdempotency('contact', idempotencyKey, payload);
  res.status(201).json(payload);
}

export function leadsHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method === 'GET') {
    res.status(503).json({
      ok: false,
      code: 'SERVER_DB_NOT_CONFIGURED',
      error: 'Đọc danh sách Leads qua server yêu cầu Firebase Admin SDK. Vui lòng sử dụng Firebase Client SDK với quyền Admin đã xác thực.',
      ...getPersistenceMeta(),
    });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  if (!enforceRateLimit(req, res, 'leads', 15)) return;

  const body = parseJsonBody(req);
  const parsed = leadBodySchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Dữ liệu Lead không hợp lệ.',
    });
    return;
  }

  const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
  const cached = getCachedIdempotency<Record<string, unknown>>('leads', idempotencyKey);
  if (cached) {
    res.status(200).json({ ...cached, idempotentReplay: true });
    return;
  }

  const leadCode = generateBusinessCode('LEAD');
  const payload = {
    ok: true,
    leadCode,
    status: 'new',
    createdAt: new Date().toISOString(),
    ...getPersistenceMeta(),
  };
  saveIdempotency('leads', idempotencyKey, payload);
  res.status(201).json(payload);
}

export function quotesHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method === 'GET') {
    res.status(503).json({
      ok: false,
      code: 'SERVER_DB_NOT_CONFIGURED',
      error: 'Đọc danh sách Báo giá qua server yêu cầu Firebase Admin SDK. Vui lòng sử dụng Firebase Client SDK.',
      ...getPersistenceMeta(),
    });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  if (!enforceRateLimit(req, res, 'quotes', 15)) return;

  const body = parseJsonBody(req);
  const parsed = quoteBodySchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Dữ liệu yêu cầu báo giá không hợp lệ.',
    });
    return;
  }

  const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
  const cached = getCachedIdempotency<Record<string, unknown>>('quotes', idempotencyKey);
  if (cached) {
    res.status(200).json({ ...cached, idempotentReplay: true });
    return;
  }

  const quoteCode = generateBusinessCode('QT');
  const pricing = recalculateServerPricing(parsed.data.items, true, 8);
  const payload = {
    ok: true,
    quoteCode,
    status: 'requested',
    pricing,
    createdAt: new Date().toISOString(),
    ...getPersistenceMeta(),
  };
  saveIdempotency('quotes', idempotencyKey, payload);
  res.status(201).json(payload);
}

export function ordersHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method === 'GET') {
    res.status(503).json({
      ok: false,
      code: 'SERVER_DB_NOT_CONFIGURED',
      error: 'Đọc danh sách Đơn hàng qua server yêu cầu Firebase Admin SDK. Vui lòng sử dụng Firebase Client SDK.',
      ...getPersistenceMeta(),
    });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  if (!enforceRateLimit(req, res, 'orders', 15)) return;

  const body = parseJsonBody(req);
  const parsed = orderBodySchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Thông tin đơn hàng không hợp lệ.',
    });
    return;
  }

  const businessMode = getServerBusinessMode();
  const ints = getServerIntegrationBooleans();

  // Never allow fake paid/tax-invoice states in precommercial or commercial without a live gateway.
  if (
    businessMode !== 'demo' &&
    (parsed.data.paymentMethod === 'demo_sim' ||
      (parsed.data.paymentMethod === 'vnpay' && !ints.vnpayConfigured) ||
      (parsed.data.paymentMethod === 'payos' && !ints.payosConfigured))
  ) {
    res.status(409).json({
      ok: false,
      code: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
      error:
        'Cổng thanh toán trực tuyến chưa được kích hoạt trong giai đoạn Pre-Commercial. Vui lòng gửi đơn ở chế độ chờ xác nhận / yêu cầu báo giá.',
    });
    return;
  }

  const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
  const cached = getCachedIdempotency<Record<string, unknown>>('orders', idempotencyKey);
  if (cached) {
    res.status(200).json({ ...cached, idempotentReplay: true });
    return;
  }

  const orderCode = generateBusinessCode('ORD');
  const serverPricing = recalculateServerPricing(
    parsed.data.items,
    parsed.data.taxEnabled,
    parsed.data.taxRate
  );

  const payload = {
    ok: true,
    orderCode,
    orderStatus: 'pending_review',
    paymentStatus: 'unpaid',
    taxInvoiceIssued: false,
    businessMode,
    pricing: serverPricing,
    createdAt: new Date().toISOString(),
    ...getPersistenceMeta(),
  };
  saveIdempotency('orders', idempotencyKey, payload);
  res.status(201).json(payload);
}

export function ticketsHandler(req: Request, res: Response): void {
  applyApiSecurityHeaders(res);
  if (req.method === 'GET') {
    res.status(503).json({
      ok: false,
      code: 'SERVER_DB_NOT_CONFIGURED',
      error: 'Đọc danh sách Tickets qua server yêu cầu Firebase Admin SDK. Vui lòng sử dụng Firebase Client SDK.',
      ...getPersistenceMeta(),
    });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  if (!enforceRateLimit(req, res, 'tickets', 15)) return;

  const body = parseJsonBody(req);
  const parsed = ticketBodySchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Thông tin ticket hỗ trợ chưa hợp lệ.',
    });
    return;
  }

  const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
  const cached = getCachedIdempotency<Record<string, unknown>>('tickets', idempotencyKey);
  if (cached) {
    res.status(200).json({ ...cached, idempotentReplay: true });
    return;
  }

  const ticketCode = generateBusinessCode('TKT');
  const payload = {
    ok: true,
    ticketCode,
    status: 'open',
    createdAt: new Date().toISOString(),
    ...getPersistenceMeta(),
  };
  saveIdempotency('tickets', idempotencyKey, payload);
  res.status(201).json(payload);
}
