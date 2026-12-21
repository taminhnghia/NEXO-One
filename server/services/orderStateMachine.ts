import { AppError } from '../lib/errors.js';

export type ServerOrderStatus =
  | 'pending_review'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ServerPaymentStatus = 'unpaid' | 'pending' | 'paid' | 'refunded';

export type ServerFulfillmentStatus =
  | 'not_started'
  | 'provisioning'
  | 'delivered'
  | 'cancelled';

export type ServerQuoteStatus =
  | 'requested'
  | 'sent'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'converted';

const ORDER_TRANSITIONS: Record<ServerOrderStatus, ReadonlyArray<ServerOrderStatus>> = {
  pending_review: ['confirmed', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const PAYMENT_TRANSITIONS: Record<ServerPaymentStatus, ReadonlyArray<ServerPaymentStatus>> = {
  unpaid: ['pending', 'paid'],
  pending: ['paid', 'unpaid'],
  paid: ['refunded'],
  refunded: [],
};

const FULFILLMENT_TRANSITIONS: Record<ServerFulfillmentStatus, ReadonlyArray<ServerFulfillmentStatus>> = {
  not_started: ['provisioning', 'cancelled'],
  provisioning: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

const QUOTE_TRANSITIONS: Record<ServerQuoteStatus, ReadonlyArray<ServerQuoteStatus>> = {
  requested: ['sent', 'rejected', 'expired'],
  sent: ['approved', 'rejected', 'expired'],
  approved: ['converted', 'expired'],
  rejected: [],
  expired: [],
  converted: [],
};

export function assertOrderStatusTransition(from: ServerOrderStatus, to: ServerOrderStatus): void {
  if (from === to) return;
  if (!ORDER_TRANSITIONS[from]?.includes(to)) {
    throw new AppError(
      409,
      'INVALID_STATE_TRANSITION',
      `Không thể chuyển trạng thái đơn hàng từ "${from}" sang "${to}".`
    );
  }
}

export function assertPaymentStatusTransition(from: ServerPaymentStatus, to: ServerPaymentStatus): void {
  if (from === to) return;
  if (!PAYMENT_TRANSITIONS[from]?.includes(to)) {
    throw new AppError(
      409,
      'INVALID_STATE_TRANSITION',
      `Không thể chuyển trạng thái thanh toán từ "${from}" sang "${to}".`
    );
  }
}

export function assertFulfillmentStatusTransition(
  from: ServerFulfillmentStatus,
  to: ServerFulfillmentStatus
): void {
  if (from === to) return;
  if (!FULFILLMENT_TRANSITIONS[from]?.includes(to)) {
    throw new AppError(
      409,
      'INVALID_STATE_TRANSITION',
      `Không thể chuyển trạng thái triển khai từ "${from}" sang "${to}".`
    );
  }
}

export function assertQuoteStatusTransition(from: ServerQuoteStatus, to: ServerQuoteStatus): void {
  if (from === to) return;
  if (!QUOTE_TRANSITIONS[from]?.includes(to)) {
    throw new AppError(
      409,
      'INVALID_STATE_TRANSITION',
      `Không thể chuyển trạng thái báo giá từ "${from}" sang "${to}".`
    );
  }
}
