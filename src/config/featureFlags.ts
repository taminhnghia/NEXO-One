export type FeatureFlagStatus = 'enabled' | 'disabled' | 'not_configured' | 'maintenance';

export type FeatureFlagKey =
  | 'auth_email_password'
  | 'auth_google'
  | 'auth_facebook'
  | 'email_verification'
  | 'customer_portal'
  | 'partner_portal'
  | 'partner_onboarding'
  | 'domain_lookup_live'
  | 'domain_registrar_live'
  | 'online_checkout_requests'
  | 'online_payment_vnpay'
  | 'online_payment_payos'
  | 'bank_transfer_manual'
  | 'tax_invoice_einvoice'
  | 'quote_requests'
  | 'contact_crm_leads'
  | 'support_tickets'
  | 'ai_advisor_rule_based'
  | 'ai_advisor_gemini'
  | 'marketplace_public'
  | 'marketplace_seller_payouts'
  | 'email_notifications_smtp'
  | 'seo_public_indexing'
  | 'demo_role_switcher';

export interface FeatureFlagDefinition {
  key: FeatureFlagKey;
  label: string;
  group: 'Auth & Security' | 'Commerce & Payments' | 'Domains & Infra' | 'CRM & Support' | 'AI & Ecosystem' | 'Operations';
  description: string;
  defaultStatus: FeatureFlagStatus;
  requiresEnv?: string[];
  commercialBlocker: boolean;
}

