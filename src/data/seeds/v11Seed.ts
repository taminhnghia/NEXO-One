import { DELIVERY_ROLE_NAMES } from '../../config/partnerMeta';
import { DEFAULT_MATCHING_WEIGHTS } from '../../services/partnerMatchingService';
import { addDaysIso, addMonthsIso, slugify } from '../../utils/format';
import type {
  AgencyTeamMember,
  CommissionRule,
  JobProposal,
  LeadDispute,
  PartnerApplication,
  PartnerCourse,
  PartnerEnrollment,
  PartnerLeadRegistration,
  PartnerLedgerEntry,
  PartnerLevelV11,
  PartnerProfile,
  PartnerStore,
  PartnerTypeCode,
  PaymentMilestoneItem,
  ProfessionalSkill,
  ProjectCostItem,
  PurchaseOrder,
  ReferralLink,
  RenewalOrder,
  SalesMaterial,
  ServiceJob,
  Supplier,
  V11DatabaseExtension,
  WorkOrder,
} from '../../types/v11';
import type { Order, Partner, Project, Subscription } from '../../types';

const BASE_ISO = '2026-12-20T09:00:00.000Z';

const PROVINCES = ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Bình Dương', 'Hải Phòng', 'Nha Trang', 'Đồng Nai'];
const SURNAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Đỗ'];
const MIDDLES = ['Minh', 'Hoàng', 'Thanh', 'Quốc', 'Anh', 'Thu', 'Ngọc', 'Gia', 'Đức', 'Phương'];
const GIVEN = ['An', 'Bảo', 'Chi', 'Dũng', 'Hà', 'Hùng', 'Khánh', 'Linh', 'Nam', 'Phúc', 'Quân', 'Trang', 'Tuấn', 'Vy'];

