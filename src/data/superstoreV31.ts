/**
 * NEXO ONE V3.1 — Digital Business Superstore Architecture
 *
 * Truthfulness rules:
 * - Zero unapproved commercial prices (always CONTACT_FOR_QUOTE when unapproved).
 * - Zero fabricated customer counts, revenue, ratings, or API/SSO claims.
 * - Navigation groups organize existing modules without creating duplicate apps.
 */

export type SuperstoreGroupKey =
  | 'infrastructure'
  | 'web'
  | 'software'
  | 'ai'
  | 'marketing'
  | 'marketplace'
  | 'partners'
  | 'ecosystem';

export interface SuperstoreSolutionGroup {
  id: string;
  order: string;
  key: SuperstoreGroupKey;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  href: string;
  mappedCategorySlugs: string[];
  featuredKeywords: string[];
}

export const SUPERSTORE_SOLUTION_GROUPS: SuperstoreSolutionGroup[] = [
  {
    id: 'SG-01',
    order: '01',
    key: 'infrastructure',
    name: 'NEXO Infrastructure',
    shortLabel: 'Infrastructure',
    tagline: 'Tên miền, Hosting, Cloud VPS & Email bảo mật',
    description: 'Nền tảng hạ tầng số ổn định cho website và ứng dụng doanh nghiệp với tra cứu tên miền trực tiếp.',
    href: '/domains',
    mappedCategorySlugs: ['domains', 'hosting', 'cloud-vps', 'business-email', 'ssl-security'],
    featuredKeywords: ['domain', 'tên miền', 'hosting', 'vps', 'cloud', 'email', 'ssl'],
  },
  {
    id: 'SG-02',
    order: '02',
    key: 'web',
    name: 'NEXO Web',
    shortLabel: 'Web',
    tagline: 'Website doanh nghiệp, TMĐT & Landing Page',
    description: 'Thiết kế website chuẩn SEO, tốc độ cao, tích hợp giỏ hàng, catalog B2B và quản trị nội dung.',
    href: '/websites',
    mappedCategorySlugs: ['website-design', 'ecommerce'],
    featuredKeywords: ['website', 'web', 'tmđt', 'landing page', 'ecommerce'],
  },
  {
    id: 'SG-03',
    order: '03',
    key: 'software',
    name: 'NEXO Software',
    shortLabel: 'Software',
    tagline: 'ERP, CRM, HRM & Văn phòng số',
    description: 'Quản trị vận hành hợp nhất từ bán hàng, kho vận, kế toán đến quy trình phê duyệt nội bộ.',
    href: '/services/software-erp',
    mappedCategorySlugs: ['software-erp', 'crm-sales'],
    featuredKeywords: ['erp', 'crm', 'hrm', 'vinaoffice', 'quản trị', 'phần mềm'],
  },
  {
    id: 'SG-04',
    order: '04',
    key: 'ai',
    name: 'NEXO AI',
    shortLabel: 'AI',
    tagline: 'AI Advisor, Chatbot & Tự động hóa quy trình',
    description: 'Ứng dụng AI và workflow tự động hóa hỗ trợ CSKH, nội dung đa kênh và tối ưu vận hành.',
    href: '/ai-advisor',
    mappedCategorySlugs: ['ai-automation'],
    featuredKeywords: ['ai', 'chatbot', 'n8n', 'automation', 'tự động hóa'],
  },
  {
    id: 'SG-05',
    order: '05',
    key: 'marketing',
    name: 'NEXO Marketing',
    shortLabel: 'Marketing',
    tagline: 'SEO, Content & Digital Growth',
    description: 'Tăng trưởng khách hàng bền vững thông qua SEO kỹ thuật, nội dung số và đo lường chuyển đổi.',
    href: '/services/digital-marketing',
    mappedCategorySlugs: ['digital-marketing'],
    featuredKeywords: ['seo', 'marketing', 'ads', 'content', 'roas'],
  },
  {
    id: 'SG-06',
    order: '06',
    key: 'marketplace',
    name: 'NEXO Marketplace',
    shortLabel: 'Marketplace',
    tagline: 'Dịch vụ số, Template & Giải pháp tích hợp',
    description: 'Chợ giải pháp kết nối nhu cầu doanh nghiệp với dịch vụ chuẩn hóa và đối tác triển khai.',
    href: '/marketplace',
    mappedCategorySlugs: ['marketplace'],
    featuredKeywords: ['marketplace', 'template', 'plugin', 'gói dịch vụ'],
  },
  {
    id: 'SG-07',
    order: '07',
    key: 'partners',
    name: 'NEXO Partners',
    shortLabel: 'Partners',
    tagline: 'Affiliate, Agency, Reseller & Service Partner',
    description: 'Mạng lưới đối tác phân phối và triển khai minh bạch theo vai trò, theo dõi lead và Work Order.',
    href: '/partners',
    mappedCategorySlugs: [],
    featuredKeywords: ['partner', 'đối tác', 'affiliate', 'reseller', 'agency'],
  },
  {
    id: 'SG-08',
    order: '08',
    key: 'ecosystem',
    name: 'NEXO Ecosystem',
    shortLabel: 'Ecosystem',
    tagline: '13 nền tảng chuyên biệt trong hệ sinh thái',
    description: 'Danh mục các sản phẩm phần mềm độc lập liên kết định hướng qua NEXO ONE.',
    href: '/ecosystem',
    mappedCategorySlugs: [],
    featuredKeywords: ['nexo erp', 'vinaoffice', 'nestra', 'ntrip', 'socivi', 'bizbox', 'vietsource', 'viecai', 'vista24', 'hochanh', 'imix'],
  },
];

