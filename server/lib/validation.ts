import { z } from 'zod';

export const contactInputSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
    email: z.string().trim().email('Email chưa đúng định dạng').max(254),
    phone: z.string().trim().min(7, 'Số điện thoại chưa hợp lệ').max(32),
    company: z.string().trim().max(160).optional().default(''),
    subject: z.string().trim().min(2, 'Vui lòng nhập chủ đề quan tâm').max(200),
    message: z.string().trim().min(5, 'Nội dung tối thiểu 5 ký tự').max(3000),
    website: z.string().optional(), // honeypot
  })
  .strict();

export const leadInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  companyName: z.string().trim().max(160).optional().default('Khách hàng cá nhân'),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(32),
  interest: z.string().trim().min(2).max(200),
  source: z.string().trim().max(80).optional().default('Website Form'),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const leadPatchSchema = z.object({
  status: z.enum(['new', 'contacted', 'qualified', 'proposal', 'won', 'lost']).optional(),
  ownerUid: z.string().trim().max(128).optional(),
  notes: z.string().trim().max(2000).optional(),
  estimatedValue: z.number().int().min(0).max(50_000_000_000).optional(),
});

// Client MUST send identifiers & quantities only — server ALWAYS looks up official pricing.
export const orderItemRefSchema = z.object({
  productId: z.string().trim().min(1).max(64),
  planId: z.string().trim().max(64).optional(),
  billingCycle: z.enum(['one_time', 'monthly', 'quarterly', 'annually', 'project']).optional().default('monthly'),
  quantity: z.number().int().min(1).max(1000),
  addonIds: z.array(z.string().trim().min(1).max(64)).max(20).optional().default([]),
  configuration: z.record(z.string(), z.string().max(200)).optional(),
});

export const createOrderInputSchema = z.object({
  customerType: z.enum(['personal', 'business']),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(32),
  companyName: z.string().trim().max(160).optional().default(''),
  taxCode: z.string().trim().max(40).optional().default(''),
  billingAddress: z.string().trim().max(400).optional().default(''),
  deploymentNotes: z.string().trim().max(2000).optional().default(''),
  couponCode: z.string().trim().max(40).optional(),
  paymentMethod: z.enum(['quote_only', 'bank_transfer', 'vietqr', 'vnpay', 'payos', 'card', 'demo_sim']),
  items: z.array(orderItemRefSchema).min(1).max(50),
  expectedTotalFirstPayment: z.number().int().min(0).optional(),
});

export const orderPatchSchema = z.object({
  orderStatus: z.enum(['pending_review', 'confirmed', 'in_progress', 'completed', 'cancelled']).optional(),
  paymentStatus: z.enum(['unpaid', 'pending', 'paid', 'refunded']).optional(),
  fulfillmentStatus: z.enum(['not_started', 'provisioning', 'delivered', 'cancelled']).optional(),
  note: z.string().trim().max(1000).optional(),
});

export const quoteItemRefSchema = z.object({
  productId: z.string().trim().min(1).max(64).optional(),
  name: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(1000),
  billingCycle: z.enum(['one_time', 'monthly', 'quarterly', 'annually', 'project']).default('monthly'),
  description: z.string().trim().max(500).optional().default(''),
});

export const createQuoteInputSchema = z.object({
  title: z.string().trim().min(2).max(240),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(254),
  customerPhone: z.string().trim().max(32).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
  items: z.array(quoteItemRefSchema).min(1).max(50),
});

export const quotePatchSchema = z.object({
  action: z.enum(['send', 'approve', 'reject', 'accept_to_order', 'expire']),
  note: z.string().trim().max(1000).optional(),
});

export const createTicketInputSchema = z.object({
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(4000),
  category: z.enum(['technical', 'billing', 'sales', 'domain', 'general']).optional().default('general'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  contactEmail: z.string().trim().email().max(254).optional(),
});

export const ticketPatchSchema = z.object({
  status: z.enum(['open', 'in_progress', 'waiting_customer', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  replyMessage: z.string().trim().min(1).max(4000).optional(),
  assignedToUid: z.string().trim().max(128).optional(),
});

export function parseDocIdParam(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(cleaned)) return null;
  return cleaned;
}

export function parseLimitParam(raw: unknown, defaultLimit = 25, maxLimit = 100): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return defaultLimit;
  return Math.min(maxLimit, Math.floor(num));
}