export function buildV11Extension(ctx: {
  partners: Partner[];
  orders: Order[];
  projects: Project[];
  subscriptions: Subscription[];
  productIds: string[];
}): V11DatabaseExtension {
  // 1. 30 Professional Skills
  const professionalSkills: ProfessionalSkill[] = DELIVERY_ROLE_NAMES.map((name, i) => ({
    id: `SKL-${String(i + 1).padStart(2, '0')}`,
    code: `SK-${String(i + 1).padStart(2, '0')}`,
    name,
    group: i < 4 ? 'Engineering' : i < 7 ? 'Design & Brand' : i < 13 ? 'Growth & Marketing' : i < 17 ? 'Media' : i < 21 ? 'AI & ERP' : i < 26 ? 'Tech & Ops' : 'Enablement',
    description: `Chuyên môn ${name} trong mạng lưới triển khai NEXO ONE.`,
  }));

  // 2. 60 Partner Profiles (15 Affiliate, 15 Sales Collaborator, 5 Reseller, 5 Agency, 15 Freelancer, 5 Supplier)
  const partnerProfiles: PartnerProfile[] = [];
  const levels: PartnerLevelV11[] = ['Registered', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Strategic'];

  for (let i = 0; i < 60; i++) {
    const num = String(i + 1).padStart(3, '0');
    const surname = SURNAMES[i % SURNAMES.length];
    const middle = MIDDLES[(i * 3) % MIDDLES.length];
    const given = GIVEN[(i * 5) % GIVEN.length];
    const fullName = `${surname} ${middle} ${given}`;

    let partnerTypes: PartnerTypeCode[] = ['PT01'];
    let entityType: PartnerProfile['entityType'] = 'Individual';
    let displayName = fullName;
    let legalName = fullName;

    if (i < 15) {
      partnerTypes = i % 3 === 0 ? ['PT01', 'PT02'] : ['PT01'];
      displayName = `${fullName} Affiliate`;
    } else if (i < 30) {
      partnerTypes = i % 4 === 0 ? ['PT03', 'PT04', 'PT01'] : ['PT03'];
      displayName = `${fullName} — CTV Kinh doanh`;
    } else if (i < 35) {
      partnerTypes = i === 30 ? ['PT05', 'PT12', 'PT01'] : ['PT05'];
      entityType = 'Company';
      displayName = `Đại lý Giải pháp ${given}Tech ${i - 29}`;
      legalName = `Công ty TNHH Giải pháp Số ${given}Tech ${i - 29}`;
    } else if (i < 40) {
      partnerTypes = ['PT06', 'PT10', 'PT03']; // Multi-role agency!
      entityType = 'Agency';
      displayName = `${given} Digital Agency ${i - 34}`;
      legalName = `Công ty CP Truyền thông & Công nghệ ${given} ${i - 34}`;
    } else if (i < 55) {
      partnerTypes = i === 40 ? ['PT07', 'PT03', 'PT01'] : ['PT07', 'PT10']; // Multi-role freelancer (Flow 11)
      entityType = 'Independent Professional';
      const roleName = DELIVERY_ROLE_NAMES[i % DELIVERY_ROLE_NAMES.length];
      displayName = `${fullName} (${roleName})`;
    } else {
      partnerTypes = ['PT11', 'PT09'];
      entityType = 'Company';
      displayName = `Nhà cung cấp Hạ tầng ${given}Cloud ${i - 54}`;
      legalName = `Công ty TNHH Hạ tầng Số ${given}Cloud ${i - 54}`;
    }

    const legacyPartner = ctx.partners[i % ctx.partners.length];
    const refCode = i === 0 && legacyPartner ? legacyPartner.referralCode : `NXO-P${num}`;
    const skillSlice = [
      DELIVERY_ROLE_NAMES[i % DELIVERY_ROLE_NAMES.length],
      DELIVERY_ROLE_NAMES[(i + 5) % DELIVERY_ROLE_NAMES.length],
      DELIVERY_ROLE_NAMES[(i + 11) % DELIVERY_ROLE_NAMES.length],
    ];
    const pendingBal = i === 0 ? 4500000 : (i % 5) * 1200000;
    const availBal = i === 0 ? 10000000 : (i % 7) * 2000000 + 1500000;
    const paidBal = (i % 6) * 3500000;

    partnerProfiles.push({
      id: `PP-${num}`,
      code: `PTN-${num}`,
      slug: slugify(`${displayName}-${num}`),
      displayName,
      legalName,
      entityType,
      partnerTypes,
      representative: fullName,
      email: `partner${num}@example.com`,
      phone: `090${String(1000000 + i * 1379).slice(0, 7)}`,
      country: 'Việt Nam',
      province: PROVINCES[i % PROVINCES.length],
      district: `Quận ${(i % 10) + 1}`,
      serviceArea: i % 3 === 0 ? 'Toàn quốc / Remote' : PROVINCES[i % PROVINCES.length],
      languages: i % 2 === 0 ? ['Tiếng Việt', 'English'] : ['Tiếng Việt'],
      intro: `Đối tác ${entityType.toLowerCase()} trong mạng lưới NEXO ONE (hồ sơ Demo) chuyên về ${skillSlice.join(', ')}.`,
      experienceYears: 2 + (i % 9),
      skills: skillSlice,
      industries: ['F&B', 'Bán lẻ', 'SME', i % 2 === 0 ? 'Giáo dục' : 'Dịch vụ'],
      serviceCategories: ['Website & Web App', 'Marketing số', 'Hạ tầng & Cloud'],
      salesCategories: ['Domain', 'Hosting', 'Cloud & VPS', 'Website', 'NEXO ERP'],
      portfolioItems: [
        { title: `Dự án mẫu số hóa ${num}-A`, summary: 'Triển khai giải pháp đồng bộ cho doanh nghiệp SME (Demo).', year: '2026' },
        { title: `Chiến dịch / Hệ thống ${num}-B`, summary: 'Tối ưu chuyển đổi và vận hành quy trình chuẩn (Demo).', year: '2025' },
      ],
      certifications: [
        { name: 'Chứng nhận Đào tạo Nội bộ NEXO ONE (Demo)', issuer: 'NEXO Academy', verifiedDemo: i % 2 === 0 },
      ],
      availability: i % 4 === 0 ? 'busy' : 'available',
      workMode: i % 3 === 0 ? 'hybrid' : i % 2 === 0 ? 'remote' : 'onsite',
      capacityPerMonth: 2 + (i % 5),
      currentWorkload: i % 3,
      hourlyRate: 250000 + (i % 5) * 100000,
      dailyRate: 1800000 + (i % 5) * 500000,
      projectRateFrom: 5000000 + (i % 6) * 4000000,
      deliveryTimeDays: 7 + (i % 15),
      accountManager: i % 2 === 0 ? 'Đặng Ngọc Linh' : 'Nguyễn Quang Minh',
      level: i === 0 ? 'Gold' : levels[i % levels.length],
      approvalStatus: 'approved',
      verificationStatus: i % 2 === 0 ? 'demo_verified' : 'unverified',
      visibility: i >= 55 ? 'internal_delivery' : i % 9 === 0 ? 'private' : 'public',
      rating: Number((4.3 + (i % 7) * 0.1).toFixed(1)),
      onTimeRate: 88 + (i % 12),
      revisionRate: 5 + (i % 10),
      completedProjects: 3 + (i % 24),
      referralCode: refCode,
      commissionRate: i < 15 ? 15 : i < 30 ? 12 : i < 35 ? 20 : 10,
      joinDate: addDaysIso(BASE_ISO, -(40 + i * 3)),
      pendingBalance: pendingBal,
      availableBalance: availBal,
      reservedBalance: 0,
      paidBalance: paidBal,
      reversedBalance: 0,
      adjustmentBalance: 0,
      linkedUserId: i === 0 ? 'USR-PARTNER-01' : undefined,
      linkedPartnerId: i < ctx.partners.length ? ctx.partners[i].id : undefined,
      brandColor: i % 2 === 0 ? '#155EEF' : '#081B33',
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -(40 + i * 3)),
      updatedAt: BASE_ISO,
      isDemo: true,
    });
  }

  // 3. 10 Partner Applications
  const appStatuses: PartnerApplication['applicationStatus'][] = [
    'Submitted', 'Under Review', 'Additional Information Required', 'Interview',
    'Submitted', 'Approved', 'Under Review', 'Rejected', 'Submitted', 'Draft',
  ];
  const partnerApplications: PartnerApplication[] = Array.from({ length: 10 }).map((_, i) => ({
    id: `APP-${String(i + 1).padStart(3, '0')}`,
    code: `HS-DT-${String(i + 1).padStart(3, '0')}`,
    applicantName: `${SURNAMES[(i + 2) % SURNAMES.length]} ${GIVEN[(i + 4) % GIVEN.length]}`,
    legalName: i % 2 === 0 ? `Công ty TNHH Đối tác Mẫu ${i + 1}` : `${SURNAMES[(i + 2) % SURNAMES.length]} ${GIVEN[(i + 4) % GIVEN.length]}`,
    entityType: i % 2 === 0 ? 'Company' : 'Individual',
    email: `applicant${i + 1}@example.com`,
    phone: `09120000${String(i + 10)}`,
    province: PROVINCES[i % PROVINCES.length],
    requestedTypes: i % 3 === 0 ? ['PT03', 'PT01'] : i % 3 === 1 ? ['PT07', 'PT10'] : ['PT05', 'PT06'],
    approvedTypes: appStatuses[i] === 'Approved' ? ['PT03'] : [],
    industries: ['F&B', 'Bán lẻ'],
    salesCategories: ['Hosting', 'Website'],
    serviceCategories: ['Website Developer', 'SEO Specialist'],
    skills: [DELIVERY_ROLE_NAMES[i], DELIVERY_ROLE_NAMES[i + 4]],
    portfolioSummary: 'Đã triển khai 8+ dự án SME tương tự trong 3 năm (dữ liệu Demo).',
    experienceYears: 2 + (i % 6),
    acceptedTerms: true,
    applicationStatus: appStatuses[i],
    reviewerName: 'Nguyễn Quang Minh',
    internalNote: 'Hồ sơ mô phỏng phục vụ thẩm định V1.1.',
    status: 'active',
    createdAt: addDaysIso(BASE_ISO, -(i + 2)),
    updatedAt: BASE_ISO,
    isDemo: true,
  }));

  // 4. 10 Partner Mini Stores
  const partnerStores: PartnerStore[] = partnerProfiles.slice(0, 10).map((p, i) => ({
    id: `PST-${String(i + 1).padStart(3, '0')}`,
    code: `STORE-${String(i + 1).padStart(3, '0')}`,
    partnerId: p.id,
    slug: i === 0 ? 'nexo-partner-demo' : `store-${String(i + 1).padStart(2, '0')}`,
    title: `Gian hàng Giải pháp Số — ${p.displayName}`,
    tagline: 'Tư vấn giải pháp Website, Hosting, Cloud & Tự động hóa phù hợp SME.',
    about: `Chào mừng bạn đến với cửa hàng đối tác NEXO ONE của ${p.displayName}. Tất cả đơn hàng được tiếp nhận trực tiếp trên hệ thống NEXO ONE (Demo Mode).`,
    brandColor: i % 2 === 0 ? '#155EEF' : '#081B33',
    contactEmail: p.email,
    contactPhone: p.phone,
    featuredProductIds: ctx.productIds.slice(i * 4, i * 4 + 6),
    allowedCategoryIds: ['CAT-01', 'CAT-02', 'CAT-03', 'CAT-05'],
    published: i < 8,
    visits: 180 + i * 75,
    leadsCount: 12 + i * 4,
    ordersCount: 4 + i,
    revenue: 18500000 + i * 9200000,
    status: 'active',
    createdAt: addDaysIso(BASE_ISO, -30),
    updatedAt: BASE_ISO,
    isDemo: true,
  }));

  // 5. 30 Referral Links
  const referralLinks: ReferralLink[] = Array.from({ length: 30 }).map((_, i) => {
    const p = partnerProfiles[i % 20];
    return {
      id: `RL-${String(i + 1).padStart(3, '0')}`,
      code: `REF-${String(i + 1).padStart(3, '0')}`,
      partnerId: p.id,
      partnerName: p.displayName,
      referralCode: p.referralCode,
      campaignName: `Chiến dịch ${['Hosting SME', 'Website Tết', 'VinaOffice', 'NEXO ERP', 'Combo Startup'][i % 5]} #${i + 1}`,
      targetPath: ['/services', '/pricing', '/marketplace', '/solutions'][i % 4],
      attributionRule: i % 3 === 0 ? 'approved_deal_registration' : 'last_eligible_click',
      attributionWindowDays: [30, 60, 90][i % 3],
      clicks: 90 + i * 21,
      uniqueClicks: 65 + i * 15,
      leadsCount: 4 + (i % 9),
      ordersCount: 1 + (i % 4),
      paidOrdersCount: 1 + (i % 3),
      revenue: (1 + (i % 3)) * 12500000,
      commissionTotal: (1 + (i % 3)) * 1250000,
      refundsTotal: 0,
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -(i + 5)),
      updatedAt: BASE_ISO,
      isDemo: true,
    };
  });

  // 6. 50 Partner Leads
  const partnerLeadRegistrations: PartnerLeadRegistration[] = Array.from({ length: 50 }).map((_, i) => {
    const p = partnerProfiles[i % 25];
    const regStatuses: PartnerLeadRegistration['registrationStatus'][] = [
      'pending', 'approved', 'approved', 'won', 'duplicate_flagged', 'disputed',
    ];
    return {
      id: `PLD-${String(i + 1).padStart(3, '0')}`,
      code: `PL-${String(i + 1).padStart(3, '0')}`,
      partnerId: p.id,
      partnerName: p.displayName,
      salesModel: i % 2 === 0 ? 'referral_nexo_closes' : 'direct_sales',
      customerType: i % 4 === 0 ? 'personal' : 'business',
      customerName: `Khách hàng Tiềm năng ${i + 1}`,
      companyName: `Công ty Demo ${String.fromCharCode(65 + (i % 26))}${i + 1}`,
      contactPerson: `${SURNAMES[i % SURNAMES.length]} ${GIVEN[i % GIVEN.length]}`,
      email: `lead.partner${i + 1}@example.com`,
      phone: `0987${String(100000 + i * 71)}`,
      taxId: i % 4 === 0 ? undefined : `0315000${String(100 + i)}`,
      website: `demo-client-${i + 1}.example.com`,
      interestedServices: [['Website', 'Hosting'], ['NEXO ERP'], ['Marketing', 'Branding'], ['Cloud & VPS']][i % 4],
      estimatedBudget: 10000000 + (i % 8) * 7500000,
      expectedCloseDate: addDaysIso(BASE_ISO, 15 + (i % 45)),
      customerConsent: true,
      protectionDays: [30, 60, 90][i % 3],
      protectionUntil: addDaysIso(BASE_ISO, [30, 60, 90][i % 3]),
      registrationStatus: regStatuses[i % regStatuses.length],
      notes: 'Đăng ký bảo vệ khách hàng (Demo).',
      assignedSales: i % 2 === 0 ? 'Đặng Ngọc Linh' : 'Phạm Quốc Huy',
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -(i % 25)),
      updatedAt: BASE_ISO,
      isDemo: true,
    };
  });

  const leadDisputes: LeadDispute[] = [
    {
      id: 'LDP-001',
      code: 'DISP-001',
      leadRegistrationId: 'PLD-006',
      leadCode: 'PL-006',
      challengerPartnerId: 'PP-016',
      challengerPartnerName: partnerProfiles[15].displayName,
      reason: 'Đã trao đổi tư vấn qua Zalo trước đó 4 ngày.',
      evidenceNote: 'Ảnh chụp tin nhắn mẫu (Demo, không chứa dữ liệu thật).',
      disputeStatus: 'open',
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -2),
      updatedAt: BASE_ISO,
      isDemo: true,
    },
  ];

  // 7. Demo Commission Rules (exact spec Section 17)
  const ruleDefs: [string, string, number, number, string][] = [
    ['Domain', 'domain', 5, 3, 'New 5% · Renewal 3%'],
    ['Hosting', 'hosting', 20, 10, 'New 20% · Renewal 10%'],
    ['Cloud & VPS', 'cloud', 15, 8, 'New 15% · Renewal 8%'],
    ['Email', 'email', 10, 5, 'New 10% · Renewal 5%'],
    ['Website', 'website', 15, 5, 'New 15% · Renewal 5%'],
    ['Web App', 'webapp', 10, 5, 'New 10% · Renewal 5%'],
    ['NEXO ERP', 'erp', 20, 10, 'New 20% · Renewal 10%'],
    ['VinaOffice', 'vinaoffice', 20, 10, 'New 20% · Renewal 10%'],
    ['Marketing', 'marketing', 10, 5, 'New 10% · Recurring 5%'],
    ['Branding', 'branding', 15, 0, 'New 15%'],
    ['AI & Automation', 'ai', 15, 10, 'New 15% · Renewal 10%'],
    ['Owned Digital Products', 'digital', 30, 0, 'New 30%'],
  ];
  const commissionRules: CommissionRule[] = ruleDefs.map(([name, key, nRate, rRate, note], i) => ({
    id: `CR-${String(i + 1).padStart(2, '0')}`,
    code: `RULE-${key.toUpperCase()}`,
    name,
    categoryKey: key,
    baseType: 'net_revenue',
    newRate: nRate,
    renewalRate: rRate,
    minGrossMarginPercent: 15,
    holdingDays: 14,
    effectiveFrom: '2026-01-01',
    active: true,
    note: `${note} (Demo — Admin có thể chỉnh sửa)`,
    status: 'active',
    createdAt: BASE_ISO,
    updatedAt: BASE_ISO,
    isDemo: true,
  }));

  // 8. 20 Service Jobs
  const jobTemplates = [
    'Thiết kế giao diện UI/UX Website thương mại điện tử',
    'Phát triển Frontend React + Tailwind cho Landing Page',
    'Tích hợp API thanh toán nội bộ (Demo spec)',
    'Viết 12 bài viết chuẩn SEO ngành F&B',
    'Triển khai Google Search Ads B2B',
    'Thiết kế bộ nhận diện thương hiệu chuỗi cà phê',
    'Dựng 4 video Reels/TikTok giới thiệu sản phẩm',
    'Tự động hóa quy trình CRM bằng n8n',
    'Tư vấn cấu hình phân hệ Kho & Mua hàng ERP',
    'Chụp ảnh sản phẩm thương mại (Studio)',
  ];
  const serviceJobs: ServiceJob[] = Array.from({ length: 20 }).map((_, i) => ({
    id: `JOB-${String(i + 1).padStart(3, '0')}`,
    code: `JB-${String(i + 1).padStart(3, '0')}`,
    projectId: ctx.projects[i % ctx.projects.length]?.id,
    organizationId: ctx.projects[i % ctx.projects.length]?.organizationId,
    serviceCategory: ['Website', 'Marketing', 'Branding', 'AI & Automation', 'ERP'][i % 5],
    title: `${jobTemplates[i % jobTemplates.length]} #${i + 1}`,
    description: 'Phạm vi công việc rõ ràng, bàn giao theo phiên bản và nghiệm thu hai cấp (Nội bộ + Khách hàng).',
    requiredSkills: [DELIVERY_ROLE_NAMES[i % DELIVERY_ROLE_NAMES.length], DELIVERY_ROLE_NAMES[(i + 5) % DELIVERY_ROLE_NAMES.length]],
    deliverablesSummary: 'File gốc, tài liệu hướng dẫn và biên bản nghiệm thu Demo.',
    budgetMin: 3000000 + (i % 5) * 1500000,
    budgetMax: 7000000 + (i % 5) * 3000000,
    deadline: addDaysIso(BASE_ISO, 10 + (i % 25)),
    workMode: i % 3 === 0 ? 'hybrid' : 'remote',
    location: PROVINCES[i % 4],
    revisionLimit: 2 + (i % 2),
    allocationMode: (['job_board', 'invite', 'matching', 'direct', 'rfq'] as const)[i % 5],
    assignedPm: 'Lê Minh Tuấn (PM)',
    jobStatus: i < 10 ? 'open' : i < 15 ? 'in_review' : 'assigned',
    invitedPartnerIds: [partnerProfiles[35 + (i % 5)].id, partnerProfiles[40 + (i % 15)].id],
    selectedPartnerId: i >= 15 ? partnerProfiles[40 + (i % 10)].id : undefined,
    status: 'active',
    createdAt: addDaysIso(BASE_ISO, -(i % 10)),
    updatedAt: BASE_ISO,
    isDemo: true,
  }));

  // 9. 30 Job Proposals
  const jobProposals: JobProposal[] = Array.from({ length: 30 }).map((_, i) => {
    const job = serviceJobs[i % serviceJobs.length];
    const pt = partnerProfiles[35 + (i % 20)];
    return {
      id: `PRP-${String(i + 1).padStart(3, '0')}`,
      code: `PR-${String(i + 1).padStart(3, '0')}`,
      jobId: job.id,
      jobTitle: job.title,
      partnerId: pt.id,
      partnerName: pt.displayName,
      proposedPrice: Math.round((job.budgetMin + job.budgetMax) / 2),
      proposedDays: 7 + (i % 14),
      coverNote: `Đề xuất triển khai đúng hạn với ${pt.experienceYears} năm kinh nghiệm (Demo).`,
      proposalStatus: i % 5 === 0 ? 'accepted' : i % 3 === 0 ? 'shortlisted' : 'submitted',
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -(i % 7)),
      updatedAt: BASE_ISO,
      isDemo: true,
    };
  });

  // 10. 15 Work Orders & 20 Deliverables
  const woStatuses: WorkOrder['workOrderStatus'][] = [
    'In Progress', 'Submitted', 'Internal Review', 'Approved', 'Completed',
    'Accepted', 'Payment Eligible', 'Settled', 'Offered', 'In Progress',
    'Revision', 'Approved', 'In Progress', 'Submitted', 'Draft',
  ];
  const workOrders: WorkOrder[] = Array.from({ length: 15 }).map((_, i) => {
    const proj = ctx.projects[i % ctx.projects.length];
    const pt = partnerProfiles[i === 0 ? 40 : 35 + (i % 18)];
    const agreed = 3000000 + (i % 5) * 2000000;
    const woId = `WO-${String(i + 1).padStart(3, '0')}`;
    return {
      id: woId,
      code: woId,
      projectId: proj?.id || 'PRJ-01',
      projectTitle: proj?.name || 'Dự án Website Thương mại Điện tử (Demo)',
      organizationId: proj?.organizationId || 'ORG-ROAR',
      jobId: serviceJobs[i % serviceJobs.length].id,
      partnerId: pt.id,
      partnerName: pt.displayName,
      title: `WO${String(i + 1).padStart(2, '0')} — ${jobTemplates[i % jobTemplates.length]}`,
      scope: 'Thực hiện đúng yêu cầu kỹ thuật, không tự ý thay đổi phạm vi khi chưa được PM phê duyệt.',
      paymentType: (['fixed', 'milestone', 'per_deliverable', 'retainer', 'hourly'] as const)[i % 5],
      estimatedCost: agreed,
      agreedCost: agreed,
      startDate: addDaysIso(BASE_ISO, -10),
      deadline: addDaysIso(BASE_ISO, 14 + i),
      acceptanceCriteria: 'Đạt kiểm tra nội bộ NEXO ONE và khách hàng xác nhận bàn giao.',
      workOrderStatus: woStatuses[i],
      deliverables: [
        {
          id: `DLV-${String(i + 1).padStart(3, '0')}`,
          workOrderId: woId,
          version: 1,
          title: `Bản bàn giao v1 — WO${String(i + 1).padStart(2, '0')}`,
          previewUrl: `https://preview.example.com/${woId.toLowerCase()}/v1`,
          note: 'Sản phẩm mẫu đính kèm để kiểm tra nội bộ (Demo).',
          submittedAt: addDaysIso(BASE_ISO, -2),
          internalStatus: i % 3 === 0 ? 'approved' : 'pending',
          customerStatus: i % 4 === 0 ? 'approved' : 'pending',
        },
        ...(i < 5
          ? [
              {
                id: `DLV-${String(16 + i).padStart(3, '0')}`,
                workOrderId: woId,
                version: 2,
                title: `Bản bàn giao v2 (chỉnh sửa) — WO${String(i + 1).padStart(2, '0')}`,
                previewUrl: `https://preview.example.com/${woId.toLowerCase()}/v2`,
                note: 'Đã cập nhật theo phản hồi vòng 1 (Demo).',
                submittedAt: addDaysIso(BASE_ISO, -1),
                internalStatus: 'approved' as const,
                customerStatus: 'pending' as const,
              },
            ]
          : []),
      ],
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -12),
      updatedAt: BASE_ISO,
      isDemo: true,
    };
  });

  // 11. 5 Suppliers & 10 Purchase Orders
  const suppliers: Supplier[] = [
    { id: 'SUP-001', code: 'NCC-001', name: 'Nhà cung cấp Tên miền Demo (Registrar)', supplierType: 'domain_registrar', contactName: 'Bộ phận Đại lý', email: 'registrar@example.com', phone: '0280000001', categories: ['Domain'], currency: 'VND', discountPercent: 12, paymentTerms: 'Nạp quỹ trước', sla: '99.9%', renewalPolicy: 'Gia hạn trước 15 ngày', apiStatus: 'disconnected_demo', rating: 4.8, isDefault: true, isBackup: false, region: 'Việt Nam', status: 'active', createdAt: BASE_ISO, updatedAt: BASE_ISO, isDemo: true },
    { id: 'SUP-002', code: 'NCC-002', name: 'CloudNode Hosting Provider (Demo)', supplierType: 'infrastructure', contactName: 'Kỹ thuật Hạ tầng', email: 'infra@example.com', phone: '0280000002', categories: ['Hosting', 'Cloud & VPS'], currency: 'VND', discountPercent: 18, paymentTerms: 'Net 30', sla: '99.95%', renewalPolicy: 'Cộng dồn từ ngày hết hạn', apiStatus: 'disconnected_demo', rating: 4.7, isDefault: true, isBackup: false, region: 'TP.HCM / Hà Nội', status: 'active', createdAt: BASE_ISO, updatedAt: BASE_ISO, isDemo: true },
    { id: 'SUP-003', code: 'NCC-003', name: 'AsiaCloud Backup (Demo)', supplierType: 'cloud', contactName: 'Hỗ trợ Đối tác', email: 'asiacloud@example.com', phone: '0280000003', categories: ['Cloud & VPS'], currency: 'USD', discountPercent: 10, paymentTerms: 'Net 15', sla: '99.9%', renewalPolicy: 'Theo tháng', apiStatus: 'planned', rating: 4.5, isDefault: false, isBackup: true, region: 'Singapore', status: 'active', createdAt: BASE_ISO, updatedAt: BASE_ISO, isDemo: true },
    { id: 'SUP-004', code: 'NCC-004', name: 'WorkMail License Hub (Demo)', supplierType: 'software_license', contactName: 'License Desk', email: 'licenses@example.com', phone: '0280000004', categories: ['Email', 'Bản quyền phần mềm'], currency: 'USD', discountPercent: 15, paymentTerms: 'Net 30', sla: '99.9%', renewalPolicy: 'Theo năm', apiStatus: 'planned', rating: 4.6, isDefault: true, isBackup: false, region: 'Quốc tế', status: 'active', createdAt: BASE_ISO, updatedAt: BASE_ISO, isDemo: true },
    { id: 'SUP-005', code: 'NCC-005', name: 'Creative Media Production Pool (Demo)', supplierType: 'agency', contactName: 'Điều phối Studio', email: 'studio@example.com', phone: '0280000005', categories: ['Branding', 'Marketing'], currency: 'VND', discountPercent: 8, paymentTerms: '50/50 theo đợt', sla: 'Theo biên bản', renewalPolicy: 'Không gia hạn', apiStatus: 'disconnected_demo', rating: 4.4, isDefault: false, isBackup: true, region: 'TP.HCM', status: 'active', createdAt: BASE_ISO, updatedAt: BASE_ISO, isDemo: true },
  ];

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 10 }).map((_, i) => {
    const sup = suppliers[i % suppliers.length];
    const exp = 1800000 + i * 950000;
    return {
      id: `PO-${String(i + 1).padStart(3, '0')}`,
      code: `PO-2026-${String(i + 1).padStart(3, '0')}`,
      supplierId: sup.id,
      supplierName: sup.name,
      projectId: ctx.projects[i % ctx.projects.length]?.id,
      itemDescription: `Mua tài nguyên / gia hạn ${sup.categories[0]} đợt #${i + 1}`,
      costType: (['infrastructure', 'license', 'direct_supplier', 'partner_delivery'] as const)[i % 4],
      expectedCost: exp,
      actualCost: i % 3 === 0 ? exp + 200000 : exp,
      dueDate: addDaysIso(BASE_ISO, 10 + i * 4),
      poStatus: i < 4 ? 'paid' : i < 7 ? 'invoiced' : 'ordered',
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -(i * 2)),
      updatedAt: BASE_ISO,
      isDemo: true,
    };
  });

  // 12. Project Cost Breakdown (matches Section 29 exact example: 30M contract, 19M cost, 11M = 36.67%)
  const firstProjId = ctx.projects[0]?.id || 'PRJ-01';
  const projectCosts: ProjectCostItem[] = [
    { id: 'PC-01', projectId: firstProjId, category: 'Hosting & Domain', description: 'Hạ tầng năm đầu', estimatedCost: 2000000, actualCost: 2000000, sourceRef: 'PO-2026-001' },
    { id: 'PC-02', projectId: firstProjId, category: 'UI/UX Design', description: 'Thiết kế giao diện Figma', estimatedCost: 3000000, actualCost: 3000000, sourceRef: 'WO-002' },
    { id: 'PC-03', projectId: firstProjId, category: 'Development', description: 'Lập trình Frontend & Backend', estimatedCost: 8000000, actualCost: 8000000, sourceRef: 'WO-003' },
    { id: 'PC-04', projectId: firstProjId, category: 'Content & Media', description: 'Biên tập nội dung chuẩn SEO', estimatedCost: 2000000, actualCost: 2000000, sourceRef: 'WO-004' },
    { id: 'PC-05', projectId: firstProjId, category: 'Sales Commission', description: 'Hoa hồng bán hàng (10%)', estimatedCost: 3000000, actualCost: 3000000, sourceRef: 'RULE-WEBSITE' },
    { id: 'PC-06', projectId: firstProjId, category: 'Direct Other', description: 'Chi phí trực tiếp khác', estimatedCost: 1000000, actualCost: 1000000 },
  ];

  // 13. Payment Schedules for first 5 orders (40 / 30 / 20 / 10 demo)
  const paymentSchedules: PaymentMilestoneItem[] = ctx.orders.slice(0, 5).flatMap((ord, idx) => {
    const total = ord.pricing.totalFirstPayment;
    const splits = [
      { label: '40% đặt cọc', percentage: 40, offset: 0 },
      { label: '30% duyệt giao diện', percentage: 30, offset: 14 },
      { label: '20% hoàn thành phát triển', percentage: 20, offset: 30 },
      { label: '10% nghiệm thu', percentage: 10, offset: 45 },
    ];
    let acc = 0;
    return splits.map((sp, sIdx) => {
      const expected = sIdx === 3 ? total - acc : Math.round((total * sp.percentage) / 100);
      acc += expected;
      const isPaid = idx < 2 ? sIdx < 2 : sIdx === 0;
      return {
        id: `PM-${idx + 1}-${sIdx + 1}`,
        orderId: ord.id,
        label: sp.label,
        percentage: sp.percentage,
        dueDate: addDaysIso(BASE_ISO, sp.offset),
        expectedAmount: expected,
        receivedAmount: isPaid ? expected : 0,
        outstandingAmount: isPaid ? 0 : expected,
        paymentMethod: 'Demo Payment',
        paymentStatus: isPaid ? 'paid' : 'unpaid',
        paidAt: isPaid ? addDaysIso(BASE_ISO, -3 + sIdx) : undefined,
        transactionRef: isPaid ? `DEMO-TX-${idx + 1}${sIdx + 1}` : undefined,
      };
    });
  });

  // 14. 15 Renewal Opportunities / Orders
  const renewalOrders: RenewalOrder[] = ctx.subscriptions.slice(0, 15).map((sub, i) => {
    const months = [12, 12, 6, 3, 24][i % 5];
    const basePrice = Math.round(sub.renewalPrice * (months / 12 || 1));
    const supplierCost = Math.round(basePrice * 0.55);
    const taxAmount = Math.round(basePrice * 0.08);
    return {
      id: `RNW-${String(i + 1).padStart(3, '0')}`,
      code: `GH-2026-${String(i + 1).padStart(3, '0')}`,
      subscriptionId: sub.id,
      organizationId: sub.organizationId,
      productName: sub.productName,
      cycleMonths: months,
      cycleLabel: months === 12 ? '1 năm' : months === 6 ? '6 tháng' : months === 3 ? '3 tháng' : '2 năm',
      basePrice,
      supplierCost,
      discountAmount: 0,
      taxAmount,
      totalAmount: basePrice + taxAmount,
      grossProfit: basePrice - supplierCost,
      renewalCommission: Math.round(basePrice * 0.08),
      renewalOfficer: i % 2 === 0 ? 'Đặng Ngọc Linh' : 'Hoàng Gia Khánh',
      customerExpiryBefore: sub.endDate,
      customerExpiryAfter: addMonthsIso(sub.endDate, months),
      supplierExpiryDate: addDaysIso(sub.endDate, -5),
      paymentStatus: i < 4 ? 'paid' : 'pending',
      idempotencyKey: `SEED-RNW-${sub.id}-${months}`,
      status: 'active',
      createdAt: addDaysIso(BASE_ISO, -i),
      updatedAt: BASE_ISO,
      isDemo: true,
    };
  });

  // 15. Partner Ledger initial entries
  const partnerLedger: PartnerLedgerEntry[] = [
    {
      id: 'LED-001',
      transactionCode: 'TX-LED-001',
      partnerId: 'PP-001',
      sourceType: 'commission',
      sourceId: 'SEED-COM-1',
      entryType: 'commission_approved',
      amount: 10000000,
      currency: 'VND',
      reference: 'Số dư khả dụng khởi tạo (Demo V1.1)',
      idempotencyKey: 'SEED:PP-001:AVAIL',
      createdAt: addDaysIso(BASE_ISO, -5),
      createdBy: 'Hệ thống (Demo Seed)',
    },
    {
      id: 'LED-002',
      transactionCode: 'TX-LED-002',
      partnerId: 'PP-001',
      sourceType: 'commission',
      sourceId: 'SEED-COM-2',
      entryType: 'commission_pending',
      amount: 4500000,
      currency: 'VND',
      reference: 'Hoa hồng đang chờ nghiệm thu (Demo V1.1)',
      idempotencyKey: 'SEED:PP-001:PEND',
      createdAt: addDaysIso(BASE_ISO, -2),
      createdBy: 'Hệ thống (Demo Seed)',
    },
  ];

  // 16. Agency Team Members
  const agencyTeamMembers: AgencyTeamMember[] = [
    { id: 'ATM-01', partnerId: 'PP-036', fullName: 'Trần Gia Bảo', email: 'bao.agency@example.com', agencyRole: 'Owner', activeTasks: 2, capacityPercent: 60 },
    { id: 'ATM-02', partnerId: 'PP-036', fullName: 'Nguyễn Minh Trang', email: 'trang.agency@example.com', agencyRole: 'Project Manager', activeTasks: 4, capacityPercent: 80 },
    { id: 'ATM-03', partnerId: 'PP-036', fullName: 'Lê Hoàng Phúc', email: 'phuc.agency@example.com', agencyRole: 'Developer', activeTasks: 3, capacityPercent: 75 },
    { id: 'ATM-04', partnerId: 'PP-036', fullName: 'Phạm Thu Hà', email: 'ha.agency@example.com', agencyRole: 'Designer', activeTasks: 2, capacityPercent: 55 },
  ];

  // 17. 10 Partner Academy Courses
  const courseTopics = [
    'Giới thiệu NEXO ONE & Hệ sinh thái',
    'Kiến thức Tên miền & Bảo vệ thương hiệu',
    'Hosting, Cloud & VPS cho SME',
    'Email Doanh nghiệp & Bảo mật',
    'Quy trình Tư vấn Website chuẩn',
    'Giới thiệu Giải pháp NEXO ERP',
    'VinaOffice cho Văn phòng số',
    'Digital Marketing & Quản lý ngân sách Ads',
    'Ứng dụng AI & Tự động hóa n8n',
    'Chính sách Hoa hồng & Quy tắc Thương hiệu',
  ];
  const partnerCourses: PartnerCourse[] = courseTopics.map((title, i) => ({
    id: `CRS-${String(i + 1).padStart(2, '0')}`,
    code: `ACAD-${String(i + 1).padStart(2, '0')}`,
    title,
    category: i < 4 ? 'Hạ tầng' : i < 8 ? 'Giải pháp' : 'Nghiệp vụ',
    durationMinutes: 25 + (i % 4) * 15,
    lessonsCount: 4 + (i % 3),
    requiredForSales: i === 0 || i === 9,
    requiredForDelivery: i === 0 || i === 4,
    summary: `Khóa đào tạo ngắn trang bị kiến thức cốt lõi về "${title}" (Chứng nhận nội bộ mô phỏng).`,
    quizQuestion: `Theo nguyên tắc NEXO ONE, khoản nào sau đây KHÔNG tự động tính vào cơ sở hoa hồng?`,
    quizOptions: [
      'Doanh thu thuần đủ điều kiện đã thu',
      'Thuế VAT và ngân sách quảng cáo thực chi',
      'Gói dịch vụ Website sau khi nghiệm thu',
    ],
    correctOptionIndex: 1,
    status: 'active',
    createdAt: BASE_ISO,
    updatedAt: BASE_ISO,
    isDemo: true,
  }));

  const partnerEnrollments: PartnerEnrollment[] = [
    {
      partnerId: 'PP-001',
      courseId: 'CRS-01',
      progress: 100,
      score: 100,
      completed: true,
      completedAt: addDaysIso(BASE_ISO, -10),
      demoCertificateCode: 'CERT-DEMO-NXO-001',
    },
  ];

  // 18. 20 Sales Materials
  const materialTypes: SalesMaterial['materialType'][] = [
    'Catalogue', 'Price List', 'Comparison', 'Presentation', 'Brochure',
    'Proposal Template', 'Email Template', 'Zalo Template', 'Facebook Content', 'Sales Script',
  ];
  const salesMaterials: SalesMaterial[] = Array.from({ length: 20 }).map((_, i) => {
    const mType = materialTypes[i % materialTypes.length];
    return {
      id: `MAT-${String(i + 1).padStart(3, '0')}`,
      code: `KIT-${String(i + 1).padStart(3, '0')}`,
      title: `${mType} — ${['Tổng quan NEXO ONE', 'Website & Hosting', 'Cloud & VPS', 'NEXO ERP', 'Marketing số'][i % 5]}`,
      materialType: mType,
      productCategory: ['Tổng quan', 'Website', 'Cloud', 'ERP', 'Marketing'][i % 5],
      version: 'v1.1',
      language: 'vi',
      validUntil: '2027-12-31',
      accessLevel: i % 5 === 0 ? 'resellers' : i % 4 === 0 ? 'sales_partners' : 'all_partners',
      sampleContent: `[MẪU ${mType.toUpperCase()} — NEXO ONE V1.1 DEMO]\n\nKính gửi Anh/Chị,\nNEXO ONE cung cấp giải pháp công nghệ toàn diện cho doanh nghiệp SME từ hạ tầng số, website, ERP đến tự động hóa marketing.\n\n*Lưu ý: Tài liệu mẫu phục vụ kiểm thử Demo Mode.*`,
      status: 'active',
      createdAt: BASE_ISO,
      updatedAt: BASE_ISO,
      isDemo: true,
    };
  });

  return {
    partnerProfiles,
    partnerApplications,
    partnerStores,
    professionalSkills,
    referralLinks,
    partnerLeadRegistrations,
    leadDisputes,
    commissionRules,
    partnerLedger,
    paymentSchedules,
    renewalOrders,
    serviceJobs,
    jobProposals,
    workOrders,
    suppliers,
    purchaseOrders,
    projectCosts,
    agencyTeamMembers,
    partnerCourses,
    partnerEnrollments,
    salesMaterials,
    matchingWeights: { ...DEFAULT_MATCHING_WEIGHTS },
    processedPaymentEvents: [],
    activePartnerProfileId: 'PP-001',
    migrationLog: [],
  };
}