// Unified Product Taxonomy definitions
export type ProductBillingCycle = 'one_time' | 'monthly' | 'quarterly' | 'annual' | 'project' | 'custom_quote';
export type ProductAvailability = 'available_precommercial' | 'consultation_only' | 'external_link' | 'coming_soon' | 'draft';
export type ProductCommercialStatus = 'PRECOMMERCIAL_INQUIRY' | 'CONTACT_FOR_QUOTE' | 'APPROVED_PRICE' | 'DRAFT_HIDDEN';
export type CustomerSegment = 'Startup' | 'SME' | 'Mid-Market' | 'Enterprise' | 'Individual';

export interface UnifiedTaxonomyRecord {
  productId: string;
  superstoreGroup: SuperstoreGroupKey;
  category: string;
  subcategory: string;
  productName: string;
  serviceType: 'PRODUCT' | 'SERVICE' | 'PACKAGE' | 'ADDON';
  billingCycle: ProductBillingCycle;
  industryTags: string[];
  customerSegments: CustomerSegment[];
  provider: string;
  availability: ProductAvailability;
  commercialStatus: ProductCommercialStatus;
}

// 10 Business Solution Packages (strictly CONTACT_FOR_QUOTE until owner approves live pricing)
export interface BusinessSolutionPackage {
  packageId: string;
  slug: string;
  name: string;
  segment: CustomerSegment | string;
  industryFocus: string;
  includedProducts: string[];
  optionalAddons: string[];
  scopeSummary: string;
  billingCycle: 'monthly' | 'annual' | 'project' | 'custom_quote';
  supportLevel: string;
  commercialPricingStatus: 'CONTACT_FOR_QUOTE';
  recommendedEcosystemSlugs: string[];
  phase1Timeline: string;
}

