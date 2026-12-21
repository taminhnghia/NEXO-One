/**
 * NEXO ONE V1.5 Product Master Data Taxonomy, Dynamic Attribute Schemas
 * and Draft Bundle Templates.
 * NOTE: All bundle templates are initialized strictly as 'draft' with zero
 * fabricated commercial prices. Admin must approve & publish before selling.
 */

export const BUSINESS_GROUP_TAXONOMY: ReadonlyArray<{
  code: string;
  name: string;
  slug: string;
  categoryType: ProductSchemaType;
}> = [
  { code: 'BG-01', name: 'Domain', slug: 'domain', categoryType: 'DOMAIN' },
  { code: 'BG-02', name: 'Web Hosting', slug: 'web-hosting', categoryType: 'HOSTING' },
  { code: 'BG-03', name: 'WordPress Hosting', slug: 'wordpress-hosting', categoryType: 'HOSTING' },
  { code: 'BG-04', name: 'Cloud Hosting', slug: 'cloud-hosting', categoryType: 'HOSTING' },
  { code: 'BG-05', name: 'VPS', slug: 'vps', categoryType: 'VPS_CLOUD' },
  { code: 'BG-06', name: 'Cloud Server', slug: 'cloud-server', categoryType: 'VPS_CLOUD' },
  { code: 'BG-07', name: 'Dedicated Server', slug: 'dedicated-server', categoryType: 'VPS_CLOUD' },
  { code: 'BG-08', name: 'SSL Certificate', slug: 'ssl-certificate', categoryType: 'SSL' },
  { code: 'BG-09', name: 'Business Email', slug: 'business-email', categoryType: 'EMAIL' },
  { code: 'BG-10', name: 'Cloud Storage', slug: 'cloud-storage', categoryType: 'VPS_CLOUD' },
  { code: 'BG-11', name: 'Backup Services', slug: 'backup-services', categoryType: 'VPS_CLOUD' },
  { code: 'BG-12', name: 'Website Design', slug: 'website-design', categoryType: 'WEBSITE' },
  { code: 'BG-13', name: 'E-commerce Website', slug: 'ecommerce-website', categoryType: 'WEBSITE' },
  { code: 'BG-14', name: 'Landing Page', slug: 'landing-page', categoryType: 'WEBSITE' },
  { code: 'BG-15', name: 'ERP', slug: 'erp', categoryType: 'SOFTWARE' },
  { code: 'BG-16', name: 'CRM', slug: 'crm', categoryType: 'SOFTWARE' },
  { code: 'BG-17', name: 'HRM', slug: 'hrm', categoryType: 'SOFTWARE' },
  { code: 'BG-18', name: 'Accounting', slug: 'accounting', categoryType: 'SOFTWARE' },
  { code: 'BG-19', name: 'POS', slug: 'pos', categoryType: 'SOFTWARE' },
  { code: 'BG-20', name: 'Inventory Management', slug: 'inventory-management', categoryType: 'SOFTWARE' },
  { code: 'BG-21', name: 'Digital Office', slug: 'digital-office', categoryType: 'SOFTWARE' },
  { code: 'BG-22', name: 'AI Assistant', slug: 'ai-assistant', categoryType: 'AI_AUTOMATION' },
  { code: 'BG-23', name: 'AI Automation', slug: 'ai-automation', categoryType: 'AI_AUTOMATION' },
  { code: 'BG-24', name: 'Chatbot', slug: 'chatbot', categoryType: 'AI_AUTOMATION' },
  { code: 'BG-25', name: 'Digital Marketing', slug: 'digital-marketing', categoryType: 'DIGITAL_MARKETING' },
  { code: 'BG-26', name: 'SEO', slug: 'seo', categoryType: 'DIGITAL_MARKETING' },
  { code: 'BG-27', name: 'Social Media', slug: 'social-media', categoryType: 'DIGITAL_MARKETING' },
  { code: 'BG-28', name: 'Branding', slug: 'branding', categoryType: 'DIGITAL_MARKETING' },
  { code: 'BG-29', name: 'Graphic Design', slug: 'graphic-design', categoryType: 'DIGITAL_MARKETING' },
  { code: 'BG-30', name: 'Video Production', slug: 'video-production', categoryType: 'DIGITAL_MARKETING' },
  { code: 'BG-31', name: 'Software Development', slug: 'software-development', categoryType: 'SOFTWARE' },
  { code: 'BG-32', name: 'API Integration', slug: 'api-integration', categoryType: 'SOFTWARE' },
  { code: 'BG-33', name: 'Marketplace', slug: 'marketplace', categoryType: 'SOFTWARE' },
  { code: 'BG-34', name: 'Digital Resources', slug: 'digital-resources', categoryType: 'SOFTWARE' },
  { code: 'BG-35', name: 'Consulting', slug: 'consulting', categoryType: 'SOFTWARE' },
  { code: 'BG-36', name: 'Training', slug: 'training', categoryType: 'SOFTWARE' },
  { code: 'BG-37', name: 'Maintenance', slug: 'maintenance', categoryType: 'HOSTING' },
  { code: 'BG-38', name: 'Technical Support', slug: 'technical-support', categoryType: 'HOSTING' },
];

