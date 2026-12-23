import type { Request, Response } from 'express';
import {
  applyApiSecurityHeaders,
  checkRateLimit,
  getClientIp,
  parseJsonBody,
  sanitizeIdempotencyKey,
} from '../httpUtils.js';
import { requireAuth, resolveActor } from '../lib/auth.js';
import { rejectSpoofedRoleClaim } from '../lib/authorization.js';
import { AppError, getRequestId, sendError, sendSuccess } from '../lib/errors.js';
import { serverLogger } from '../lib/logger.js';
import {
  contactInputSchema,
  createOrderInputSchema,
  createQuoteInputSchema,
  createTicketInputSchema,
  leadInputSchema,
  leadPatchSchema,
  orderPatchSchema,
  parseDocIdParam,
  parseLimitParam,
  quotePatchSchema,
  ticketPatchSchema,
} from '../lib/validation.js';
import {
  createContactLeadRecord,
  createOrderRecord,
  createQuoteRecord,
  createTicketRecord,
  getLeadRecordById,
  getOrderRecordById,
  getOrderRecordByReceiptToken,
  listLeadRecords,
  listOrderRecords,
  listQuoteRecords,
  listTicketRecords,
  transitionQuoteRecord,
  updateLeadRecord,
  updateOrderRecord,
  updateTicketRecord,
} from '../services/businessService.js';

function enforceRateLimit(req: Request, res: Response, scope: string, max: number, requestId: string): boolean {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`${scope}:${ip}`, max, 60_000);
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.resetInSec));
    sendError(
      res,
      new AppError(
        429,
        'RATE_LIMITED',
        `Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ${rl.resetInSec} giây.`
      ),
      requestId
    );
    return false;
  }
  return true;
}

function resolveResourceId(req: Request): string | null {
  const paramId = parseDocIdParam((req.params as Record<string, unknown> | undefined)?.id);
  if (paramId) return paramId;
  return parseDocIdParam(req.query?.id);
}

export async function contactHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  try {
    if (req.method !== 'POST') {
      throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    }
    if (!enforceRateLimit(req, res, 'contact', 10, requestId)) return;

    const body = parseJsonBody(req);
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      sendSuccess(res, 200, { accepted: true }, requestId);
      return;
    }

    const parsed = contactInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message || 'Thông tin liên hệ chưa hợp lệ.'
      );
    }

    const actor = await resolveActor(req);
    const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
    const result = await createContactLeadRecord({
      actor,
      idempotencyKey,
      input: parsed.data,
      source: 'Contact Form',
    });

    serverLogger.info('contact_lead_saved', {
      requestId,
      leadCode: result.response.leadCode,
      replayed: result.replayed,
    });

    sendSuccess(
      res,
      result.replayed ? 200 : 201,
      result.response,
      requestId,
      {
        ...result.response,
        idempotentReplay: result.replayed,
      }
    );
  } catch (err) {
    serverLogger.warn('contact_handler_error', {
      requestId,
      code: err instanceof AppError ? err.code : 'UNKNOWN',
    });
    sendError(res, err, requestId);
  }
}

export async function leadsHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  try {
    const id = resolveResourceId(req);

    if (req.method === 'GET') {
      const actor = await requireAuth(req);
      if (id) {
        const record = await getLeadRecordById(actor, id);
        sendSuccess(res, 200, record, requestId);
        return;
      }
      const limit = parseLimitParam(req.query?.limit);
      const list = await listLeadRecords(actor, limit);
      sendSuccess(res, 200, { items: list, count: list.length, pageCount: list.length, hasMore: list.length === limit, total: null, totalSource: 'use_api_ops_kpis' }, requestId);
      return;
    }

    if (req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'leads', 15, requestId)) return;
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = leadInputSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Dữ liệu Lead không hợp lệ.'
        );
      }
      const actor = await resolveActor(req);
      const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
      const result = await createContactLeadRecord({
        actor,
        idempotencyKey,
        input: {
          fullName: parsed.data.name,
          company: parsed.data.companyName,
          email: parsed.data.email,
          phone: parsed.data.phone,
          subject: parsed.data.interest,
          message: parsed.data.notes || `Yêu cầu tư vấn: ${parsed.data.interest}`,
        },
        source: parsed.data.source,
      });
      sendSuccess(res, result.replayed ? 200 : 201, result.response, requestId, {
        ...result.response,
        idempotentReplay: result.replayed,
      });
      return;
    }

    if (req.method === 'PATCH') {
      if (!id) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu ID Lead cần cập nhật.');
      const actor = await requireAuth(req);
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = leadPatchSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Dữ liệu cập nhật Lead không hợp lệ.'
        );
      }
      const updated = await updateLeadRecord(actor, id, parsed.data);
      sendSuccess(res, 200, updated, requestId);
      return;
    }

    throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
  } catch (err) {
    sendError(res, err, requestId);
  }
}