export const BUSINESS_SOLUTION_PACKAGES_10: BusinessSolutionPackage[] = [
  {
    packageId: 'PKG-V31-01',
    slug: 'startup-launch',
    name: 'Startup Launch',
    segment: 'Startup / Cá nhân',
    industryFocus: 'Khởi nghiệp & Thương hiệu mới',
    includedProducts: ['PRD-005', 'PRD-021', 'PRD-031'],
    optionalAddons: ['SSL nâng cao', 'Cài đặt Google Analytics / Search Console'],
    scopeSummary: 'Thiết lập nhanh nhận diện số cốt lõi: tên miền, hosting, email doanh nghiệp và landing page giới thiệu.',
    billingCycle: 'custom_quote',
    supportLevel: 'Hỗ trợ kỹ thuật tiêu chuẩn qua Ticket',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['imix', 'vinaoffice'],
    phase1Timeline: '7–14 ngày làm việc (dự kiến sau khi chốt phạm vi)',
  },
  {
    packageId: 'PKG-V31-02',
    slug: 'sme-digital',
    name: 'SME Digital',
    segment: 'SME (10–80 nhân sự)',
    industryFocus: 'Doanh nghiệp vừa và nhỏ đa ngành',
    includedProducts: ['PRD-005', 'PRD-021', 'PRD-031', 'PRD-051'],
    optionalAddons: ['Đào tạo sử dụng đội ngũ', 'Di chuyển dữ liệu ban đầu'],
    scopeSummary: 'Đồng bộ hạ tầng web, email tên miền riêng, văn phòng số và định hướng triển khai ERP cốt lõi.',
    billingCycle: 'custom_quote',
    supportLevel: 'Hỗ trợ ưu tiên giờ hành chính + Checklist Onboarding',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['nexo-erp', 'vinaoffice', 'bizbox'],
    phase1Timeline: '3–6 tuần (theo quy mô khảo sát)',
  },
  {
    packageId: 'PKG-V31-03',
    slug: 'retail-commerce',
    name: 'Retail Commerce',
    segment: 'SME / Chuỗi bán lẻ',
    industryFocus: 'Bán lẻ & Thương mại điện tử',
    includedProducts: ['PRD-005', 'PRD-032', 'PRD-071', 'PRD-061'],
    optionalAddons: ['Kết nối vận chuyển / sàn TMĐT', 'AI CSKH đa kênh'],
    scopeSummary: 'Kênh bán hàng online sở hữu dữ liệu khách hàng, tối ưu SEO danh mục và tự động hóa tư vấn.',
    billingCycle: 'custom_quote',
    supportLevel: 'Hỗ trợ vận hành theo SLA thỏa thuận',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['nexo-erp', 'socivi', 'viecai'],
    phase1Timeline: '3–5 tuần (theo số lượng SKU)',
  },
  {
    packageId: 'PKG-V31-04',
    slug: 'restaurant-cafe',
    name: 'Restaurant & Cafe',
    segment: 'F&B / Chuỗi quán',
    industryFocus: 'Nhà hàng, Quán cà phê & F&B',
    includedProducts: ['PRD-005', 'PRD-021', 'PRD-031', 'PRD-071'],
    optionalAddons: ['Menu QR & đặt bàn', 'Chăm sóc khách quay lại'],
    scopeSummary: 'Thương hiệu số, trang thực đơn/đặt bàn chuẩn di động, Local SEO và định hướng quản lý chuỗi.',
    billingCycle: 'custom_quote',
    supportLevel: 'Hỗ trợ triển khai cơ sở đầu tiên & tài liệu nhân bản',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['nexo-erp', 'socivi'],
    phase1Timeline: '2–4 tuần',
  },
  {
    packageId: 'PKG-V31-05',
    slug: 'hotel-hospitality',
    name: 'Hotel & Hospitality',
    segment: 'SME / Mid-Market',
    industryFocus: 'Khách sạn, Resort & Lữ hành',
    includedProducts: ['PRD-005', 'PRD-021', 'PRD-031'],
    optionalAddons: ['Website đa ngôn ngữ VI/EN', 'Form đặt phòng trực tiếp'],
    scopeSummary: 'Xây dựng kênh giới thiệu và đặt dịch vụ trực tiếp giúp giảm phụ thuộc nền tảng trung gian.',
    billingCycle: 'custom_quote',
    supportLevel: 'Tư vấn giải pháp theo số phòng/điểm lưu trú',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['nestra', 'nestra-pro', 'ntrip', 'ntrip-pro'],
    phase1Timeline: '3–6 tuần',
  },
  {
    packageId: 'PKG-V31-06',
    slug: 'property-management',
    name: 'Property Management',
    segment: 'Chủ đầu tư / Đơn vị vận hành',
    industryFocus: 'BĐS cho thuê & Căn hộ dịch vụ',
    includedProducts: ['PRD-005', 'PRD-031', 'PRD-061'],
    optionalAddons: ['Landing page từng tòa nhà', 'Chatbot trả lời lịch phòng trống'],
    scopeSummary: 'Số hóa danh sách căn hộ, tiếp nhận lịch hẹn xem phòng và lộ trình kết nối NESTRA.',
    billingCycle: 'custom_quote',
    supportLevel: 'Khảo sát nghiệp vụ & bàn giao quy trình mẫu',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['nestra', 'nestra-pro', 'vinaoffice'],
    phase1Timeline: '2–5 tuần',
  },
  {
    packageId: 'PKG-V31-07',
    slug: 'professional-office',
    name: 'Professional Office',
    segment: 'SME / Văn phòng chuyên môn',
    industryFocus: 'Luật, Kế toán, Tư vấn & Agency',
    includedProducts: ['PRD-021', 'PRD-031', 'PRD-051'],
    optionalAddons: ['Lưu trữ tài liệu phân quyền', 'Email bảo mật SPF/DKIM'],
    scopeSummary: 'Nâng cao uy tín qua website chuyên gia, email bảo mật theo tên miền và văn phòng số nội bộ.',
    billingCycle: 'custom_quote',
    supportLevel: 'Hỗ trợ bảo mật & phân quyền cơ bản',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['vinaoffice', 'imix', 'viecai'],
    phase1Timeline: '2–4 tuần',
  },
  {
    packageId: 'PKG-V31-08',
    slug: 'manufacturing',
    name: 'Manufacturing',
    segment: 'Mid-Market / Enterprise',
    industryFocus: 'Sản xuất, Nông nghiệp & Xuất khẩu',
    includedProducts: ['PRD-005', 'PRD-021', 'PRD-051'],
    optionalAddons: ['Catalog B2B song ngữ', 'Khảo sát ROAR/NEXO ERP sản xuất'],
    scopeSummary: 'Hồ sơ năng lực nhà máy chuẩn quốc tế, tiếp nhận RFQ và lộ trình số hóa chuỗi cung ứng.',
    billingCycle: 'project',
    supportLevel: 'Khảo sát tại doanh nghiệp & lập đề xuất kỹ thuật',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['roar-erp-suite', 'nexo-erp', 'vietsource'],
    phase1Timeline: '4–10 tuần (theo phạm vi ERP)',
  },
  {
    packageId: 'PKG-V31-09',
    slug: 'education',
    name: 'Education',
    segment: 'Trường học / Trung tâm đào tạo',
    industryFocus: 'Giáo dục & EdTech',
    includedProducts: ['PRD-005', 'PRD-021', 'PRD-031', 'PRD-067'],
    optionalAddons: ['Trang tuyển sinh theo mùa', 'Workflow xác nhận đăng ký học viên'],
    scopeSummary: 'Cổng thông tin tuyển sinh rõ ràng, email theo khoa/phòng và tự động hóa chăm sóc học viên.',
    billingCycle: 'custom_quote',
    supportLevel: 'Hỗ trợ mùa tuyển sinh theo lịch thỏa thuận',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['hochanh', 'vinaoffice', 'vista24'],
    phase1Timeline: '3–5 tuần',
  },
  {
    packageId: 'PKG-V31-10',
    slug: 'enterprise-transformation',
    name: 'Enterprise Transformation',
    segment: 'Enterprise',
    industryFocus: 'Tập đoàn & Doanh nghiệp đa chi nhánh',
    includedProducts: ['PRD-005', 'PRD-021', 'PRD-051', 'PRD-067', 'PRD-101'],
    optionalAddons: ['Tích hợp SSO/API riêng', 'Phân quyền đa tổ chức (Multi-Org)'],
    scopeSummary: 'Lộ trình chuyển đổi số theo từng giai đoạn, tích hợp đa nền tảng và kiểm soát bảo mật chặt chẽ.',
    billingCycle: 'project',
    supportLevel: 'Đội ngũ kiến trúc giải pháp & SLA theo hợp đồng',
    commercialPricingStatus: 'CONTACT_FOR_QUOTE',
    recommendedEcosystemSlugs: ['nexo-erp', 'roar-erp-suite', 'vinaoffice', 'socivi', 'vietsource'],
    phase1Timeline: 'Theo lộ trình khảo sát riêng',
  },
];