export const FEATURE_FLAG_REGISTRY: readonly FeatureFlagDefinition[] = [
  {
    key: 'auth_email_password',
    label: 'Đăng nhập Email / Mật khẩu',
    group: 'Auth & Security',
    description: 'Đăng ký, đăng nhập, quên mật khẩu và đổi mật khẩu qua Firebase Authentication.',
    defaultStatus: 'enabled',
    commercialBlocker: false,
  },
  {
    key: 'auth_google',
    label: 'Đăng nhập Google ID',
    group: 'Auth & Security',
    description: 'Đăng nhập nhanh qua Firebase Auth Google Provider.',
    defaultStatus: 'enabled',
    commercialBlocker: false,
  },
  {
    key: 'auth_facebook',
    label: 'Đăng nhập Facebook OAuth',
    group: 'Auth & Security',
    description: 'Yêu cầu FACEBOOK_CLIENT_ID và FACEBOOK_CLIENT_SECRET cấu hình server-side trên Vercel.',
    defaultStatus: 'not_configured',
    requiresEnv: ['FACEBOOK_CLIENT_ID', 'FACEBOOK_CLIENT_SECRET'],
    commercialBlocker: false,
  },
  {
    key: 'email_verification',
    label: 'Xác thực email tài khoản',
    group: 'Auth & Security',
    description: 'Gửi email xác nhận cho tài khoản Email/Password trước khi kích hoạt quyền nhạy cảm.',
    defaultStatus: 'enabled',
    commercialBlocker: true,
  },
  {
    key: 'customer_portal',
    label: 'Customer Portal (MY NEXO)',
    group: 'Operations',
    description: 'Cổng khách hàng hiển thị dịch vụ, đơn hàng, báo giá, tài sản số và ticket theo đúng tài khoản.',
    defaultStatus: 'enabled',
    commercialBlocker: true,
  },
  {
    key: 'partner_portal',
    label: 'Partner Portal',
    group: 'AI & Ecosystem',
    description: 'Cổng đối tác có phân quyền Work Order và State Machine.',
    defaultStatus: 'enabled',
    commercialBlocker: false,
  },
  {
    key: 'partner_onboarding',
    label: 'Đăng ký Đối tác mới',
    group: 'AI & Ecosystem',
    description: 'Cho phép gửi hồ sơ đăng ký trở thành Affiliate / Agency / Freelancer.',
    defaultStatus: 'enabled',
    commercialBlocker: false,
  },
  {
    key: 'domain_lookup_live',
    label: 'Tra cứu Tên miền Live (RDAP/DoH)',
    group: 'Domains & Infra',
    description: 'Kết nối trực tiếp RDAP Verisign/Identity Digital và Google/Cloudflare DoH qua /api/domain-check.',
    defaultStatus: 'enabled',
    commercialBlocker: true,
  },
  {
    key: 'domain_registrar_live',
    label: 'Đăng ký Tên miền tự động qua Registrar API',
    group: 'Domains & Infra',
    description: 'Chưa cấu hình API nhà đăng ký chính thức (VNNIC/ResellerClub/Enom...).',
    defaultStatus: 'not_configured',
    requiresEnv: ['DOMAIN_REGISTRAR_API_KEY', 'DOMAIN_REGISTRAR_ENDPOINT'],
    commercialBlocker: true,
  },
  {
    key: 'online_checkout_requests',
    label: 'Tạo đơn đặt dịch vụ (Pre-Commercial)',
    group: 'Commerce & Payments',
    description: 'Cho phép gửi đơn đặt hàng thật ở trạng thái Chờ xác nhận thanh toán (không giả lập đã thanh toán).',
    defaultStatus: 'enabled',
    commercialBlocker: true,
  },
  {
    key: 'online_payment_vnpay',
    label: 'Cổng thanh toán VNPay',
    group: 'Commerce & Payments',
    description: 'Tắt cho đến khi có TMN Code & Hash Secret thật và webhook kiểm thử.',
    defaultStatus: 'not_configured',
    requiresEnv: ['VNPAY_TMN_CODE', 'VNPAY_HASH_SECRET'],
    commercialBlocker: true,
  },
  {
    key: 'online_payment_payos',
    label: 'Cổng thanh toán PayOS / VietQR tự động',
    group: 'Commerce & Payments',
    description: 'Tắt cho đến khi có Client ID / API Key / Checksum Key thật từ PayOS.',
    defaultStatus: 'not_configured',
    requiresEnv: ['PAYOS_CLIENT_ID', 'PAYOS_API_KEY', 'PAYOS_CHECKSUM_KEY'],
    commercialBlocker: true,
  },
  {
    key: 'bank_transfer_manual',
    label: 'Chuyển khoản ngân hàng xác nhận thủ công',
    group: 'Commerce & Payments',
    description: 'Chỉ hiển thị số tài khoản công khai sau khi Admin cấu hình đầy đủ thông tin ngân hàng thật.',
    defaultStatus: 'not_configured',
    requiresEnv: ['COMPANY_BANK_ACCOUNT'],
    commercialBlocker: true,
  },
  {
    key: 'tax_invoice_einvoice',
    label: 'Xuất hóa đơn điện tử VAT',
    group: 'Commerce & Payments',
    description: 'Không phát hành hóa đơn thuế giả trong giai đoạn Pre-Commercial.',
    defaultStatus: 'not_configured',
    requiresEnv: ['EINVOICE_PROVIDER_API_KEY'],
    commercialBlocker: true,
  },
  {
    key: 'quote_requests',
    label: 'Yêu cầu báo giá & Tư vấn dịch vụ',
    group: 'Commerce & Payments',
    description: 'Tạo mã báo giá NEXO-QT-YYYY-NNNNNN và chuyển tiếp cho đội kinh doanh.',
    defaultStatus: 'enabled',
    commercialBlocker: true,
  },
  {
    key: 'contact_crm_leads',
    label: 'Form Liên hệ & CRM Lead Pipeline',
    group: 'CRM & Support',
    description: 'Ghi nhận Lead mới với mã NEXO-LEAD-YYYY-NNNNNN và kiểm tra chống spam.',
    defaultStatus: 'enabled',
    commercialBlocker: true,
  },
  {
    key: 'support_tickets',
    label: 'Hệ thống Ticket hỗ trợ',
    group: 'CRM & Support',
    description: 'Cho phép khách hàng gửi và theo dõi yêu cầu hỗ trợ kỹ thuật/kinh doanh.',
    defaultStatus: 'enabled',
    commercialBlocker: true,
  },
  {
    key: 'ai_advisor_rule_based',
    label: 'AI Solution Advisor (Rule-based Engine)',
    group: 'AI & Ecosystem',
    description: 'Bộ tư vấn theo quy tắc dựa trên danh mục dịch vụ thật, hoạt động không cần API trả phí.',
    defaultStatus: 'enabled',
    commercialBlocker: false,
  },
  {
    key: 'ai_advisor_gemini',
    label: 'AI Solution Advisor (Gemini API Server Proxy)',
    group: 'AI & Ecosystem',
    description: 'Tự động kích hoạt khi GEMINI_API_KEY hợp lệ được cấu hình phía server.',
    defaultStatus: 'not_configured',
    requiresEnv: ['GEMINI_API_KEY'],
    commercialBlocker: false,
  },
  {
    key: 'marketplace_public',
    label: 'Marketplace dịch vụ Multi-Vendor',
    group: 'AI & Ecosystem',
    description: 'Cho phép duyệt danh mục đối tác và dịch vụ đã được duyệt.',
    defaultStatus: 'enabled',
    commercialBlocker: false,
  },
  {
    key: 'marketplace_seller_payouts',
    label: 'Chi trả tự động cho Seller / Partner',
    group: 'Commerce & Payments',
    description: 'Yêu cầu quy trình đối soát ngân hàng & kế toán thật trước khi mở tự động.',
    defaultStatus: 'disabled',
    commercialBlocker: true,
  },
  {
    key: 'email_notifications_smtp',
    label: 'Gửi email thông báo tự động (SMTP/Resend)',
    group: 'CRM & Support',
    description: 'Chưa cấu hình nhà cung cấp email giao dịch (Resend / SendGrid / SMTP).',
    defaultStatus: 'not_configured',
    requiresEnv: ['EMAIL_PROVIDER_API_KEY', 'EMAIL_FROM'],
    commercialBlocker: true,
  },
  {
    key: 'seo_public_indexing',
    label: 'Cho phép Google lập chỉ mục (SEO Index)',
    group: 'Operations',
    description: 'Mặc định tắt (noindex, nofollow) trong giai đoạn Pre-Commercial.',
    defaultStatus: 'disabled',
    commercialBlocker: true,
  },
  {
    key: 'demo_role_switcher',
    label: 'Thanh chuyển vai trò Demo',
    group: 'Operations',
    description: 'Chỉ phục vụ kiểm thử nội bộ ở môi trường dev/demo; tắt trên Commercial Production.',
    defaultStatus: 'disabled',
    commercialBlocker: true,
  },
] as const;

export type FeatureFlagStateMap = Record<FeatureFlagKey, FeatureFlagStatus>;

export function getDefaultFeatureFlags(): FeatureFlagStateMap {
  const map = {} as FeatureFlagStateMap;
  for (const def of FEATURE_FLAG_REGISTRY) {
    map[def.key] = def.defaultStatus;
  }
  return map;
}

export function isFeatureUsable(status: FeatureFlagStatus | undefined): boolean {
  return status === 'enabled';
}