export async function quotesHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  try {
    const id = resolveResourceId(req);

    if (req.method === 'GET') {
      const actor = await requireAuth(req);
      const limit = parseLimitParam(req.query?.limit);
      const list = await listQuoteRecords(actor, limit);
      sendSuccess(res, 200, { items: list, count: list.length, pageCount: list.length, hasMore: list.length === limit, total: null, totalSource: 'use_api_ops_kpis' }, requestId);
      return;
    }

    if (req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'quotes', 15, requestId)) return;
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = createQuoteInputSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Dữ liệu yêu cầu báo giá không hợp lệ.'
        );
      }
      const actor = await resolveActor(req);
      const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
      const result = await createQuoteRecord({
        actor,
        idempotencyKey,
        input: parsed.data,
      });
      sendSuccess(res, result.replayed ? 200 : 201, result.response, requestId, {
        ...result.response,
        idempotentReplay: result.replayed,
      });
      return;
    }

    if (req.method === 'PATCH') {
      if (!id) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu ID báo giá.');
      const actor = await requireAuth(req);
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = quotePatchSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Thao tác báo giá không hợp lệ.'
        );
      }
      const updated = await transitionQuoteRecord(actor, id, parsed.data.action, parsed.data.note);
      sendSuccess(res, 200, updated, requestId);
      return;
    }

    throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
  } catch (err) {
    sendError(res, err, requestId);
  }
}

export async function ordersHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  try {
    const id = resolveResourceId(req);

    if (req.method === 'GET') {
      const receiptToken = typeof req.query?.receipt === 'string' ? req.query.receipt : undefined;
      if (id && receiptToken) {
        const order = await getOrderRecordByReceiptToken(id, receiptToken);
        sendSuccess(res, 200, order, requestId);
        return;
      }
      const actor = await requireAuth(req);
      if (id) {
        const order = await getOrderRecordById(actor, id);
        sendSuccess(res, 200, order, requestId);
        return;
      }
      const limit = parseLimitParam(req.query?.limit);
      const list = await listOrderRecords(actor, limit);
      sendSuccess(res, 200, { items: list, count: list.length, pageCount: list.length, hasMore: list.length === limit, total: null, totalSource: 'use_api_ops_kpis' }, requestId);
      return;
    }

    if (req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'orders', 15, requestId)) return;
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = createOrderInputSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Thông tin đơn hàng không hợp lệ.'
        );
      }
      const actor = await resolveActor(req);
      const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
      const result = await createOrderRecord({
        actor,
        idempotencyKey,
        input: parsed.data,
      });

      serverLogger.info('order_created_persisted', {
        requestId,
        orderCode: result.response.orderCode,
        replayed: result.replayed,
      });

      sendSuccess(res, result.replayed ? 200 : 201, result.response, requestId, {
        ...result.response,
        idempotentReplay: result.replayed,
      });
      return;
    }

    if (req.method === 'PATCH') {
      if (!id) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu ID đơn hàng.');
      const actor = await requireAuth(req);
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = orderPatchSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Dữ liệu cập nhật đơn hàng không hợp lệ.'
        );
      }
      const updated = await updateOrderRecord(actor, id, parsed.data);
      sendSuccess(res, 200, updated, requestId);
      return;
    }

    throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
  } catch (err) {
    serverLogger.warn('orders_handler_error', {
      requestId,
      code: err instanceof AppError ? err.code : 'UNKNOWN',
    });
    sendError(res, err, requestId);
  }
}

export async function ticketsHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  try {
    const id = resolveResourceId(req);

    if (req.method === 'GET') {
      const actor = await requireAuth(req);
      const limit = parseLimitParam(req.query?.limit);
      const list = await listTicketRecords(actor, limit);
      sendSuccess(res, 200, { items: list, count: list.length, pageCount: list.length, hasMore: list.length === limit, total: null, totalSource: 'use_api_ops_kpis' }, requestId);
      return;
    }

    if (req.method === 'POST') {
      if (!enforceRateLimit(req, res, 'tickets', 15, requestId)) return;
      const actor = await requireAuth(req);
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = createTicketInputSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Thông tin ticket hỗ trợ chưa hợp lệ.'
        );
      }
      const idempotencyKey = sanitizeIdempotencyKey(req.headers['idempotency-key'] || body.idempotencyKey);
      const result = await createTicketRecord({
        actor,
        idempotencyKey,
        input: parsed.data,
      });
      sendSuccess(res, result.replayed ? 200 : 201, result.response, requestId, {
        ...result.response,
        idempotentReplay: result.replayed,
      });
      return;
    }

    if (req.method === 'PATCH') {
      if (!id) throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu ID ticket.');
      const actor = await requireAuth(req);
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const parsed = ticketPatchSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Dữ liệu cập nhật ticket không hợp lệ.'
        );
      }
      const updated = await updateTicketRecord(actor, id, parsed.data);
      sendSuccess(res, 200, updated, requestId);
      return;
    }

    throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
  } catch (err) {
    sendError(res, err, requestId);
  }
}