// Showcase Classification Center (strict distinction per Mega 11 Section 09)
export type ShowcaseClassification =
  | 'CLIENT_PROJECT'
  | 'INTERNAL_PRODUCT'
  | 'CONCEPT_DEMO'
  | 'DEVELOPMENT_PREVIEW';

export const SHOWCASE_CLASSIFICATION_META: Record<
  ShowcaseClassification,
  { label: string; badgeClass: string; description: string }
> = {
  CLIENT_PROJECT: {
    label: 'CLIENT_PROJECT',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Dự án website/nền tảng triển khai cho khách hàng thực tế.',
  },
  INTERNAL_PRODUCT: {
    label: 'INTERNAL_PRODUCT',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Sản phẩm thuộc hệ sinh thái NEXO ONE.',
  },
  CONCEPT_DEMO: {
    label: 'CONCEPT_DEMO',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Kịch bản/mẫu trình diễn minh họa năng lực (dữ liệu mẫu).',
  },
  DEVELOPMENT_PREVIEW: {
    label: 'DEVELOPMENT_PREVIEW',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    description: 'Bản xem trước đang hoàn thiện tính năng hoặc chờ nghiệm thu.',
  },
};

export const REF_PROJECT_CLASSIFICATION: Record<string, ShowcaseClassification> = {
  'REF-01': 'CLIENT_PROJECT', // Mama Care 360
  'REF-02': 'CLIENT_PROJECT', // Ginseng Corporate Website
  'REF-03': 'CLIENT_PROJECT', // CUBIC Architecture & Interior
  'REF-04': 'CLIENT_PROJECT', // AGRI GROW
  'REF-05': 'CLIENT_PROJECT', // ROAR COFFEE®
  'INT-ECO-11': 'INTERNAL_PRODUCT', // SOCIVI
};

