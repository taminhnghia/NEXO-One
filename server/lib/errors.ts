import crypto from 'node:crypto';
import type { Request, Response } from 'express';

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'RATE_LIMITED'
  | 'IDEMPOTENCY_CONFLICT'
  | 'INVALID_STATE_TRANSITION'
  | 'PRICE_NOT_APPROVED'
  | 'PRICE_CHANGED'
  | 'PAYMENT_GATEWAY_NOT_CONFIGURED'
  | 'SERVER_DB_NOT_CONFIGURED'
  | 'SERVER_DB_PERMISSION_DENIED'
  | 'RECEIPT_SIGNING_NOT_CONFIGURED'
  | 'POLICY_LOCKED'
  | 'INTERNAL_ERROR'
  | 'CONFLICT';

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getRequestId(req?: Request): string {
  const headerVal = req?.headers?.['x-request-id'];
  if (typeof headerVal === 'string' && /^[a-zA-Z0-9_\-:.]{6,80}$/.test(headerVal.trim())) {
    return headerVal.trim();
  }
  return `req_${crypto.randomBytes(8).toString('hex')}`;
}

export function sendSuccess<T>(
  res: Response,
  status: number,
  data: T,
  requestId: string,
  extra?: Record<string, unknown>
): void {
  res.setHeader('X-Request-Id', requestId);
  res.status(status).json({
    ok: true,
    data,
    requestId,
    ...(extra || {}),
  });
}

export function sendError(
  res: Response,
  error: unknown,
  requestId: string
): void {
  res.setHeader('X-Request-Id', requestId);

  if (error instanceof AppError) {
    res.status(error.status).json({
      ok: false,
      code: error.code,
      message: error.message,
      error: error.message,
      requestId,
      ...(error.details ? { details: error.details } : {}),
    });
    return;
  }

  const rawMsg = error instanceof Error ? error.message : String(error);
  const upper = rawMsg.toUpperCase();
  if (upper.includes('PERMISSION_DENIED') || upper.includes('7 PERMISSION_DENIED')) {
    res.status(503).json({
      ok: false,
      code: 'SERVER_DB_PERMISSION_DENIED' as ApiErrorCode,
      message:
        'Server Firebase Admin SDK chưa có quyền IAM trên Firestore database này. Kiểm tra cấu hình Service Account trên Vercel hoặc dùng Client SDK với Security Rules.',
      error:
        'Server Firebase Admin SDK chưa có quyền IAM trên Firestore database này.',
      requestId,
    });
    return;
  }

  res.status(500).json({
    ok: false,
    code: 'INTERNAL_ERROR' as ApiErrorCode,
    message: 'Đã xảy ra lỗi hệ thống nội bộ. Vui lòng thử lại sau.',
    error: 'Đã xảy ra lỗi hệ thống nội bộ. Vui lòng thử lại sau.',
    requestId,
  });
}
