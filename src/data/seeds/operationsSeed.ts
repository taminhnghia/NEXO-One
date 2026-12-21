import type {
  Commission,
  CustomerRecord,
  DigitalAsset,
  DigitalAssetType,
  DownloadEntitlement,
  Employee,
  Lead,
  LeadStage,
  MarketingCampaign,
  MarketingContent,
  NotificationItem,
  Order,
  Organization,
  Partner,
  PartnerLevel,
  PartnerType,
  PayoutRequest,
  Project,
  ProjectStage,
  ProjectTask,
  Quotation,
  Subscription,
  SupportTicket,
  TicketPriority,
  UserProfile,
  AuditLog,
} from '../../types';
import { addDaysIso } from '../../utils/format';
import { SEED_PRODUCTS } from './catalogSeed';

const NOW_ISO = new Date().toISOString();

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function daysAhead(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
}

export const SEED_ORGANIZATIONS: Organization[] = [
  {
    id: 'ORG-ROAR',
    code: 'ORG-001',
    name: 'ROAR Coffee',
    taxCode: '0300000001-DEMO',
    industry: 'Coffee & Beverage',
    size: 'sme',
    employeeCount: 45,
    branchCount: 4,
    email: 'roarcoffee@example.com',
    phone: '0900000001',
    address: 'TP. Hồ Chí Minh (Dữ liệu Demo)',
    ownerUserId: 'USR-ROAR-OWNER',
    status: 'active',
    createdAt: daysAgo(180),
    updatedAt: NOW_ISO,
    isDemo: true,
  },
  {
    id: 'ORG-ROAR-SUPPLY',
    code: 'ORG-002',
    name: 'ROAR Roastery Supply',
    taxCode: '0300000002-DEMO',
    industry: 'Distribution',
    size: 'startup',
    employeeCount: 16,
    branchCount: 1,
    email: 'roastery@example.com',
    phone: '0900000002',
    address: 'Đà Lạt, Lâm Đồng (Dữ liệu Demo)',
    ownerUserId: 'USR-ROAR-OWNER',
    status: 'active',
    createdAt: daysAgo(120),
    updatedAt: NOW_ISO,
    isDemo: true,
  },
  ...[
    ['Minh Phát Distribution', 'Distribution', 'sme', 38],
    ['Nông sản Phương Nam', 'Import & Export', 'sme', 52],
    ['Horizon Education', 'Education', 'sme', 28],
    ['Thời trang An Nhiên', 'Retail', 'startup', 14],
    ['Đại Việt Consulting', 'Professional Services', 'sme', 22],
    ['Sao Việt Logistics', 'Logistics', 'enterprise', 120],
    ['Bình Minh Resort', 'Hotel & Resort', 'sme', 64],
    ['Phòng khám An Tâm', 'Healthcare', 'sme', 30],
    ['Xây dựng Nam Long', 'Construction', 'enterprise', 95],
    ['Studio Lumi', 'Digital Agency', 'startup', 9],
    ['Hòa Phát Foods', 'Manufacturing', 'enterprise', 150],
    ['Golden Spa', 'Spa & Beauty', 'startup', 18],
    ['Việt An Travel', 'Travel & Tourism', 'sme', 24],
  ].map(([name, industry, size, count], i) => ({
    id: `ORG-${String(i + 3).padStart(2, '0')}`,
    code: `ORG-${String(i + 3).padStart(3, '0')}`,
    name: String(name),
    taxCode: `03000000${String(i + 3).padStart(2, '0')}-DEMO`,
    industry: String(industry),
    size: size as Organization['size'],
    employeeCount: Number(count),
    branchCount: 1 + (i % 4),
    email: `org${i + 3}@example.com`,
    phone: `09000000${String(i + 3).padStart(2, '0')}`,
    address: 'Việt Nam (Dữ liệu Demo)',
    ownerUserId: 'USR-ADMIN',
    status: 'active',
    createdAt: daysAgo(160 - i * 6),
    updatedAt: NOW_ISO,
    isDemo: true,
  })),
];