// Service Lifecycle State Machine (aligned with My Nexo — never show ACTIVE without activation record)
export type ServiceLifecycleState =
  | 'REQUESTED'
  | 'QUOTED'
  | 'APPROVED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_CONFIRMED'
  | 'PROVISIONING_REQUESTED'
  | 'IN_PROGRESS'
  | 'ACTIVE'
  | 'RENEWAL_DUE'
  | 'EXPIRED'
  | 'SUSPENDED'
  | 'CANCELED';

export const ALLOWED_LIFECYCLE_TRANSITIONS: Record<ServiceLifecycleState, ServiceLifecycleState[]> = {
  REQUESTED: ['QUOTED', 'CANCELED'],
  QUOTED: ['APPROVED', 'CANCELED'],
  APPROVED: ['PAYMENT_PENDING', 'CANCELED'],
  PAYMENT_PENDING: ['PAYMENT_CONFIRMED', 'CANCELED'],
  PAYMENT_CONFIRMED: ['PROVISIONING_REQUESTED', 'IN_PROGRESS'],
  PROVISIONING_REQUESTED: ['IN_PROGRESS', 'CANCELED'],
  IN_PROGRESS: ['ACTIVE', 'CANCELED'],
  ACTIVE: ['RENEWAL_DUE', 'SUSPENDED', 'EXPIRED', 'CANCELED'],
  RENEWAL_DUE: ['PAYMENT_PENDING', 'EXPIRED', 'CANCELED'],
  EXPIRED: ['PAYMENT_PENDING', 'CANCELED'],
  SUSPENDED: ['ACTIVE', 'CANCELED'],
  CANCELED: [],
};