export type ProductSchemaType =
  | 'DOMAIN'
  | 'HOSTING'
  | 'VPS_CLOUD'
  | 'EMAIL'
  | 'SSL'
  | 'SOFTWARE'
  | 'WEBSITE'
  | 'AI_AUTOMATION'
  | 'DIGITAL_MARKETING';

export type AttributeInputType = 'text' | 'number' | 'boolean' | 'select' | 'multi_select' | 'range';

export interface ProductAttributeField {
  key: string;
  label: string;
  inputType: AttributeInputType;
  unit?: string;
  required?: boolean;
  options?: string[];
}

export const PRODUCT_ATTRIBUTE_SCHEMAS: Record<ProductSchemaType, ReadonlyArray<ProductAttributeField>> = {
  DOMAIN: [
    { key: 'tld', label: 'Phần mở rộng (TLD)', inputType: 'text', required: true },
    { key: 'registrationTerm', label: 'Thời hạn đăng ký tối thiểu', inputType: 'number', unit: 'năm', required: true },
    { key: 'renewalTerm', label: 'Thời hạn gia hạn', inputType: 'number', unit: 'năm', required: true },
    { key: 'transferSupport', label: 'Hỗ trợ chuyển nhà đăng ký', inputType: 'boolean' },
    { key: 'idnSupport', label: 'Hỗ trợ tên miền tiếng Việt (IDN)', inputType: 'boolean' },
    { key: 'privacyAvailable', label: 'Ẩn thông tin WHOIS', inputType: 'boolean' },
  ],
  HOSTING: [
    { key: 'diskGb', label: 'Dung lượng lưu trữ', inputType: 'number', unit: 'GB', required: true },
    { key: 'storageType', label: 'Loại ổ cứng', inputType: 'select', options: ['SSD', 'NVMe'], required: true },
    { key: 'bandwidth', label: 'Băng thông', inputType: 'text', required: true },
    { key: 'cpu', label: 'CPU', inputType: 'text', required: true },
    { key: 'ramGb', label: 'RAM', inputType: 'number', unit: 'GB', required: true },
    { key: 'websites', label: 'Số website', inputType: 'number', required: true },
    { key: 'databases', label: 'Số database', inputType: 'number' },
    { key: 'emailAccounts', label: 'Tài khoản email', inputType: 'number' },
    { key: 'backupFrequency', label: 'Tần suất backup', inputType: 'select', options: ['Hàng ngày', 'Hàng tuần', 'Theo yêu cầu'] },
    { key: 'controlPanel', label: 'Control Panel', inputType: 'select', options: ['cPanel', 'DirectAdmin', 'Plesk', 'Custom'] },
    { key: 'serverLocation', label: 'Vị trí máy chủ', inputType: 'select', options: ['Việt Nam', 'Singapore', 'Nhật Bản', 'Mỹ'] },
  ],
  VPS_CLOUD: [
    { key: 'cpuCores', label: 'Số vCPU Cores', inputType: 'number', unit: 'vCPU', required: true },
    { key: 'ramGb', label: 'RAM', inputType: 'number', unit: 'GB', required: true },
    { key: 'storageGb', label: 'Ổ cứng SSD/NVMe', inputType: 'number', unit: 'GB', required: true },
    { key: 'os', label: 'Hệ điều hành', inputType: 'select', options: ['Ubuntu 24.04', 'AlmaLinux 9', 'Debian 12', 'Windows Server'] },
    { key: 'region', label: 'Region', inputType: 'select', options: ['VN-HCM', 'VN-HN', 'SG', 'JP'] },
    { key: 'bandwidth', label: 'Băng thông', inputType: 'text' },
    { key: 'publicIp', label: 'Số IPv4 Public', inputType: 'number' },
    { key: 'snapshot', label: 'Hỗ trợ Snapshot', inputType: 'boolean' },
    { key: 'backup', label: 'Dịch vụ Backup tự động', inputType: 'boolean' },
    { key: 'managedSupport', label: 'Quản trị hộ (Managed)', inputType: 'boolean' },
  ],
  EMAIL: [
    { key: 'mailboxes', label: 'Số hộp thư (Mailbox)', inputType: 'number', required: true },
    { key: 'storagePerMailboxGb', label: 'Dung lượng / mailbox', inputType: 'number', unit: 'GB', required: true },
    { key: 'domainCount', label: 'Số tên miền', inputType: 'number', required: true },
    { key: 'antiSpam', label: 'Lọc Spam & Bảo mật', inputType: 'boolean' },
    { key: 'calendar', label: 'Lịch & Danh bạ nhóm', inputType: 'boolean' },
    { key: 'mobileSupport', label: 'Đồng bộ di động', inputType: 'boolean' },
    { key: 'migrationService', label: 'Hỗ trợ chuyển dữ liệu', inputType: 'boolean' },
  ],
  SSL: [
    { key: 'certificateType', label: 'Loại chứng thư', inputType: 'select', options: ['Single Domain', 'Multi-Domain (SAN)', 'Wildcard'], required: true },
    { key: 'validationType', label: 'Xác thực', inputType: 'select', options: ['DV', 'OV', 'EV'], required: true },
    { key: 'wildcard', label: 'Hỗ trợ Wildcard (*.domain)', inputType: 'boolean' },
    { key: 'domainCount', label: 'Số tên miền bảo vệ', inputType: 'number' },
    { key: 'validityMonths', label: 'Thời hạn hiệu lực', inputType: 'number', unit: 'tháng' },
    { key: 'installationService', label: 'Bao gồm cài đặt', inputType: 'boolean' },
  ],
  SOFTWARE: [
    { key: 'userCount', label: 'Số người dùng', inputType: 'number', required: true },
    { key: 'companyCount', label: 'Số pháp nhân / công ty', inputType: 'number' },
    { key: 'branchCount', label: 'Số chi nhánh', inputType: 'number' },
    { key: 'moduleCount', label: 'Số phân hệ (module)', inputType: 'number' },
    { key: 'storageGb', label: 'Dung lượng dữ liệu', inputType: 'number', unit: 'GB' },
    { key: 'apiQuota', label: 'Giới hạn gọi API / tháng', inputType: 'number' },
    { key: 'supportLevel', label: 'Gói hỗ trợ', inputType: 'select', options: ['Standard', 'Priority', 'Dedicated'] },
    { key: 'implementationFee', label: 'Phí triển khai & đào tạo', inputType: 'number', unit: 'VND' },
  ],
  WEBSITE: [
    { key: 'websiteType', label: 'Loại website', inputType: 'select', options: ['Landing Page', 'Doanh nghiệp', 'Bán hàng / E-commerce', 'Portal'], required: true },
    { key: 'pageCount', label: 'Số trang thiết kế', inputType: 'number', required: true },
    { key: 'languageCount', label: 'Số ngôn ngữ', inputType: 'number' },
    { key: 'designLevel', label: 'Cấp độ thiết kế', inputType: 'select', options: ['Theo mẫu chuẩn', 'Tùy biến thương hiệu', 'Thiết kế độc quyền'] },
    { key: 'cms', label: 'Hệ quản trị CMS', inputType: 'boolean' },
    { key: 'ecommerce', label: 'Giỏ hàng & thanh toán', inputType: 'boolean' },
    { key: 'seoSetup', label: 'Cài đặt SEO nền tảng', inputType: 'boolean' },
    { key: 'deliveryDays', label: 'Thời gian bàn giao dự kiến', inputType: 'number', unit: 'ngày' },
  ],
  AI_AUTOMATION: [
    { key: 'workflowCount', label: 'Số quy trình tự động', inputType: 'number', required: true },
    { key: 'executionVolume', label: 'Lượt chạy / tháng', inputType: 'number' },
    { key: 'connectedApps', label: 'Số ứng dụng tích hợp', inputType: 'number' },
    { key: 'aiProvider', label: 'Nhà cung cấp AI', inputType: 'select', options: ['Gemini', 'Rule-based', 'Hybrid'] },
    { key: 'humanApproval', label: 'Bước phê duyệt thủ công', inputType: 'boolean' },
    { key: 'maintenance', label: 'Bảo trì & giám sát', inputType: 'boolean' },
  ],
  DIGITAL_MARKETING: [
    { key: 'channels', label: 'Kênh triển khai', inputType: 'multi_select', options: ['SEO', 'Google Ads', 'Facebook Ads', 'TikTok', 'Zalo OA', 'Content'] },
    { key: 'campaignMonths', label: 'Thời gian chiến dịch', inputType: 'number', unit: 'tháng', required: true },
    { key: 'contentVolume', label: 'Số lượng nội dung / tháng', inputType: 'number' },
    { key: 'creativeAssets', label: 'Số ấn phẩm thiết kế / tháng', inputType: 'number' },
    { key: 'managementFee', label: 'Phí quản trị (tách khỏi Ads)', inputType: 'number', unit: 'VND' },
    { key: 'reportingFrequency', label: 'Tần suất báo cáo', inputType: 'select', options: ['Hàng tuần', '2 tuần / lần', 'Hàng tháng'] },
  ],
};