export const SEED_USERS: UserProfile[] = [
  { id: 'USR-VISITOR', code: 'U-00', fullName: 'Khách truy cập', email: 'visitor@example.com', phone: '', role: 'visitor', organizationIds: [], orgRoles: {}, avatarInitials: 'KH', status: 'active', createdAt: NOW_ISO, updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-PERSONAL', code: 'U-01', fullName: 'Nguyễn Minh An', email: 'minhan@example.com', phone: '0901000001', role: 'personal_customer', organizationIds: ['ORG-03'], orgRoles: { 'ORG-03': 'member' }, avatarInitials: 'MA', status: 'active', createdAt: daysAgo(90), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-ROAR-MGR', code: 'U-02', fullName: 'Trần Thu Hà', email: 'thuha.roar@example.com', phone: '0901000002', role: 'business_customer', organizationIds: ['ORG-ROAR'], orgRoles: { 'ORG-ROAR': 'marketing_manager' }, avatarInitials: 'TH', status: 'active', createdAt: daysAgo(120), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-ROAR-OWNER', code: 'U-03', fullName: 'Lê Hoàng Nam', email: 'nam.roar@example.com', phone: '0901000003', role: 'org_owner', organizationIds: ['ORG-ROAR', 'ORG-ROAR-SUPPLY'], orgRoles: { 'ORG-ROAR': 'owner', 'ORG-ROAR-SUPPLY': 'owner' }, avatarInitials: 'HN', status: 'active', createdAt: daysAgo(180), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-PARTNER-01', code: 'U-04', fullName: 'Phạm Quốc Bảo', email: 'bao.partner@example.com', phone: '0901000004', role: 'partner', organizationIds: ['ORG-12'], orgRoles: { 'ORG-12': 'owner' }, avatarInitials: 'QB', status: 'active', createdAt: daysAgo(140), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-EMP-SALES', code: 'U-05', fullName: 'Đặng Ngọc Linh', email: 'linh.sales@example.com', phone: '0901000005', role: 'sales_executive', department: 'Sales', organizationIds: [], orgRoles: {}, avatarInitials: 'NL', status: 'active', createdAt: daysAgo(200), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-EMP-PM', code: 'U-06', fullName: 'Võ Đức Huy', email: 'huy.pm@example.com', phone: '0901000006', role: 'project_manager', department: 'Delivery', organizationIds: [], orgRoles: {}, avatarInitials: 'DH', status: 'active', createdAt: daysAgo(200), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-EMP-MKT', code: 'U-07', fullName: 'Bùi Thanh Trúc', email: 'truc.mkt@example.com', phone: '0901000007', role: 'marketing_staff', department: 'Marketing', organizationIds: [], orgRoles: {}, avatarInitials: 'TT', status: 'active', createdAt: daysAgo(200), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-EMP-SUP', code: 'U-08', fullName: 'Hoàng Gia Khánh', email: 'khanh.sup@example.com', phone: '0901000008', role: 'technical_support', department: 'Support', organizationIds: [], orgRoles: {}, avatarInitials: 'GK', status: 'active', createdAt: daysAgo(200), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-EMP-FIN', code: 'U-09', fullName: 'Ngô Mai Phương', email: 'phuong.fin@example.com', phone: '0901000009', role: 'finance', department: 'Finance', organizationIds: [], orgRoles: {}, avatarInitials: 'MP', status: 'active', createdAt: daysAgo(200), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-ADMIN', code: 'U-10', fullName: 'Nguyễn Quang Minh', email: 'admin@example.com', phone: '0901000010', role: 'admin', department: 'Operations', organizationIds: ['ORG-ROAR', 'ORG-ROAR-SUPPLY'], orgRoles: { 'ORG-ROAR': 'administrator', 'ORG-ROAR-SUPPLY': 'administrator' }, avatarInitials: 'QM', status: 'active', createdAt: daysAgo(240), updatedAt: NOW_ISO, isDemo: true },
  { id: 'USR-SUPERADMIN', code: 'U-11', fullName: 'Lê Thành Đạt', email: 'superadmin@example.com', phone: '0901000011', role: 'super_admin', department: 'Executive', organizationIds: SEED_ORGANIZATIONS.map((o) => o.id), orgRoles: {}, avatarInitials: 'TD', status: 'active', createdAt: daysAgo(300), updatedAt: NOW_ISO, isDemo: true },
];

const LAST_NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Đỗ'];
const FIRST_NAMES = ['Anh', 'Bảo', 'Châu', 'Dũng', 'Giang', 'Hải', 'Khánh', 'Lan', 'Minh', 'Ngọc', 'Phong', 'Quỳnh', 'Sơn', 'Thảo', 'Uyên'];

