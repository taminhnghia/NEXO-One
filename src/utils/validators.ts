import { z } from 'zod';

export const checkoutSchema = z.object({
  customerType: z.enum(['personal', 'business']),
  fullName: z.string().min(2, 'Vui lòng nhập họ tên đầy đủ'),
  email: z.string().email('Email không hợp lệ'),
  phone: z.string().min(8, 'Số điện thoại không hợp lệ'),
  companyName: z.string().optional(),
  taxCode: z.string().optional(),
  billingAddress: z.string().optional(),
  deploymentNotes: z.string().optional(),
  paymentMethod: z.enum(['demo_sim', 'bank_transfer', 'vietqr', 'vnpay', 'payos', 'card']),
  acceptTerms: z.boolean().refine((v) => v === true, 'Bạn cần đồng ý điều khoản dịch vụ'),
});

export const contactSchema = z.object({
  fullName: z.string().min(2, 'Vui lòng nhập họ tên'),
  email: z.string().email('Email không hợp lệ'),
  phone: z.string().min(8, 'Số điện thoại không hợp lệ'),
  company: z.string().optional(),
  subject: z.string().min(3, 'Vui lòng nhập chủ đề'),
  message: z.string().min(10, 'Nội dung cần tối thiểu 10 ký tự'),
});

export const ticketSchema = z.object({
  subject: z.string().min(4, 'Vui lòng nhập tiêu đề yêu cầu'),
  department: z.enum(['Technical', 'Billing', 'Sales', 'Marketing', 'Project']),
  category: z.string().min(2, 'Vui lòng chọn phân loại'),
  priority: z.enum(['Low', 'Normal', 'High', 'Urgent', 'Critical']),
  relatedService: z.string().optional(),
  description: z.string().min(10, 'Vui lòng mô tả chi tiết vấn đề'),
});

export const assetSchema = z.object({
  name: z.string().min(2, 'Vui lòng nhập tên tài sản'),
  assetType: z.string().min(2, 'Vui lòng chọn loại tài sản'),
  provider: z.string().min(2, 'Vui lòng nhập nhà cung cấp'),
  relatedUrl: z.string().optional(),
  responsiblePerson: z.string().min(2, 'Vui lòng nhập người phụ trách'),
  purchaseDate: z.string().min(4),
  expiryDate: z.string().min(4),
  acquisitionCost: z.coerce.number().min(0),
  renewalCost: z.coerce.number().min(0),
  billingCycle: z.enum(['one_time', 'monthly', 'quarterly', 'annually', 'project']),
  notes: z.string().optional(),
});

export const DOMAIN_EXTENSIONS = [
  '.com',
  '.vn',
  '.com.vn',
  '.net',
  '.org',
  '.asia',
  '.app',
  '.io',
  '.ai',
  '.store',
  '.tech',
] as const;

export const ALLOWED_ORDER_TRANSITIONS: Record<string, string[]> = {
  pending_payment: ['paid', 'cancelled', 'failed'],
  paid: ['processing', 'completed', 'refunded'],
  processing: ['completed', 'refunded', 'cancelled'],
  completed: ['refunded'],
  failed: ['pending_payment', 'cancelled'],
  cancelled: [],
  refunded: [],
};

export function canTransitionOrder(from: string, to: string): boolean {
  return (ALLOWED_ORDER_TRANSITIONS[from] || []).includes(to);
}