export interface DraftBundleTemplate {
  code: string;
  name: string;
  targetSegment: string;
  components: string[];
  status: 'draft';
  commercialPrice: null;
  requiresApproval: true;
}

export const DRAFT_BUNDLE_TEMPLATES: ReadonlyArray<DraftBundleTemplate> = [
  {
    code: 'BND-STARTUP',
    name: 'Startup Package',
    targetSegment: 'Khởi nghiệp',
    components: ['Domain', 'Web Hosting', 'Business Email', 'Landing Page', 'Digital Office'],
    status: 'draft',
    commercialPrice: null,
    requiresApproval: true,
  },
  {
    code: 'BND-SME',
    name: 'SME Digital Package',
    targetSegment: 'Doanh nghiệp nhỏ',
    components: ['Website Design', 'Business Email', 'CRM', 'Inventory Management', 'Digital Office'],
    status: 'draft',
    commercialPrice: null,
    requiresApproval: true,
  },
  {
    code: 'BND-ECOM',
    name: 'E-Commerce Package',
    targetSegment: 'Kinh doanh trực tuyến',
    components: ['Domain', 'E-commerce Website', 'Cloud Hosting', 'Inventory Management', 'Digital Marketing'],
    status: 'draft',
    commercialPrice: null,
    requiresApproval: true,
  },
  {
    code: 'BND-ENTERPRISE',
    name: 'Enterprise Package',
    targetSegment: 'Doanh nghiệp lớn',
    components: ['ERP', 'CRM', 'HRM', 'Digital Office', 'Cloud Server', 'AI Automation'],
    status: 'draft',
    commercialPrice: null,
    requiresApproval: true,
  },
  {
    code: 'BND-AI',
    name: 'AI Business Package',
    targetSegment: 'Chuyển đổi số AI',
    components: ['AI Assistant', 'Chatbot', 'AI Automation', 'API Integration', 'Consulting'],
    status: 'draft',
    commercialPrice: null,
    requiresApproval: true,
  },
];

export const EXTENDED_TLD_LIST: ReadonlyArray<string> = [
  '.com',
  '.vn',
  '.com.vn',
  '.net',
  '.org',
  '.asia',
  '.io',
  '.ai',
  '.app',
  '.dev',
  '.tech',
  '.cloud',
  '.co',
  '.store',
  '.shop',
  '.online',
  '.site',
  '.biz',
  '.info',
  '.net.vn',
  '.org.vn',
  '.edu.vn',
  '.id.vn',
];