export const SEED_EMPLOYEES: Employee[] = Array.from({ length: 15 }).map((_, i) => {
  const titles = ['CEO', 'Sales Manager', 'Sales Executive', 'Account Manager', 'Business Analyst', 'Project Manager', 'Developer', 'Designer', 'Content Creator', 'Marketing Executive', 'Technical Support', 'Finance', 'Partner Manager', 'Operations Manager', 'DevOps Engineer'];
  const depts = ['Executive', 'Sales', 'Sales', 'Account', 'Delivery', 'Delivery', 'Engineering', 'Creative', 'Marketing', 'Marketing', 'Support', 'Finance', 'Partner', 'Operations', 'Engineering'];
  const fullName = `${LAST_NAMES[i % LAST_NAMES.length]} Văn ${FIRST_NAMES[i % FIRST_NAMES.length]}`;
  return {
    id: `EMP-${String(i + 1).padStart(2, '0')}`,
    code: `EMP-${String(i + 1).padStart(3, '0')}`,
    fullName,
    email: `emp${i + 1}@example.com`,
    roleTitle: titles[i],
    department: depts[i],
    activeTasks: 2 + (i % 5),
    revenueAttributed: (i < 5 ? 18 : 6) * 1000000 + i * 2400000,
    status: 'active',
    createdAt: daysAgo(200 - i * 5),
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_CUSTOMERS: CustomerRecord[] = Array.from({ length: 30 }).map((_, i) => {
  const org = SEED_ORGANIZATIONS[i % SEED_ORGANIZATIONS.length];
  const segments: CustomerRecord['segment'][] = ['Personal', 'Startup', 'SME', 'Enterprise'];
  return {
    id: `CUS-${String(i + 1).padStart(2, '0')}`,
    code: `CUS-${String(i + 1).padStart(3, '0')}`,
    organizationId: org.id,
    fullName: i === 0 ? 'Lê Hoàng Nam' : `${LAST_NAMES[(i + 2) % LAST_NAMES.length]} ${FIRST_NAMES[(i + 4) % FIRST_NAMES.length]}`,
    companyName: i === 0 ? 'ROAR Coffee' : org.name,
    email: i === 0 ? 'nam.roar@example.com' : `customer${i + 1}@example.com`,
    phone: `0902000${String(i + 1).padStart(3, '0')}`,
    segment: i === 0 ? 'SME' : segments[i % segments.length],
    totalSpent: 0, // computed live from orders in UI
    activeServicesCount: 0,
    accountOwner: SEED_EMPLOYEES[i % 5].fullName,
    status: 'active',
    createdAt: daysAgo(150 - i * 3),
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_PARTNERS: Partner[] = Array.from({ length: 10 }).map((_, i) => {
  const types: PartnerType[] = ['Affiliate', 'Reseller', 'Agency', 'Sales Collaborator', 'Freelancer', 'Technology Partner', 'Supplier', 'White Label Partner', 'Affiliate', 'Agency'];
  const levels: PartnerLevel[] = ['Gold', 'Platinum', 'Silver', 'Registered', 'Strategic', 'Gold', 'Silver', 'Gold', 'Registered', 'Silver'];
  return {
    id: `PTR-${String(i + 1).padStart(2, '0')}`,
    code: `PTR-${String(i + 1).padStart(3, '0')}`,
    name: i === 0 ? 'Phạm Quốc Bảo (Studio Lumi)' : `Đối tác ${types[i]} ${i + 1}`,
    email: i === 0 ? 'bao.partner@example.com' : `partner${i + 1}@example.com`,
    partnerType: types[i],
    level: levels[i],
    referralCode: i === 0 ? 'NEXO-BAO' : `NEXO-P${String(i + 1).padStart(2, '0')}`,
    commissionRate: i === 0 ? 12 : 8 + (i % 5) * 2,
    totalReferrals: 6 + i * 2,
    totalRevenue: 0,
    availableBalance: 2400000 + i * 450000,
    pendingBalance: 850000 + i * 200000,
    paidBalance: 5200000 + i * 600000,
    status: 'active',
    createdAt: daysAgo(180 - i * 8),
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_LEADS: Lead[] = Array.from({ length: 50 }).map((_, i) => {
  const stages: LeadStage[] = ['New Lead', 'Contacted', 'Qualified', 'Consultation', 'Proposal', 'Negotiation', 'Won', 'Lost'];
  const interests = ['Website doanh nghiệp', 'Cloud Server', 'NEXO ERP', 'Marketing trọn gói', 'AI Chatbot', 'Business Email', 'Vận hành Shopee/TikTok', 'IT Helpdesk'];
  const sources = ['Website', 'Google Search', 'Facebook', 'Partner Referral', 'Free Tool', 'AI Advisor'];
  return {
    id: `LD-${String(i + 1).padStart(3, '0')}`,
    code: `LD-${String(i + 1).padStart(3, '0')}`,
    name: `${LAST_NAMES[i % LAST_NAMES.length]} ${FIRST_NAMES[(i * 3) % FIRST_NAMES.length]}`,
    companyName: i % 3 === 0 ? `Công ty ${FIRST_NAMES[i % FIRST_NAMES.length]} Phát` : `Thương hiệu ${i + 1}`,
    email: `lead${i + 1}@example.com`,
    phone: `0903000${String(i + 1).padStart(3, '0')}`,
    source: sources[i % sources.length],
    interest: interests[i % interests.length],
    estimatedValue: (5 + (i % 8) * 6) * 1000000,
    stage: stages[i % stages.length],
    assignedTo: SEED_EMPLOYEES[i % 5].fullName,
    notes: 'Nhu cầu triển khai trong quý tới (dữ liệu mô phỏng Demo).',
    referralPartnerId: i % 5 === 0 ? SEED_PARTNERS[0].id : undefined,
    status: 'active',
    createdAt: daysAgo(60 - (i % 50)),
    updatedAt: daysAgo(i % 10),
    isDemo: true,
  };
});

export const SEED_QUOTATIONS: Quotation[] = Array.from({ length: 30 }).map((_, i) => {
  const org = SEED_ORGANIZATIONS[i % SEED_ORGANIZATIONS.length];
  const prd = SEED_PRODUCTS[(i * 3) % SEED_PRODUCTS.length];
  const qty = 1 + (i % 3);
  const unitPrice = prd.basePrice > 0 ? prd.basePrice : 15000000;
  const setupFee = prd.setupFee;
  const subtotal = (unitPrice + setupFee) * qty;
  const discountTotal = i % 4 === 0 ? Math.round(subtotal * 0.05) : 0;
  const taxRate = 8;
  const taxAmount = Math.round(((subtotal - discountTotal) * taxRate) / 100);
  const statuses: Quotation['quoteStatus'][] = ['draft', 'sent', 'approved', 'converted', 'rejected'];
  return {
    id: `QT-${String(i + 1).padStart(3, '0')}`,
    code: `BG-2026-${String(i + 1).padStart(3, '0')}`,
    organizationId: org.id,
    customerName: org.name,
    customerEmail: org.email,
    title: `Báo giá ${prd.name}`,
    items: [
      {
        id: `QI-${i}-1`,
        productId: prd.id,
        name: prd.name,
        description: prd.shortDescription.slice(0, 80),
        quantity: qty,
        unitPrice,
        setupFee,
        billingCycle: prd.serviceType === 'PROJECT' ? 'project' : 'monthly',
        discount: discountTotal,
      },
    ],
    subtotal,
    discountTotal,
    taxRate,
    taxAmount,
    totalAmount: subtotal - discountTotal + taxAmount,
    validUntil: daysAhead(15 + (i % 30)),
    notes: 'Báo giá tham khảo trong Demo Mode. Không có giá trị pháp lý.',
    terms: 'Thanh toán 50% khi ký xác nhận, 50% sau nghiệm thu (dành cho gói dự án).',
    quoteStatus: i < 2 ? 'sent' : statuses[i % statuses.length],
    salesOwner: SEED_EMPLOYEES[i % 4].fullName,
    status: 'active',
    createdAt: daysAgo(45 - (i % 40)),
    updatedAt: daysAgo(i % 8),
    isDemo: true,
  };
});

export const SEED_ORDERS: Order[] = Array.from({ length: 60 }).map((_, i) => {
  const org = i < 8 ? SEED_ORGANIZATIONS[0] : i < 12 ? SEED_ORGANIZATIONS[1] : SEED_ORGANIZATIONS[i % SEED_ORGANIZATIONS.length];
  const cust = SEED_CUSTOMERS[i % SEED_CUSTOMERS.length];
  const prd = SEED_PRODUCTS.filter((p) => !p.requiresQuote)[i % 90] || SEED_PRODUCTS[4];
  const unitPrice = prd.basePrice || 490000;
  const setupFee = prd.setupFee;
  const lineTotal = unitPrice + setupFee;
  const taxAmount = Math.round(lineTotal * 0.08);
  const total = lineTotal + taxAmount;
  const orderStatuses: Order['orderStatus'][] = ['completed', 'completed', 'paid', 'processing', 'pending_payment', 'completed'];
  const oStatus = orderStatuses[i % orderStatuses.length];
  const pStatus = oStatus === 'pending_payment' ? 'pending' : 'paid';
  const createdDaysAgo = Math.max(1, Math.floor((i * 2.5)));
  const createdAt = daysAgo(createdDaysAgo);
  const hasPartner = i % 4 === 0;
  const partner = hasPartner ? SEED_PARTNERS[i % SEED_PARTNERS.length] : undefined;

  return {
    id: `ORD-${String(i + 1).padStart(3, '0')}`,
    code: `NXO-ORD-${String(1001 + i)}`,
    organizationId: org.id,
    customerId: cust.id,
    customerName: org.name,
    customerEmail: org.email,
    customerType: 'business',
    companyName: org.name,
    taxCode: org.taxCode,
    billingAddress: org.address,
    deploymentNotes: 'Đơn hàng mẫu tạo tự động trong Demo Seed.',
    items: [
      {
        id: `OI-${i}-1`,
        productId: prd.id,
        productCode: prd.code,
        productName: prd.name,
        serviceType: prd.serviceType,
        planName: prd.plans[0]?.name || 'Standard',
        billingCycle: prd.serviceType === 'DIGITAL_DOWNLOAD' ? 'one_time' : prd.serviceType === 'PROJECT' ? 'project' : 'monthly',
        quantity: 1,
        unitPrice,
        costPrice: prd.costPrice,
        setupFee,
        renewalPrice: prd.renewalPrice,
        selectedConfig: {},
        selectedAddonNames: [],
        lineTotal,
      },
    ],
    pricing: {
      subtotalFirstPayment: unitPrice,
      subtotalRecurring: prd.serviceType === 'PROJECT' || prd.serviceType === 'DIGITAL_DOWNLOAD' ? 0 : unitPrice,
      setupFeesTotal: setupFee,
      discountAmount: 0,
      taxRate: 8,
      taxAmount,
      totalFirstPayment: total,
      totalAnnualizedFirstYear: prd.serviceType === 'PROJECT' || prd.serviceType === 'DIGITAL_DOWNLOAD' ? total : setupFee + unitPrice * 12 + taxAmount,
      totalRenewalEstimate: prd.renewalPrice,
      adBudgetSeparated: 0,
      currency: 'VND',
      exchangeRateUsed: 1,
    },
    paymentMethod: 'demo_sim',
    paymentStatus: pStatus,
    orderStatus: oStatus,
    referralPartnerId: partner?.id,
    referralCode: partner?.referralCode,
    salesOwnerId: SEED_EMPLOYEES[i % 5].id,
    timeline: [
      { time: createdAt, label: 'Tạo đơn hàng (Demo)', actor: org.name },
      ...(pStatus === 'paid' ? [{ time: createdAt, label: 'Xác nhận thanh toán Demo', actor: 'Demo Payment Provider' }] : []),
    ],
    status: 'active',
    createdAt,
    updatedAt: createdAt,
    isDemo: true,
  };
});

export const SEED_SUBSCRIPTIONS: Subscription[] = Array.from({ length: 40 }).map((_, i) => {
  const org = i < 7 ? SEED_ORGANIZATIONS[0] : i < 11 ? SEED_ORGANIZATIONS[1] : SEED_ORGANIZATIONS[i % SEED_ORGANIZATIONS.length];
  const recurringProducts = SEED_PRODUCTS.filter(
    (p) => !p.requiresQuote && p.serviceType !== 'PROJECT' && p.serviceType !== 'DIGITAL_DOWNLOAD'
  );
  const prd = recurringProducts[i % recurringProducts.length];
  const statuses: Subscription['subStatus'][] = ['Active', 'Active', 'Active', 'Trial', 'Past Due', 'Grace Period', 'Active'];
  const subStatus = statuses[i % statuses.length];
  const expiryDays = i < 4 ? 5 + i * 6 : i % 6 === 0 ? 12 : 45 + i * 5;
  const startDate = daysAgo(90 + (i % 90));
  const nextBillingDate = daysAhead(expiryDays);

  return {
    id: `SUB-${String(i + 1).padStart(3, '0')}`,
    code: `SUB-${String(2001 + i)}`,
    organizationId: org.id,
    customerName: org.name,
    productId: prd.id,
    productCode: prd.code,
    productName: prd.name,
    serviceType: prd.serviceType,
    planName: prd.plans[i % Math.max(1, prd.plans.length)]?.name || 'Business',
    provider: 'NEXO ONE (Demo)',
    billingCycle: prd.pricingModel === 'annually' ? 'annually' : 'monthly',
    startDate,
    nextBillingDate,
    endDate: nextBillingDate,
    quantity: 1,
    userSeats: prd.serviceType === 'EMAIL_LICENSE' ? 10 : 1,
    renewalPrice: prd.renewalPrice || prd.basePrice || 290000,
    autoRenewalConsent: false,
    subStatus,
    configSummary: { datacenter: 'VN-HCM', plan: prd.plans[0]?.name || 'Standard' },
    history: [
      { date: startDate, action: 'Kích hoạt thuê bao (Demo)', detail: `Khởi tạo dịch vụ ${prd.name}`, amount: prd.basePrice },
    ],
    status: 'active',
    createdAt: startDate,
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_ASSETS: DigitalAsset[] = Array.from({ length: 40 }).map((_, i) => {
  const org = i < 8 ? SEED_ORGANIZATIONS[0] : i < 12 ? SEED_ORGANIZATIONS[1] : SEED_ORGANIZATIONS[i % SEED_ORGANIZATIONS.length];
  const types: DigitalAssetType[] = ['Domain', 'Hosting', 'Cloud', 'SSL', 'Website', 'Email', 'Software', 'License', 'Social Page', 'Advertising Account', 'Brand Asset', 'Digital Contract'];
  const assetType = types[i % types.length];
  const isExternal = i % 2 === 1;
  const expiryDays = i === 0 ? 3 : i === 1 ? 7 : i === 2 ? 14 : i === 3 ? 28 : 40 + i * 7;
  return {
    id: `AST-${String(i + 1).padStart(3, '0')}`,
    code: `AST-${String(i + 1).padStart(3, '0')}`,
    organizationId: org.id,
    name:
      i === 0
        ? 'roarcoffee.vn (Tên miền chính - DEMO)'
        : i === 1
        ? 'SSL Wildcard *.roarcoffee.vn (DEMO)'
        : i === 2
        ? 'Cloud Hosting Production (DEMO)'
        : i === 3
        ? 'Google Workspace (10 users - DEMO)'
        : `${assetType} — ${org.name} #${i + 1}`,
    assetType,
    provider: isExternal ? (i % 3 === 0 ? 'Cloudflare' : i % 3 === 1 ? 'Google' : 'Nhà cung cấp ngoài') : 'NEXO ONE',
    source: isExternal ? 'external' : 'nexo_one',
    relatedUrl: '',
    responsiblePerson: i < 8 ? 'Lê Hoàng Nam' : SEED_EMPLOYEES[i % 5].fullName,
    purchaseDate: daysAgo(240 - i * 3),
    expiryDate: daysAhead(expiryDays),
    acquisitionCost: (i % 5 + 1) * 550000,
    renewalCost: (i % 5 + 1) * 450000,
    billingCycle: i % 3 === 0 ? 'annually' : 'monthly',
    notes: 'Không lưu mật khẩu/private key tại đây. Dữ liệu minh họa Demo.',
    tags: [assetType, isExternal ? 'External' : 'NEXO ONE'],
    reminderDays: [60, 30, 15, 7, 3, 1],
    status: expiryDays <= 7 ? 'expiring_soon' : 'active',
    createdAt: daysAgo(240 - i * 3),
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_PROJECTS: Project[] = Array.from({ length: 15 }).map((_, i) => {
  const org = i < 3 ? SEED_ORGANIZATIONS[0] : SEED_ORGANIZATIONS[i % SEED_ORGANIZATIONS.length];
  const stages: ProjectStage[] = ['Design', 'Development', 'Testing', 'Customer Review', 'Acceptance', 'Deployment', 'Requirement Analysis'];
  const stage = stages[i % stages.length];
  const titles = [
    'Thiết kế Website Thương hiệu ROAR Coffee',
    'Triển khai Hệ thống Email & Bảo mật DNS',
    'Chiến dịch Ra mắt Thực đơn Mùa Đông',
    'Xây dựng Cổng đặt hàng B2B',
    'Triển khai CRM & Workflow n8n',
    'Phát triển Mobile App Loyalty',
    'Tối ưu SEO Tổng thể 6 tháng',
    'Thiết kế Bộ nhận diện Bao bì',
  ];
  return {
    id: `PRJ-${String(i + 1).padStart(3, '0')}`,
    code: `PRJ-2026-${String(i + 1).padStart(2, '0')}`,
    organizationId: org.id,
    customerName: org.name,
    name: i < 3 ? titles[i] : `${titles[i % titles.length]} (${org.name})`,
    category: i % 3 === 0 ? 'Website' : i % 3 === 1 ? 'Marketing' : 'Software',
    projectManager: 'Võ Đức Huy',
    teamMembers: ['Võ Đức Huy', 'Bùi Thanh Trúc', 'Đặng Ngọc Linh'],
    stage,
    progress: 35 + ((i * 17) % 60),
    startDate: daysAgo(45 - i * 2),
    dueDate: daysAhead(20 + i * 5),
    budget: (12 + (i % 5) * 8) * 1000000,
    scopeOfWork: 'Thiết kế giao diện, phát triển chức năng cốt lõi, kiểm thử responsive và bàn giao tài liệu hướng dẫn.',
    milestones: [
      { id: `MS-${i}-1`, title: 'Khảo sát & Chốt phạm vi công việc', dueDate: daysAgo(25), done: true },
      { id: `MS-${i}-2`, title: 'Thiết kế giao diện & Khách duyệt', dueDate: daysAgo(5), done: i % 2 === 0 },
      { id: `MS-${i}-3`, title: 'Kiểm thử, Nghiệm thu & Bàn giao', dueDate: daysAhead(20), done: false },
    ],
    approvals: [
      { id: `AP-${i}-1`, version: 'v1.0', title: 'Bản thiết kế trang chủ & cấu trúc sitemap', status: i === 0 ? 'pending' : 'approved', reviewer: i === 0 ? undefined : org.name, reviewedAt: i === 0 ? undefined : daysAgo(4) },
    ],
    comments: [
      { id: `CM-${i}-1`, author: 'Võ Đức Huy', text: 'Đã cập nhật bản xem trước mới nhất, mời anh/chị phản hồi trong mục duyệt thiết kế.', createdAt: daysAgo(2) },
    ],
    status: 'active',
    createdAt: daysAgo(45 - i * 2),
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_TASKS: ProjectTask[] = Array.from({ length: 50 }).map((_, i) => {
  const prj = SEED_PROJECTS[i % SEED_PROJECTS.length];
  const cols: ProjectTask['column'][] = ['todo', 'in_progress', 'review', 'done'];
  const priorities: ProjectTask['priority'][] = ['low', 'normal', 'high', 'urgent'];
  const taskTitles = [
    'Phỏng vấn yêu cầu nghiệp vụ',
    'Thiết kế Wireframe & UX Flow',
    'Xây dựng giao diện Responsive',
    'Cấu hình DNS & chứng chỉ SSL',
    'Nhập dữ liệu danh mục mẫu',
    'Kiểm thử biểu mẫu & validation',
    'Lập kế hoạch nội dung tháng',
    'Chuẩn bị biên bản nghiệm thu',
  ];
  return {
    id: `TSK-${String(i + 1).padStart(3, '0')}`,
    code: `TSK-${String(i + 1).padStart(3, '0')}`,
    projectId: prj.id,
    organizationId: prj.organizationId,
    title: `${taskTitles[i % taskTitles.length]} #${i + 1}`,
    assignee: SEED_EMPLOYEES[(i + 2) % 8].fullName,
    priority: priorities[i % priorities.length],
    dueDate: daysAhead((i % 21) - 3),
    column: cols[i % cols.length],
    hoursLogged: 2 + (i % 10),
    status: 'active',
    createdAt: daysAgo(20),
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_TICKETS: SupportTicket[] = Array.from({ length: 20 }).map((_, i) => {
  const org = i < 4 ? SEED_ORGANIZATIONS[0] : SEED_ORGANIZATIONS[i % SEED_ORGANIZATIONS.length];
  const depts: SupportTicket['department'][] = ['Technical', 'Billing', 'Sales', 'Marketing', 'Project'];
  const priorities: TicketPriority[] = ['Normal', 'High', 'Low', 'Urgent', 'Normal'];
  const statuses: SupportTicket['ticketStatus'][] = ['Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Assigned'];
  const subjects = [
    'Hỗ trợ cấu hình bản ghi SPF/DKIM cho email tên miền',
    'Yêu cầu gia hạn gói Business Hosting NVMe',
    'Chỉnh sửa nội dung bài viết tháng 12',
    'Hỏi về cách xuất báo giá PDF có watermark DEMO',
    'Đề xuất nâng cấp dung lượng Cloud Server',
  ];
  const createdAt = daysAgo(15 - (i % 12));
  const slaHours = priorities[i % priorities.length] === 'Urgent' ? 4 : 12;
  return {
    id: `TKT-${String(i + 1).padStart(3, '0')}`,
    code: `TK-${String(5001 + i)}`,
    organizationId: org.id,
    customerName: org.name,
    customerEmail: org.email,
    relatedService: i % 2 === 0 ? 'Business Hosting NVMe' : 'Website Doanh nghiệp',
    department: depts[i % depts.length],
    category: depts[i % depts.length],
    subject: subjects[i % subjects.length],
    description: 'Khách hàng gửi yêu cầu hỗ trợ minh họa (Demo Mode) để kiểm thử luồng SLA, phản hồi và ghi chú nội bộ.',
    priority: priorities[i % priorities.length],
    assignedAgent: 'Hoàng Gia Khánh',
    slaHours,
    slaDeadline: addDaysIso(createdAt, slaHours / 24 + 1),
    ticketStatus: statuses[i % statuses.length],
    rating: statuses[i % statuses.length] === 'Resolved' ? 5 : undefined,
    messages: [
      { id: `TM-${i}-1`, author: org.name, role: 'customer', body: 'Nhờ đội ngũ NEXO ONE kiểm tra giúp yêu cầu này.', isInternalNote: false, createdAt },
      { id: `TM-${i}-2`, author: 'Hoàng Gia Khánh', role: 'staff', body: 'Ghi chú nội bộ: đã tiếp nhận kiểm tra cấu hình demo.', isInternalNote: true, createdAt: NOW_ISO },
      { id: `TM-${i}-3`, author: 'Hoàng Gia Khánh', role: 'staff', body: 'Chào anh/chị, chúng tôi đã tiếp nhận yêu cầu và đang xử lý theo SLA.', isInternalNote: false, createdAt: NOW_ISO },
    ],
    status: 'active',
    createdAt,
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_CAMPAIGNS: MarketingCampaign[] = [
  { id: 'CMP-01', code: 'CMP-ROAR-01', organizationId: 'ORG-ROAR', name: 'Ra mắt Dòng Cà phê Rang Mộc Mùa Đông', channel: 'Facebook + TikTok', startDate: daysAgo(20), endDate: daysAhead(40), adBudget: 30000000, mediaSpend: 18500000, serviceFee: 12900000, leads: 245, clicks: 8420, impressions: 185000, conversions: 64, revenue: 92000000, objective: 'Tăng nhận diện & đặt hàng online (DEMO)', status: 'active', createdAt: daysAgo(20), updatedAt: NOW_ISO, isDemo: true },
  { id: 'CMP-02', code: 'CMP-ROAR-02', organizationId: 'ORG-ROAR', name: 'Chăm sóc Khách hàng Thân thiết Cuối năm', channel: 'Zalo OA + Email', startDate: daysAgo(15), endDate: daysAhead(30), adBudget: 8000000, mediaSpend: 4200000, serviceFee: 4500000, leads: 92, clicks: 2150, impressions: 42000, conversions: 38, revenue: 46500000, objective: 'Tăng tỷ lệ quay lại (DEMO)', status: 'active', createdAt: daysAgo(15), updatedAt: NOW_ISO, isDemo: true },
  { id: 'CMP-03', code: 'CMP-ROAR-03', organizationId: 'ORG-ROAR-SUPPLY', name: 'Tìm kiếm Đại lý Cà phê Hạt B2B', channel: 'Google Search + LinkedIn', startDate: daysAgo(30), endDate: daysAhead(60), adBudget: 25000000, mediaSpend: 12000000, serviceFee: 8900000, leads: 48, clicks: 1980, impressions: 64000, conversions: 11, revenue: 115000000, objective: 'Lead B2B chất lượng (DEMO)', status: 'active', createdAt: daysAgo(30), updatedAt: NOW_ISO, isDemo: true },
  { id: 'CMP-04', code: 'CMP-04', organizationId: 'ORG-03', name: 'Chiến dịch SEO & Content Minh Phát', channel: 'Website + Blog', startDate: daysAgo(40), endDate: daysAhead(90), adBudget: 0, mediaSpend: 0, serviceFee: 8900000, leads: 62, clicks: 4100, impressions: 95000, conversions: 14, revenue: 64000000, objective: 'Organic traffic bền vững (DEMO)', status: 'active', createdAt: daysAgo(40), updatedAt: NOW_ISO, isDemo: true },
  { id: 'CMP-05', code: 'CMP-05', organizationId: 'ORG-05', name: 'Tuyển sinh Khóa học Quý I - Horizon', channel: 'Facebook + Google Ads', startDate: daysAgo(10), endDate: daysAhead(50), adBudget: 40000000, mediaSpend: 16000000, serviceFee: 9900000, leads: 184, clicks: 5900, impressions: 142000, conversions: 42, revenue: 126000000, objective: 'Tối ưu CPL tuyển sinh (DEMO)', status: 'active', createdAt: daysAgo(10), updatedAt: NOW_ISO, isDemo: true },
];

export const SEED_CONTENTS: MarketingContent[] = Array.from({ length: 30 }).map((_, i) => {
  const cmp = SEED_CAMPAIGNS[i % SEED_CAMPAIGNS.length];
  const channels: MarketingContent['channel'][] = ['Facebook', 'TikTok', 'Instagram', 'YouTube', 'Zalo', 'Blog'];
  const types: MarketingContent['contentType'][] = ['Post', 'Carousel', 'Short Video', 'Article', 'Ad Creative'];
  const statuses: MarketingContent['approvalStatus'][] = ['Customer Review', 'Approved', 'Draft', 'Revision', 'Scheduled', 'Published', 'Internal Review'];
  const st = i < 3 ? 'Customer Review' : statuses[i % statuses.length];
  return {
    id: `CNT-${String(i + 1).padStart(3, '0')}`,
    code: `CT-${String(i + 1).padStart(3, '0')}`,
    organizationId: cmp.organizationId,
    campaignId: cmp.id,
    channel: channels[i % channels.length],
    contentType: types[i % types.length],
    title: `Nội dung #${i + 1}: ${cmp.name.slice(0, 28)} (${channels[i % channels.length]})`,
    caption: 'Bản nháp nội dung truyền thông minh họa. Khách hàng có thể xem, phê duyệt trực tiếp hoặc yêu cầu chỉnh sửa phiên bản ngay trong portal.',
    hashtags: '#NEXOONE #ROARCoffee #DemoContent',
    publishingDate: daysAhead((i % 25) - 2),
    assignedStaff: 'Bùi Thanh Trúc',
    approvalStatus: st,
    version: st === 'Revision' ? 2 : 1,
    revisionHistory: [
      { version: 1, author: 'Bùi Thanh Trúc', note: 'Khởi tạo bản thảo đầu tiên (Demo)', createdAt: daysAgo(3) },
    ],
    status: 'active',
    createdAt: daysAgo(5),
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_COMMISSIONS: Commission[] = SEED_ORDERS.filter(
  (o) => o.referralPartnerId && o.paymentStatus === 'paid'
).map((o, i) => {
  const partner = SEED_PARTNERS.find((p) => p.id === o.referralPartnerId) || SEED_PARTNERS[0];
  const amount = Math.round(((o.pricing.subtotalFirstPayment + o.pricing.setupFeesTotal) * partner.commissionRate) / 100);
  const statuses: Commission['commissionStatus'][] = ['Pending', 'Approved', 'Available', 'Paid'];
  return {
    id: `COM-${String(i + 1).padStart(3, '0')}`,
    code: `COM-${String(3001 + i)}`,
    partnerId: partner.id,
    partnerName: partner.name,
    orderId: o.id,
    orderCode: o.code,
    orderAmount: o.pricing.subtotalFirstPayment + o.pricing.setupFeesTotal,
    rate: partner.commissionRate,
    commissionAmount: amount,
    commissionType: 'first_purchase',
    commissionStatus: statuses[i % statuses.length],
    ruleKey: `${o.id}:${partner.id}:first_purchase`,
    status: 'active',
    createdAt: o.createdAt,
    updatedAt: NOW_ISO,
    isDemo: true,
  };
});

export const SEED_PAYOUT_REQUESTS: PayoutRequest[] = [
  { id: 'PAY-01', code: 'DOISOAT-001', partnerId: 'PTR-01', partnerName: SEED_PARTNERS[0].name, amount: 1500000, bankInfo: 'Ngân hàng Demo - ****1234', payoutStatus: 'pending', note: 'Đề nghị đối soát hoa hồng tháng 12 (Demo)', status: 'active', createdAt: daysAgo(2), updatedAt: daysAgo(2), isDemo: true },
  { id: 'PAY-02', code: 'DOISOAT-002', partnerId: 'PTR-02', partnerName: SEED_PARTNERS[1].name, amount: 2800000, bankInfo: 'Ngân hàng Demo - ****5678', payoutStatus: 'paid', note: 'Đã hoàn tất đối soát (Demo)', status: 'active', createdAt: daysAgo(15), updatedAt: daysAgo(10), isDemo: true },
];

export const SEED_DOWNLOADS: DownloadEntitlement[] = [
  {
    id: 'DL-01',
    code: 'DL-001',
    organizationId: 'ORG-ROAR',
    orderId: SEED_ORDERS[0].id,
    productId: 'PRD-113',
    productName: 'Bộ Biểu mẫu Excel Quản trị Tài chính SME',
    fileName: 'nexo-sme-finance-excel-sample.txt',
    fileFormat: 'XLSX / PDF (bản mẫu Demo)',
    fileSize: '4.2 MB',
    licenseKey: 'NXO-DEMO-FIN-2026-ROAR',
    version: '1.2.0',
    downloadsUsed: 1,
    downloadLimit: 5,
    status: 'active',
    createdAt: daysAgo(12),
    updatedAt: NOW_ISO,
    isDemo: true,
  },
];

export const SEED_NOTIFICATIONS: NotificationItem[] = [
  { id: 'NTF-01', code: 'NTF-01', organizationId: 'ORG-ROAR', targetRole: 'all', channel: 'in_app', event: 'service_expiring', title: 'Tài sản số sắp hết hạn (Demo)', message: 'Tên miền roarcoffee.vn sẽ hết hạn trong 3 ngày nữa. Vui lòng kiểm tra lịch gia hạn.', isRead: false, link: '/account/assets', status: 'active', createdAt: daysAgo(0), updatedAt: NOW_ISO, isDemo: true },
  { id: 'NTF-02', code: 'NTF-02', organizationId: 'ORG-ROAR', targetRole: 'all', channel: 'in_app', event: 'content_approval', title: 'Có nội dung Marketing chờ duyệt', message: '3 nội dung trong chiến dịch mùa đông đang chờ phản hồi phê duyệt.', isRead: false, link: '/account/marketing', status: 'active', createdAt: daysAgo(1), updatedAt: NOW_ISO, isDemo: true },
  { id: 'NTF-03', code: 'NTF-03', targetRole: 'all', channel: 'email_simulated', event: 'demo_mode', title: 'Chào mừng đến với NEXO ONE V1.0', message: 'Ứng dụng đang chạy ở Demo Mode cục bộ. Chuyển đổi vai trò ở góc phải dưới để trải nghiệm 7 phân hệ.', isRead: false, link: '/support', status: 'active', createdAt: daysAgo(2), updatedAt: NOW_ISO, isDemo: true },
];

export const SEED_AUDIT_LOGS: AuditLog[] = [
  { id: 'AUD-01', code: 'AUD-001', actor: 'System Seed', actorRole: 'system', action: 'INITIAL_SEED', entityType: 'database', entityId: 'nexo_one_db_v1', detail: 'Khởi tạo dữ liệu mẫu NEXO ONE V1.0 (schema v1).', status: 'active', createdAt: NOW_ISO, updatedAt: NOW_ISO, isDemo: true },
];