export function canDisplayServiceAsActive(
  state: string,
  hasVerifiedActivationRecord: boolean
): boolean {
  return state.toUpperCase() === 'ACTIVE' && hasVerifiedActivationRecord;
}

// Automation WF001–WF020 action classification per Mega 11 Section 14
export type AutomationActionKind =
  | 'INTERNAL_ACTION'
  | 'EXTERNAL_PROVIDER_ACTION'
  | 'MANUAL_ACTION'
  | 'SCHEDULED_ACTION';

export const WORKFLOW_ACTION_CLASSIFICATION: Record<string, { kind: AutomationActionKind; modeNote: string }> = {
  WF001: { kind: 'INTERNAL_ACTION', modeNote: 'Chạy nội bộ khi tạo Lead hợp lệ' },
  WF002: { kind: 'INTERNAL_ACTION', modeNote: 'Chấm điểm nội bộ minh bạch' },
  WF003: { kind: 'INTERNAL_ACTION', modeNote: 'Tạo task phân công cho Sales Manager' },
  WF004: { kind: 'SCHEDULED_ACTION', modeNote: 'Cần scheduler thực; chế độ manual hiện tại' },
  WF005: { kind: 'INTERNAL_ACTION', modeNote: 'Tạo task rà soát báo giá' },
  WF006: { kind: 'SCHEDULED_ACTION', modeNote: 'Cần scheduler thực; chế độ manual hiện tại' },
  WF007: { kind: 'INTERNAL_ACTION', modeNote: 'Ghi orderEvent & thông báo nội bộ' },
  WF008: { kind: 'EXTERNAL_PROVIDER_ACTION', modeNote: 'Khóa gửi email ngoài ở precommercial' },
  WF009: { kind: 'SCHEDULED_ACTION', modeNote: 'Cần scheduler thực; tạo task đối chiếu tài chính' },
  WF010: { kind: 'MANUAL_ACTION', modeNote: 'Xác minh kế toán thủ công (không xuất HĐ tự động)' },
  WF011: { kind: 'INTERNAL_ACTION', modeNote: 'Sinh checklist onboarding nội bộ' },
  WF012: { kind: 'SCHEDULED_ACTION', modeNote: 'Cần scheduler thực; nhắc gia hạn T-30' },
  WF013: { kind: 'EXTERNAL_PROVIDER_ACTION', modeNote: 'Khóa SMS/Zalo ngoài ở precommercial' },
  WF014: { kind: 'INTERNAL_ACTION', modeNote: 'Cảnh báo SLA nội bộ' },
  WF015: { kind: 'EXTERNAL_PROVIDER_ACTION', modeNote: 'Lưu yêu cầu CSAT nội bộ; khóa email ngoài' },
  WF016: { kind: 'MANUAL_ACTION', modeNote: 'AUTO_SETTLEMENT_ENABLED=false' },
  WF017: { kind: 'MANUAL_ACTION', modeNote: 'REAL_PAYOUT_ENABLED=false' },
  WF018: { kind: 'INTERNAL_ACTION', modeNote: 'Gắn cờ kiểm duyệt tự giới thiệu' },
  WF019: { kind: 'INTERNAL_ACTION', modeNote: 'Cảnh báo lỗi dữ liệu SKU/giá' },
  WF020: { kind: 'INTERNAL_ACTION', modeNote: 'Cảnh báo Dead-letter cho System Admin' },
};

// Honest V3.1 Readiness Status vocabulary (Section 21)
export type HonestReadinessStatus =
  | 'READY'
  | 'DEGRADED'
  | 'NOT_CONFIGURED'
  | 'NOT_VERIFIED'
  | 'BLOCKED'
  | 'DISABLED_BY_POLICY';
