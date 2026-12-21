import type { Organization, Product, Subscription } from '../../types';
import type { PartnerProfile } from '../../types/v11';
import type {
  AiServiceV12,
  CloudConfigPreset,
  CreativeServiceV12,
  CustomOffer,
  CustomerOwnershipRecord,
  DisputeCase,
  DomainExtensionMaster,
  EmailPlanV12,
  HostingPlanV12,
  MarketingPackageV12,
  MarketplaceListing,
  MarketplaceOrder,
  PartnerWebsiteTheme,
  ReviewRequest,
  SellerSettlement,
  ServiceDetailTemplateKey,
  V12DatabaseExtension,
  WebsiteModuleV12,
  WebsiteTemplateV12,
} from '../../types/v12';
import { addDaysIso, slugify } from '../../utils/format';

const NOW = '2026-12-20T09:00:00.000Z';

function buildDomainExtensions(): DomainExtensionMaster[] {
  const specs: Array<[string, DomainExtensionMaster['category'], string, string, string, number, number, number, number, 'rdap_authoritative' | 'dns_plus_official_link' | 'unsupported', string?]> = [
    ['.com', 'Quốc tế', 'Verisign', 'Demo Registrar', 'Global', 290000, 340000, 310000, 220000, 'rdap_authoritative'],
    ['.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 610000, 480000, 480000, 420000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.com.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 530000, 420000, 420000, 360000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.net', 'Quốc tế', 'Verisign', 'Demo Registrar', 'Global', 330000, 380000, 350000, 250000, 'rdap_authoritative'],
    ['.org', 'Quốc tế', 'PIR', 'Demo Registrar', 'Global', 310000, 370000, 330000, 235000, 'rdap_authoritative'],
    ['.asia', 'Quốc tế', 'DotAsia', 'Demo Registrar', 'APAC', 340000, 390000, 360000, 250000, 'rdap_authoritative'],
    ['.app', 'Công nghệ & AI', 'Google Registry', 'Demo Registrar', 'Global', 450000, 490000, 470000, 340000, 'rdap_authoritative'],
    ['.io', 'Công nghệ & AI', 'Identity Digital', 'Demo Registrar', 'Global', 1140000, 1390000, 1250000, 890000, 'rdap_authoritative'],
    ['.ai', 'Công nghệ & AI', 'Anguilla Registry', 'Demo Registrar', 'Global', 1940000, 2190000, 2050000, 1520000, 'rdap_authoritative'],
    ['.co', 'Quốc tế', 'GoDaddy Registry', 'Demo Registrar', 'Global', 690000, 790000, 720000, 510000, 'rdap_authoritative'],
    ['.biz', 'Thương mại', 'GoDaddy Registry', 'Demo Registrar', 'Global', 420000, 490000, 450000, 310000, 'rdap_authoritative'],
    ['.info', 'Quốc tế', 'Identity Digital', 'Demo Registrar', 'Global', 320000, 520000, 490000, 240000, 'rdap_authoritative'],
    ['.store', 'Thương mại', 'Radix', 'Demo Registrar', 'Global', 290000, 1190000, 990000, 220000, 'rdap_authoritative'],
    ['.shop', 'Thương mại', 'GMO Registry', 'Demo Registrar', 'Global', 260000, 890000, 790000, 195000, 'rdap_authoritative'],
    ['.tech', 'Công nghệ & AI', 'Radix', 'Demo Registrar', 'Global', 260000, 1150000, 990000, 195000, 'rdap_authoritative'],
    ['.online', 'Thương mại', 'Radix', 'Demo Registrar', 'Global', 190000, 890000, 790000, 145000, 'rdap_authoritative'],
    ['.site', 'Thương mại', 'Radix', 'Demo Registrar', 'Global', 180000, 790000, 690000, 140000, 'rdap_authoritative'],
    ['.cloud', 'Công nghệ & AI', 'Aruba Registry', 'Demo Registrar', 'Global', 390000, 690000, 590000, 290000, 'rdap_authoritative'],
    ['.digital', 'Chuyên ngành', 'Identity Digital', 'Demo Registrar', 'Global', 290000, 920000, 850000, 210000, 'rdap_authoritative'],
    ['.agency', 'Chuyên ngành', 'Identity Digital', 'Demo Registrar', 'Global', 360000, 720000, 690000, 260000, 'rdap_authoritative'],
    ['.pro', 'Chuyên ngành', 'Identity Digital', 'Demo Registrar', 'Global', 290000, 590000, 520000, 220000, 'rdap_authoritative'],
    ['.me', 'Quốc tế', 'doMEn', 'Demo Registrar', 'Global', 390000, 560000, 520000, 290000, 'rdap_authoritative'],
    ['.xyz', 'Quốc tế', 'XYZ Registry', 'Demo Registrar', 'Global', 120000, 390000, 350000, 90000, 'rdap_authoritative'],
    ['.edu.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 450000, 350000, 350000, 300000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.net.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 530000, 420000, 420000, 360000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.org.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 450000, 350000, 350000, 300000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.id.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 150000, 120000, 120000, 90000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.io.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 250000, 220000, 220000, 175000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.ai.vn', 'Việt Nam', 'VNNIC', 'VNNIC Partner (Demo)', 'Việt Nam', 550000, 490000, 490000, 390000, 'dns_plus_official_link', 'https://vnnic.vn/whois-information'],
    ['.dev', 'Công nghệ & AI', 'Google Registry', 'Demo Registrar', 'Global', 420000, 460000, 440000, 320000, 'rdap_authoritative'],
  ];

  return specs.map(([ext, category, registry, registrar, country, regP, renP, trfP, regC, providerType, verifyUrl], idx) => ({
    id: `TLD-${String(idx + 1).padStart(2, '0')}`,
    code: `TLD-${ext.replace(/\./g, '').toUpperCase()}`,
    tldCode: ext.replace(/^\./, '').toUpperCase(),
    extension: ext,
    registry,
    registrar,
    country,
    category,
    registrationPrice: regP,
    renewalPrice: renP,
    transferPrice: trfP,
    restorePrice: Math.round(renP * 2.5),
    registrationCost: regC,
    renewalCost: Math.round(renP * 0.78),
    transferCost: Math.round(trfP * 0.8),
    minYears: ext === '.ai' ? 2 : 1,
    maxYears: ext === '.vn' || ext.endsWith('.vn') ? 5 : 10,
    firstYearPromoNote: regP < renP ? 'Giá ưu đãi năm đầu (Demo)' : undefined,
    premiumSupport: true,
    taxRate: ext.endsWith('.vn') ? 8 : 8,
    commissionRuleId: 'CR-DOMAIN',
    eligibilityRequirements:
      ext === '.edu.vn'
        ? 'Yêu cầu giấy phép cơ sở giáo dục tại Việt Nam.'
        : ext === '.org.vn'
          ? 'Yêu cầu tổ chức/hiệp hội hợp pháp.'
          : ext === '.id.vn'
            ? 'Dành cho công dân Việt Nam (CCCD).'
            : 'Cá nhân hoặc doanh nghiệp hợp lệ theo quy định registry.',
    lookupProviderType: providerType,
    officialVerifyUrl: verifyUrl,
    currency: 'VND',
    effectiveDate: '2026-01-01',
    productIdMapping: 'PRD-001',
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildHostingPlans(): HostingPlanV12[] {
  const tiers: Array<[HostingPlanV12['tier'], string, number, string, string, number, number, number]> = [
    ['personal', 'Personal NVMe Start', 5, '1 website', '1 vCPU', 1, 79000, 69000],
    ['personal', 'Personal NVMe Plus', 15, '3 website', '1 vCPU', 2, 119000, 99000],
    ['personal', 'Personal Creator', 25, '5 website', '2 vCPU', 2, 159000, 129000],
    ['business', 'Business NVMe S', 20, '5 website', '2 vCPU', 2, 199000, 169000],
    ['business', 'Business NVMe M', 50, '15 website', '3 vCPU', 4, 349000, 299000],
    ['business', 'Business NVMe L', 100, '30 website', '4 vCPU', 6, 549000, 469000],
    ['wordpress', 'WordPress Lite', 15, '2 website', '2 vCPU', 2, 149000, 119000],
    ['wordpress', 'WordPress Pro', 40, '10 website', '3 vCPU', 4, 299000, 249000],
    ['wordpress', 'WordPress Agency', 80, '25 website', '4 vCPU', 6, 499000, 429000],
    ['ecommerce', 'E-commerce Boost', 40, '5 website', '4 vCPU', 4, 399000, 349000],
    ['ecommerce', 'E-commerce Scale', 80, '10 website', '6 vCPU', 8, 699000, 599000],
    ['cloud', 'Cloud Hosting 1', 60, '15 website', '4 vCPU', 6, 490000, 420000],
    ['cloud', 'Cloud Hosting 2', 120, 'Không giới hạn hợp lý', '6 vCPU', 12, 890000, 760000],
    ['reseller', 'Reseller Silver', 100, '30 tài khoản', '4 vCPU', 8, 790000, 690000],
    ['reseller', 'Reseller Gold', 250, '80 tài khoản', '8 vCPU', 16, 1490000, 1290000],
  ];
  return tiers.map(([tier, name, disk, sites, cpu, ram, mPrice, aPrice], idx) => ({
    id: `HST-${String(idx + 1).padStart(2, '0')}`,
    code: `NXO-HST-${String(idx + 1).padStart(2, '0')}`,
    tier,
    name,
    diskGb: disk,
    websiteLimit: sites,
    bandwidth: 'Không giới hạn (Fair Use)',
    cpu,
    ramGb: ram,
    emailAccounts: tier === 'personal' ? '2–5' : '10–50',
    databases: tier === 'personal' ? '2 MySQL' : 'Không giới hạn hợp lý',
    sslIncluded: true,
    backupPolicy: 'Tự động hằng ngày (lưu 7–14 bản — Demo)',
    dataCenter: idx % 2 === 0 ? 'Việt Nam (Tier III Demo)' : 'Singapore (Demo)',
    supportLevel: tier === 'business' || tier === 'ecommerce' || tier === 'cloud' ? 'Ưu tiên 24/7' : 'Ticket & Zalo giờ hành chính',
    migrationIncluded: tier !== 'personal',
    monthlyPrice: mPrice,
    annualMonthlyPrice: aPrice,
    renewalMonthlyPrice: mPrice,
    setupFee: 0,
    costPriceMonthly: Math.round(mPrice * 0.48),
    recommended: idx === 4 || idx === 7 || idx === 10,
    note: 'Cấu hình & SLA là thông số tham khảo Demo khi chưa kết nối nhà cung cấp thực tế.',
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildCloudPresets(): CloudConfigPreset[] {
  const rows: Array<[CloudConfigPreset['tier'], string, number, number, number, number]> = [
    ['vps', 'VPS NVMe Nano', 1, 2, 30, 149000],
    ['vps', 'VPS NVMe Starter', 2, 4, 60, 299000],
    ['vps', 'VPS NVMe Growth', 4, 8, 120, 599000],
    ['vps', 'VPS NVMe Pro', 6, 16, 200, 1090000],
    ['vps', 'VPS NVMe Ultra', 8, 32, 320, 1990000],
    ['server', 'Cloud Server S', 4, 8, 150, 790000],
    ['server', 'Cloud Server M', 8, 16, 300, 1490000],
    ['server', 'Cloud Server L', 12, 32, 500, 2690000],
    ['dedicated', 'Dedicated Xeon E-2388G', 8, 32, 1000, 3900000],
    ['dedicated', 'Dedicated Dual Silver', 20, 64, 2000, 6900000],
    ['storage', 'Object Storage 500GB', 0, 0, 500, 190000],
    ['storage', 'Object Storage 2TB', 0, 0, 2000, 650000],
    ['storage', 'Object Storage 5TB', 0, 0, 5000, 1450000],
    ['backup', 'Cloud Backup 250GB', 0, 0, 250, 150000],
    ['backup', 'Cloud Backup 1TB', 0, 0, 1000, 490000],
  ];
  return rows.map(([tier, name, vCpu, ramGb, storageGb, price], i) => ({
    id: `CLD-${String(i + 1).padStart(2, '0')}`,
    code: `NXO-CLD-${String(i + 1).padStart(2, '0')}`,
    tier,
    name,
    region: i % 3 === 0 ? 'Việt Nam (HCM)' : i % 3 === 1 ? 'Việt Nam (HN)' : 'Singapore',
    dataCenter: i % 3 === 2 ? 'SG-AZ1 (Demo)' : 'VN-DC1 (Demo)',
    vCpu,
    ramGb,
    storageGb,
    storageType: tier === 'storage' ? 'Object Storage' : tier === 'backup' ? 'SSD' : 'NVMe SSD',
    osOptions: tier === 'storage' || tier === 'backup' ? ['S3-Compatible API'] : ['Ubuntu 24.04 LTS', 'AlmaLinux 9', 'Debian 12', 'Windows Server 2022 (+phí license)'],
    bandwidthTb: tier === 'dedicated' ? 20 : 5,
    publicIpv4: tier === 'storage' || tier === 'backup' ? 0 : 1,
    backupIncluded: tier !== 'vps' || i >= 2,
    snapshotIncluded: i >= 2 ? 2 : 1,
    managedSupport: i >= 7,
    monthlyPrice: price,
    setupFee: tier === 'dedicated' ? 1000000 : 0,
    renewalPrice: price,
    costPriceMonthly: Math.round(price * 0.56),
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildEmailPlans(): EmailPlanV12[] {
  const rows: Array<[EmailPlanV12['provider'], string, number, number, number, number]> = [
    ['Business Email', 'Business Email Lite', 5, 39000, 32000, 350000],
    ['Business Email', 'Business Email Standard', 20, 69000, 59000, 450000],
    ['Business Email', 'Business Email Pro', 50, 99000, 85000, 650000],
    ['Google Workspace', 'Business Starter (Demo Ref)', 30, 165000, 150000, 900000],
    ['Google Workspace', 'Business Standard (Demo Ref)', 2000, 330000, 299000, 1200000],
    ['Google Workspace', 'Business Plus (Demo Ref)', 5000, 495000, 450000, 1500000],
    ['Microsoft 365', 'Business Basic (Demo Ref)', 50, 110000, 95000, 900000],
    ['Microsoft 365', 'Business Standard (Demo Ref)', 50, 285000, 260000, 1200000],
    ['VinaOffice', 'VinaOffice Mail & Docs', 30, 99000, 85000, 500000],
    ['VinaOffice', 'VinaOffice Enterprise', 100, 169000, 145000, 800000],
  ];
  return rows.map(([provider, name, gb, mp, ap, mig], idx) => ({
    id: `EML-${String(idx + 1).padStart(2, '0')}`,
    code: `NXO-EML-${String(idx + 1).padStart(2, '0')}`,
    provider,
    name,
    storagePerUserGb: gb,
    domainsLimit: idx < 3 ? '1–3 tên miền' : 'Theo gói nhà cung cấp',
    licenseType: provider === 'Business Email' ? 'Thuê bao mailbox' : 'Seat-based license',
    pricePerUserMonthly: mp,
    annualPricePerUserMonthly: ap,
    renewalPricePerUserMonthly: mp,
    costPerUserMonthly: Math.round(mp * 0.72),
    migrationFee: mig,
    features:
      provider === 'Business Email'
        ? ['Cấu hình SPF, DKIM, DMARC', 'Webmail & IMAP/SMTP', 'Lọc thư rác cơ bản']
        : provider === 'VinaOffice'
          ? ['Email + Tài liệu nội bộ', 'Phê duyệt công văn (vinaoffice.asia)', 'Quản trị người dùng tập trung']
          : ['Theo gói bản quyền chính hãng', 'Hỗ trợ triển khai & di chuyển dữ liệu', 'Đào tạo sử dụng cơ bản'],
    verifiedSpecNote: 'Thông số & giá tham khảo Demo; đối chiếu hợp đồng nhà cung cấp trước khi ký.',
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildWebsiteModules(): WebsiteModuleV12[] {
  const specs: Array<[string, WebsiteModuleV12['category'], string, number, number, number]> = [
    ['Product Catalog', 'Bán hàng', 'Danh mục sản phẩm, lọc thuộc tính và tìm kiếm nhanh.', 1500000, 100000, 2],
    ['Shopping Cart', 'Bán hàng', 'Giỏ hàng động, mã giảm giá và tính phí vận chuyển.', 2500000, 150000, 3],
    ['Payment Gateway Ready', 'Bán hàng', 'Sẵn sàng tích hợp VietQR / VNPay / PayOS.', 2000000, 100000, 3],
    ['Booking Engine', 'Bán hàng', 'Đặt lịch/đặt phòng kèm kiểm tra khung giờ.', 3500000, 200000, 5],
    ['Table Reservation', 'Bán hàng', 'Đặt bàn nhà hàng/quán cà phê theo chi nhánh.', 2200000, 120000, 3],
    ['Membership', 'Quản trị', 'Đăng ký thành viên, hồ sơ và phân hạng.', 2800000, 150000, 4],
    ['Blog & News CMS', 'Tăng trưởng', 'Chuyên mục bài viết chuẩn SEO & lịch đăng.', 1200000, 80000, 2],
    ['Live Chat Widget', 'Tương tác', 'Gắn Zalo/Messenger/Live Chat đa kênh.', 800000, 50000, 1],
    ['AI Chatbot Assistant', 'Tương tác', 'Tư vấn tự động dựa trên dữ liệu doanh nghiệp.', 4500000, 590000, 5],
    ['Multilingual (VI/EN/ZH/JA)', 'Tăng trưởng', 'Chuyển đổi đa ngôn ngữ chuẩn SEO hreflang.', 3000000, 150000, 4],
    ['Customer Portal', 'Quản trị', 'Theo dõi đơn hàng, tài sản số và gia hạn.', 5500000, 350000, 7],
    ['Partner Portal', 'Quản trị', 'Link giới thiệu, đăng ký lead và ví đối soát.', 6500000, 450000, 8],
    ['CRM Integration Adapter', 'Tích hợp', 'Đồng bộ lead sang CRM / Google Sheets / n8n.', 2500000, 150000, 3],
    ['ERP Integration Ready', 'Tích hợp', 'Cổng kết nối sản phẩm & tồn kho với NEXO ERP.', 4500000, 290000, 5],
    ['Interactive Branch Map', 'Tương tác', 'Danh sách chi nhánh kèm bản đồ chỉ đường.', 900000, 50000, 1],
    ['Appointment Scheduler', 'Bán hàng', 'Hẹn lịch tư vấn theo chuyên viên/bác sĩ.', 3000000, 180000, 4],
    ['Loyalty Points', 'Tăng trưởng', 'Tích điểm & đổi ưu đãi thành viên.', 3200000, 200000, 4],
    ['Verified Reviews', 'Tương tác', 'Đánh giá sản phẩm/dịch vụ kèm kiểm duyệt.', 1500000, 80000, 2],
    ['Promotions & Flash Sale', 'Tăng trưởng', 'Quản lý chiến dịch giảm giá theo thời gian.', 1800000, 100000, 2],
    ['Schema SEO & Analytics', 'Tăng trưởng', 'Cấu trúc JSON-LD, sitemap và đo lường.', 1400000, 90000, 2],
  ];
  return specs.map(([name, category, description, oneTimePrice, monthlyPrice, daysAdded], i) => ({
    id: `MOD-${String(i + 1).padStart(2, '0')}`,
    code: `WM-${String(i + 1).padStart(2, '0')}`,
    name,
    category,
    description,
    oneTimePrice,
    monthlyPrice,
    daysAdded,
  }));
}

function buildWebsiteTemplates(): WebsiteTemplateV12[] {
  const specs: Array<[string, string, string, string, string, WebsiteTemplateV12['layoutStyle'], WebsiteTemplateV12['fontFamily'], string, string, string[], boolean]> = [
    ['WEB01', 'Corporate', 'Nexus Corp Enterprise', '#081B33', '#155EEF', 'split_hero', 'Inter', 'Nâng tầm uy tín doanh nghiệp trên môi trường số', 'Kiến trúc trang giới thiệu doanh nghiệp, năng lực, báo cáo và liên hệ B2B chuẩn mực.', ['Trang chủ', 'Giới thiệu', 'Giải pháp', 'Dự án', 'Tin tức', 'Liên hệ'], true],
    ['WEB02', 'Restaurant', 'Bếp Việt Signature', '#7C2D12', '#D97706', 'booking_bar', 'Serif Editorial', 'Hương vị tinh hoa & trải nghiệm đặt bàn liền mạch', 'Thực đơn theo mùa, bộ sưu tập món ăn, đặt bàn nhanh và bản đồ chi nhánh.', ['Thực đơn', 'Đặt bàn', 'Không gian', 'Ưu đãi', 'Liên hệ'], true],
    ['WEB03', 'Coffee Shop', 'ROAR Specialty Coffee', '#1C1917', '#B45309', 'editorial', 'Serif Editorial', 'Cà phê đặc sản rang mộc tại nguồn', 'Kể chuyện hạt cà phê, menu đồ uống, bán gói hạt định kỳ và nhượng quyền.', ['Câu chuyện', 'Menu', 'Cửa hàng', 'Hạt rang', 'Nhượng quyền'], true],
    ['WEB04', 'Hotel', 'Horizon Bay Hotel', '#0F172A', '#0284C7', 'booking_bar', 'Serif Editorial', 'Nghỉ dưỡng chuẩn mực giữa lòng thành phố biển', 'Hệ thống phòng nghỉ, tiện ích, thư viện ảnh và thanh đặt phòng trực quan.', ['Phòng nghỉ', 'Tiện ích', 'Ưu đãi', 'Thư viện', 'Đặt phòng'], true],
    ['WEB05', 'Homestay', 'Đà Lạt Mây House', '#14532D', '#16A34A', 'editorial', 'Geometric Sans', 'Góc bình yên giữa thông xanh và sương sớm', 'Giới thiệu từng căn phòng, tiện nghi ngoài trời, lịch trống và đánh giá khách lưu trú.', ['Căn hộ', 'Trải nghiệm', 'Bản đồ', 'Hỏi đáp'], false],
    ['WEB06', 'Resort', 'Azure Cove Resort', '#164E63', '#00B8A9', 'booking_bar', 'Serif Editorial', 'Khu nghỉ dưỡng sinh thái ven biển riêng tư', 'Villa hướng biển, gói honeymoon, ẩm thực fine-dining và đặt lịch spa.', ['Villas', 'Ẩm thực', 'Spa', 'Sự kiện', 'Đặt kỳ nghỉ'], false],
    ['WEB07', 'Travel', 'VietRoute Travel', '#1E3A8A', '#0EA5E9', 'grid_commerce', 'Geometric Sans', 'Khám phá hành trình bản địa được thiết kế riêng', 'Lịch trình tour, bộ lọc điểm đến, bảng giá theo mùa và yêu cầu tour đoàn.', ['Tour trong nước', 'Quốc tế', 'Combo', 'Cẩm nang'], false],
    ['WEB08', 'Spa', 'Lotus Calm Spa', '#3F3F46', '#0D9488', 'minimal_studio', 'Serif Editorial', 'Chăm sóc thân – tâm – trí bằng liệu trình tự nhiên', 'Danh mục liệu trình, bảng giá combo, chuyên viên và đặt lịch hẹn online.', ['Liệu trình', 'Bảng giá', 'Đội ngũ', 'Đặt lịch'], true],
    ['WEB09', 'Beauty Clinic', 'Aura Aesthetic Clinic', '#312E81', '#EC4899', 'split_hero', 'Inter', 'Chuẩn y khoa & phác đồ làm đẹp cá nhân hóa', 'Dịch vụ thẩm mỹ, công nghệ, bác sĩ phụ trách và đặt lịch tư vấn bảo mật.', ['Dịch vụ', 'Bác sĩ', 'Công nghệ', 'Hỏi đáp'], false],
    ['WEB10', 'Healthcare', 'MedCore Clinic', '#0C4A6E', '#155EEF', 'split_hero', 'Inter', 'Chăm sóc sức khỏe toàn diện cho gia đình hiện đại', 'Chuyên khoa, lịch khám bác sĩ, tra cứu gói khám tổng quát và đặt hẹn.', ['Chuyên khoa', 'Bác sĩ', 'Gói khám', 'Đặt lịch'], false],
    ['WEB11', 'Dental', 'SmileCraft Dental', '#0F172A', '#06B6D4', 'minimal_studio', 'Geometric Sans', 'Nha khoa kỹ thuật số nhẹ nhàng & chính xác', 'Niềng răng, cấy ghép, bảng giá minh bạch và hình ảnh quy trình.', ['Dịch vụ', 'Bảng giá', 'Bác sĩ', 'Liên hệ'], false],
    ['WEB12', 'Real Estate', 'Vesta Residences', '#18181B', '#B45309', 'split_hero', 'Serif Editorial', 'Không gian sống tinh tuyển & giá trị đầu tư bền vững', 'Tổng quan dự án, mặt bằng, tiến độ xây dựng, chính sách bán hàng và tải brochure.', ['Tổng quan', 'Vị trí', 'Mặt bằng', 'Tiến độ', 'Đăng ký'], false],
    ['WEB13', 'Rental Property', 'NestKey Living', '#081B33', '#00B8A9', 'grid_commerce', 'Inter', 'Tìm căn hộ dịch vụ & văn phòng cho thuê nhanh', 'Bộ lọc quận/ngân sách/diện tích, lịch xem nhà và đăng ký ký gửi.', ['Căn hộ', 'Văn phòng', 'Ký gửi', 'Liên hệ'], false],
    ['WEB14', 'Fashion', 'MONO Studio Fashion', '#111827', '#4B5563', 'grid_commerce', 'Geometric Sans', 'Tối giản hiện đại trong từng đường cắt may', 'Lookbook theo bộ sưu tập, chọn size/màu và giỏ hàng mượt trên mobile.', ['Mới về', 'Bộ sưu tập', 'Lookbook', 'Cửa hàng'], false],
    ['WEB15', 'Cosmetics', 'Botanica Skin Lab', '#1F2937', '#059669', 'grid_commerce', 'Serif Editorial', 'Mỹ phẩm thuần chay được kiểm nghiệm da liễu', 'Phân loại theo loại da, thành phần nổi bật, combo routine và đánh giá.', ['Chăm sóc da', 'Routine', 'Thành phần', 'Khuyến mãi'], false],
    ['WEB16', 'Food', 'Mộc Pantry Foods', '#713F12', '#16A34A', 'grid_commerce', 'Geometric Sans', 'Thực phẩm sạch & đặc sản vùng miền giao tận nơi', 'Danh mục thực phẩm, chứng nhận nguồn gốc, gói định kỳ hàng tuần.', ['Sản phẩm', 'Combo tuần', 'Nguồn gốc', 'Tin tức'], false],
    ['WEB17', 'Nutrition', 'VitalFuel Nutrition', '#14532D', '#0EA5E9', 'split_hero', 'Inter', 'Dinh dưỡng khoa học cho cuộc sống năng động', 'Tư vấn thực đơn theo mục tiêu, sản phẩm bổ sung và bài viết chuyên gia.', ['Mục tiêu', 'Sản phẩm', 'Kiến thức', 'Tư vấn'], false],
    ['WEB18', 'Agriculture', 'AgriViet Fresh Export', '#14532D', '#CA8A04', 'editorial', 'Inter', 'Chuỗi giá trị nông sản Việt đạt chuẩn xuất khẩu', 'Năng lực vùng trồng, quy trình truy xuất, catalogue sản phẩm B2B và liên hệ.', ['Sản phẩm', 'Vùng trồng', 'Tiêu chuẩn', 'Xuất khẩu'], false],
    ['WEB19', 'Manufacturing', 'AlphaMech Industry', '#0F172A', '#EA580C', 'saas_dashboard', 'Mono Tech', 'Năng lực sản xuất chính xác & gia công quy mô lớn', 'Hệ thống máy móc, tiêu chuẩn QA, năng lực nhà máy và form yêu cầu RFQ.', ['Năng lực', 'Nhà máy', 'Sản phẩm', 'Yêu cầu báo giá'], false],
    ['WEB20', 'Import Export', 'GlobalGate Trading', '#081B33', '#155EEF', 'split_hero', 'Inter', 'Kết nối thương mại hai chiều Việt Nam – Quốc tế', 'Danh mục hàng xuất nhập khẩu, chứng từ, đối tác thị trường và yêu cầu mẫu.', ['Ngành hàng', 'Thị trường', 'Quy trình', 'Liên hệ'], false],
    ['WEB21', 'Logistics', 'SwiftChain Logistics', '#0B2545', '#00B8A9', 'saas_dashboard', 'Mono Tech', 'Vận chuyển nội địa & quốc tế minh bạch từng chặng', 'Ước tính cước vận chuyển, mạng lưới tuyến đường, dịch vụ kho bãi.', ['Dịch vụ', 'Tuyến đường', 'Tính cước', 'Liên hệ'], false],
    ['WEB22', 'Furniture', 'Sora Living Furniture', '#292524', '#92400E', 'editorial', 'Serif Editorial', 'Nội thất gỗ tối giản nâng niu không gian sống', 'Danh mục theo phòng, dự án thi công thực tế, thư viện vật liệu.', ['Sản phẩm', 'Không gian', 'Dự án', 'Showroom'], false],
    ['WEB23', 'Construction', 'BuildCore Design & Build', '#1E293B', '#D97706', 'split_hero', 'Inter', 'Thiết kế & thi công trọn gói đúng tiến độ', 'Hồ sơ năng lực, công trình tiêu biểu, quy trình giám sát và dự toán.', ['Dịch vụ', 'Công trình', 'Quy trình', 'Báo giá'], false],
    ['WEB24', 'Education', 'HocHanh Learning Hub', '#081B33', '#155EEF', 'saas_dashboard', 'Inter', 'Nền tảng học tập số trực quan & đo lường tiến bộ', 'Danh mục khóa học, lộ trình học, giáo viên và đăng ký học thử.', ['Khóa học', 'Lộ trình', 'Giảng viên', 'Học thử'], false],
    ['WEB25', 'Recruitment', 'TalentBridge HR', '#172554', '#00B8A9', 'saas_dashboard', 'Inter', 'Kết nối doanh nghiệp & nhân sự chất lượng cao', 'Danh sách việc làm, lọc theo ngành/mức lương, nộp CV nhanh.', ['Việc làm', 'Doanh nghiệp', 'Ứng viên', 'Blog HR'], false],
    ['WEB26', 'Legal Consulting', 'LexTrust Advisory', '#111827', '#854D0E', 'minimal_studio', 'Serif Editorial', 'Tư vấn pháp lý doanh nghiệp chuẩn xác & bảo mật', 'Lĩnh vực hành nghề, đội ngũ luật sư, bài viết pháp luật và đặt lịch tư vấn.', ['Lĩnh vực', 'Luật sư', 'Kiến thức', 'Đặt hẹn'], false],
    ['WEB27', 'Automotive', 'DriveOne Auto', '#09090B', '#DC2626', 'grid_commerce', 'Geometric Sans', 'Showroom xe & dịch vụ chăm sóc chuyên sâu', 'Danh sách dòng xe, so sánh thông số, ước tính trả góp và đặt lịch lái thử.', ['Dòng xe', 'Khuyến mãi', 'Lái thử', 'Dịch vụ'], false],
    ['WEB28', 'Technology', 'CloudPulse SaaS', '#081B33', '#155EEF', 'saas_dashboard', 'Mono Tech', 'Nền tảng phần mềm B2B hiện đại sẵn sàng mở rộng', 'Hero sản phẩm, feature showcase, bảng giá theo seat, tài liệu API và FAQ.', ['Tính năng', 'Bảng giá', 'Tài liệu', 'Dùng thử'], false],
    ['WEB29', 'E-commerce', 'NexMall Multi-Brand', '#0F172A', '#155EEF', 'grid_commerce', 'Inter', 'Siêu thị thương mại điện tử đa ngành hàng tốc độ cao', 'Banner chiến dịch, bộ lọc thông minh, flash sale và luồng giỏ hàng tối ưu chuyển đổi.', ['Danh mục', 'Bán chạy', 'Khuyến mãi', 'Tài khoản'], true],
    ['WEB30', 'Landing Page', 'LaunchKit Conversion', '#081B33', '#00B8A9', 'minimal_studio', 'Geometric Sans', 'Landing page tập trung chuyển đổi cho chiến dịch Ads', 'Cấu trúc AIDA rõ ràng, form đăng ký nhanh, bảng so sánh gói và FAQ.', ['Lợi ích', 'Gói giá', 'Hỏi đáp', 'Đăng ký'], false],
  ];

  return specs.map(([code, industryName, name, accentColor, secondaryColor, layoutStyle, fontFamily, heroTitle, heroSub, navItems, isFeaturedDeep], idx) => ({
    id: `TPL-${String(idx + 1).padStart(2, '0')}`,
    code,
    slug: slugify(`${code}-${name}`),
    templateCode: code,
    name,
    industryCode: code,
    industryName,
    accentColor,
    secondaryColor,
    layoutStyle,
    fontFamily,
    tagline: heroSub,
    sampleHeroTitle: heroTitle,
    sampleHeroSubtitle: heroSub,
    sampleNavItems: navItems,
    sampleHighlights: [
      `Thiết kế riêng cho ngành ${industryName}`,
      'Tối ưu Mobile-first & SEO kỹ thuật cơ bản',
      'Cho phép tùy biến màu, font, logo & module ngay trên Web Builder',
    ],
    pageList: ['Trang chủ', ...navItems, 'Chính sách & Điều khoản'],
    includedFeatures: [
      'Giao diện Responsive (Desktop / Tablet / Mobile)',
      'Form thu thập Lead kết nối CRM / Email',
      'Tốc độ tải tối ưu & cấu trúc Heading chuẩn SEO',
      'Hướng dẫn quản trị nội dung cơ bản',
    ],
    optionalModuleIds: ['MOD-01', 'MOD-02', 'MOD-07', 'MOD-08', 'MOD-10', 'MOD-20'],
    technology: 'React / Next.js Ready · Tailwind CSS',
    deliveryDays: isFeaturedDeep ? 10 : 7,
    licensePrice: isFeaturedDeep ? 3900000 : 2500000,
    implementationPrice: isFeaturedDeep ? 12900000 : 8900000,
    subscriptionMonthlyPrice: isFeaturedDeep ? 690000 : 490000,
    maintenanceMonthlyFee: 490000,
    author: 'NEXO Design Studio (Demo)',
    version: '1.2.0',
    livePreviewReady: true,
    isFeaturedDeep,
    updateHistory: [
      { version: '1.2.0', date: '2026-12-20', note: 'Phát hành phiên bản V1.2 hỗ trợ tùy biến màu, font và Live Preview đa thiết bị.' },
    ],
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildMarketingPackages(): MarketingPackageV12[] {
  const rows: Array<[string, MarketingPackageV12['category'], string[], number, number, number, number, number, number, number, number, number]> = [
    ['Social Care Starter', 'social-media', ['Facebook', 'Instagram'], 12, 12, 2, 1500000, 2400000, 1800000, 1200000, 1000000, 5000000],
    ['Social Care Growth', 'social-media', ['Facebook', 'Instagram', 'TikTok'], 20, 20, 6, 2000000, 3800000, 3000000, 3600000, 1500000, 12000000],
    ['SEO Foundation', 'seo', ['Website', 'Google'], 8, 4, 0, 2500000, 4000000, 800000, 0, 2000000, 0],
    ['SEO Authority Scale', 'seo', ['Website', 'Google'], 16, 8, 0, 3500000, 7500000, 1500000, 0, 3000000, 0],
    ['Performance Ads Care', 'advertising', ['Facebook', 'Google', 'TikTok'], 6, 10, 4, 2000000, 1500000, 2000000, 2400000, 4500000, 30000000],
    ['TikTok Short Video Lab', 'video', ['TikTok', 'YouTube', 'Instagram'], 12, 6, 12, 2000000, 2400000, 1200000, 7200000, 1500000, 10000000],
    ['Content Hub Monthly', 'content', ['Website', 'Facebook', 'LinkedIn', 'Email'], 16, 12, 2, 1800000, 4800000, 2200000, 1200000, 1200000, 0],
    ['Phòng Marketing Thuê ngoài S', 'outsourcing', ['Facebook', 'TikTok', 'Website', 'Zalo'], 20, 20, 6, 3500000, 4500000, 3500000, 4000000, 3500000, 15000000],
    ['Phòng Marketing Thuê ngoài Pro', 'outsourcing', ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'Website', 'Google'], 30, 30, 12, 5000000, 7000000, 5500000, 7500000, 5000000, 40000000],
    ['E-commerce Growth Retainer', 'advertising', ['Website', 'Facebook', 'TikTok', 'E-commerce Platforms'], 16, 20, 8, 3000000, 3200000, 3500000, 4800000, 4000000, 50000000],
  ];
  return rows.map(([name, category, channels, posts, designs, videos, sFee, cFee, dFee, vFee, mFee, adBudget], idx) => ({
    id: `MKP-${String(idx + 1).padStart(2, '0')}`,
    code: `NXO-MKP-${String(idx + 1).padStart(2, '0')}`,
    name,
    category,
    targetAudience: idx >= 7 ? 'SME muốn thuê trọn gói phòng Marketing' : 'Doanh nghiệp đang tăng trưởng kênh số',
    channels,
    postsPerMonth: posts,
    designsPerMonth: designs,
    videosPerMonth: videos,
    strategyFee: sFee,
    contentProductionFee: cFee,
    designFee: dFee,
    videoProductionFee: vFee,
    managementFee: mFee,
    recommendedAdBudget: adBudget,
    thirdPartyCostEstimate: Math.round((sFee + cFee) * 0.05),
    taxRate: 8,
    deliverables: [
      `Kế hoạch nội dung ${posts} bài/tháng`,
      `${designs} ấn phẩm thiết kế chuẩn kích thước kênh`,
      videos > 0 ? `${videos} video ngắn biên tập hoàn chỉnh` : 'Báo cáo hiệu suất & tối ưu hàng tháng',
      'Báo cáo tách riêng Phí dịch vụ và Ngân sách Ads (không gộp tính hoa hồng)',
    ],
    durationMonths: 3,
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildCreativeServices(): CreativeServiceV12[] {
  const list: Array<[string, string, number, number, number, boolean]> = [
    ['Brand Strategy Workshop', 'Brand Strategy', 2, 2, 18000000, false],
    ['Brand Naming & Tagline', 'Naming', 8, 3, 9500000, false],
    ['Logo Design Essential', 'Logo', 2, 3, 4500000, true],
    ['Logo & Mini Identity', 'Brand Identity', 3, 4, 12000000, true],
    ['Full Brand Book', 'Brand Book', 2, 4, 28000000, true],
    ['Packaging Design (1 SKU)', 'Packaging', 2, 3, 6500000, true],
    ['Company Catalogue (16 trang)', 'Catalogue', 1, 3, 11000000, true],
    ['Sales Brochure Tri-fold', 'Brochure', 2, 3, 3900000, true],
    ['Product Photography (20 ảnh)', 'Product Photography', 1, 2, 7500000, false],
    ['Brand Video / Highlight 90s', 'Video', 1, 2, 19500000, false],
    ['TVC Commercial Script & Prod', 'TVC', 2, 2, 45000000, false],
    ['Motion Graphics Explainer', 'Motion Graphics', 1, 2, 12500000, true],
    ['Social Design Pack (20 mẫu)', 'Social Design', 2, 3, 5900000, true],
    ['Pitch Deck Presentation (20 slide)', 'Presentation', 1, 3, 6900000, true],
    ['Menu & Print Design F&B', 'Menu Design', 2, 3, 4900000, true],
  ];
  return list.map(([name, category, concepts, revisions, price, printReady], i) => ({
    id: `CRV-${String(i + 1).padStart(2, '0')}`,
    code: `NXO-CRV-${String(i + 1).padStart(2, '0')}`,
    name,
    category,
    conceptsCount: concepts,
    revisionsCount: revisions,
    deliverableFormats: printReady ? ['PDF in ấn', 'SVG', 'PNG', 'Source File (AI/Figma)'] : ['MP4 / JPG / PDF', 'Tài liệu trình bày'],
    sourceFilesIncluded: printReady,
    printReady,
    deliveryDays: price >= 20000000 ? 18 : price >= 10000000 ? 10 : 5,
    usageRights: 'Chuyển giao quyền sử dụng thương mại sau khi thanh toán đủ.',
    rushDeliveryFee: Math.round(price * 0.25),
    basePrice: price,
    costPrice: Math.round(price * 0.55),
    summary: `Dịch vụ ${category} triển khai theo Creative Brief chuẩn, rõ số concept và số lần chỉnh sửa.`,
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildAiServices(): AiServiceV12[] {
  const list: Array<[string, string, number, number, number, string[]]> = [
    ['AI Website Chatbot', 'Chatbot', 3500000, 1200000, 400000, ['Website', 'Landing Page']],
    ['AI Sales Assistant', 'Sales AI', 6500000, 1900000, 600000, ['Website', 'Zalo', 'Facebook']],
    ['AI Customer Support Desk', 'Support AI', 7500000, 2200000, 750000, ['Website', 'Email', 'Ticket']],
    ['AI Content Assistant', 'Content AI', 2900000, 990000, 350000, ['Web App', 'CMS']],
    ['AI Marketing Assistant', 'Marketing AI', 4900000, 1500000, 500000, ['Facebook', 'Website', 'Email']],
    ['AI Knowledge Base (RAG)', 'Knowledge AI', 9500000, 2500000, 900000, ['Nội bộ', 'Website']],
    ['AI Document Processing (OCR)', 'Document AI', 8500000, 2400000, 1100000, ['API', 'Dashboard']],
    ['AI Business Reporting', 'Analytics AI', 6900000, 1800000, 600000, ['Dashboard', 'Email']],
    ['AI Voice Receptionist', 'Voice AI', 14500000, 3500000, 1800000, ['Tổng đài', 'WebRTC']],
    ['Workflow Automation Setup', 'Automation', 4500000, 990000, 200000, ['Webhook', 'CRM', 'Sheets']],
    ['n8n Integration & Hosting', 'n8n', 5500000, 1200000, 300000, ['n8n', 'REST API']],
    ['Social Publishing Automation', 'Automation', 3900000, 890000, 250000, ['Facebook', 'Instagram', 'TikTok']],
    ['ERP Automation Connector', 'ERP AI', 12000000, 2900000, 650000, ['NEXO ERP', 'API']],
    ['E-commerce Order Automation', 'Automation', 6500000, 1600000, 400000, ['Website', 'Shopee/Lazada']],
    ['AI Executive Copilot (Demo)', 'Enterprise AI', 18000000, 4500000, 1500000, ['Web App', 'Zalo', 'Email']],
  ];
  return list.map(([name, category, setup, monthly, apiEst, channels], i) => ({
    id: `AIS-${String(i + 1).padStart(2, '0')}`,
    code: `NXO-AI-${String(i + 1).padStart(2, '0')}`,
    name,
    category,
    useCase: `Tự động hóa quy trình ${category} cho doanh nghiệp SME.`,
    setupFee: setup,
    implementationFee: Math.round(setup * 0.4),
    monthlyMaintenance: monthly,
    estimatedUsageCostMonthly: apiEst,
    thirdPartyApiCostNote: 'Chi phí token/API bên thứ 3 tính tách biệt theo mức sử dụng thực tế (chưa bắt buộc ở Demo Mode).',
    trainingFeeOptional: 1500000,
    channels,
    humanHandoff: true,
    demoReady: true,
    summary: `Cấu hình linh hoạt theo số người dùng, kênh kết nối và tần suất tự động hóa.`,
    status: 'active',
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: true,
  }));
}

function buildMarketplaceListings(partners: PartnerProfile[]): MarketplaceListing[] {
  const templates: Array<[string, string, MarketplaceListing['serviceType'], MarketplaceListing['sellerType'], number, number, string[]]> = [
    ['Thiết kế Logo thương hiệu tối giản chuẩn in ấn', 'Branding', 'CREATIVE_SERVICE', 'Freelancer', 2500000, 5000000, ['Logo', 'Brand Identity']],
    ['Thiết kế Website Landing Page chuyển đổi cao', 'Website', 'PROJECT', 'Freelancer', 3500000, 6900000, ['React', 'UI/UX']],
    ['Quản trị Fanpage & Lịch nội dung 30 ngày', 'Marketing', 'MARKETING_RETAINER', 'Agency', 4500000, 8500000, ['Content', 'Social Media']],
    ['Tối ưu SEO Technical & Audit Website toàn diện', 'Marketing', 'MARKETING_RETAINER', 'Agency', 5000000, 12000000, ['SEO', 'Analytics']],
    ['Xây dựng luồng tự động hóa n8n kết nối CRM/Zalo', 'AI & Automation', 'MANAGED_SERVICE', 'Technology Partner', 4500000, 9500000, ['n8n', 'Webhook']],
    ['Biên tập 10 video ngắn TikTok / Reels chuyên nghiệp', 'Creative', 'CREATIVE_SERVICE', 'Freelancer', 4000000, 7500000, ['Video', 'Motion']],
    ['Cấu hình & tối ưu máy chủ Linux VPS / Cloud', 'Cloud & Hosting', 'MANAGED_SERVICE', 'Service Provider', 1500000, 3500000, ['Linux', 'DevOps']],
    ['Thiết kế Profile / Catalogue doanh nghiệp 16 trang', 'Branding', 'CREATIVE_SERVICE', 'Agency', 6500000, 11500000, ['Print', 'Figma']],
    ['Triển khai AI Chatbot chăm sóc khách hàng trên Web', 'AI & Automation', 'SAAS', 'Technology Partner', 4900000, 9900000, ['AI', 'Chatbot']],
    ['Thiết kế UI/UX App Mobile trên Figma chuẩn Design System', 'Website', 'PROJECT', 'Freelancer', 8500000, 16500000, ['UI/UX', 'Figma']],
  ];

  const listings: MarketplaceListing[] = [];
  for (let i = 0; i < 30; i++) {
    const base = templates[i % templates.length];
    const partner = partners[i % Math.max(1, partners.length)];
    const sellerId = partner?.id || `PP-${String((i % 10) + 1).padStart(3, '0')}`;
    const sellerName = partner?.displayName || `Đối tác Demo ${i + 1}`;
    const variantSuffix = i < 10 ? '' : i < 20 ? ' — Gói Chuyên sâu' : ' — Triển khai Nhanh';
    const priceScale = i < 10 ? 1 : i < 20 ? 1.25 : 0.9;
    const basicP = Math.round((base[4] * priceScale) / 100000) * 100000;
    const stdP = Math.round((base[5] * priceScale) / 100000) * 100000;
    const premP = Math.round(stdP * 1.45 / 100000) * 100000;
    const title = `${base[0]}${variantSuffix}`;
    const listingStatus: MarketplaceListing['listingStatus'] = i >= 26 ? 'Submitted' : 'Published';

    listings.push({
      id: `MKL-${String(i + 1).padStart(3, '0')}`,
      code: `GIG-${String(i + 1).padStart(3, '0')}`,
      slug: slugify(`${title}-${i + 1}`),
      title,
      sellerId,
      sellerName,
      sellerType: base[3],
      ownershipType: base[3] === 'Digital Creator' ? 'PARTNER_DIGITAL_PRODUCT' : 'PARTNER_SERVICE',
      category: base[1],
      serviceType: base[2],
      shortDescription: `Dịch vụ ${base[1]} triển khai bởi ${sellerName} với 3 gói minh bạch Basic / Standard / Premium.`,
      description: `Cung cấp giải pháp ${title.toLowerCase()} theo quy trình nghiệm thu rõ ràng trên NEXO ONE Marketplace. Khách hàng điền Brief, xác nhận phạm vi và theo dõi tiến độ từng bước.`,
      serviceArea: partner?.province || 'Toàn quốc (Remote)',
      skills: base[6],
      platformFeePct: 15,
      capacityPerMonth: 5 + (i % 6),
      packages: [
        {
          tier: 'Basic',
          title: 'Basic — Khởi đầu nhanh',
          price: basicP,
          deliveryDays: 3 + (i % 3),
          revisions: 2,
          deliverables: ['1 phương án chính', 'File bàn giao chuẩn PNG/JPG/PDF', '2 lần chỉnh sửa'],
          sourceFiles: false,
        },
        {
          tier: 'Standard',
          title: 'Standard — Phổ biến nhất',
          price: stdP,
          deliveryDays: 5 + (i % 4),
          revisions: 4,
          deliverables: ['2 phương án lựa chọn', 'Đầy đủ định dạng bàn giao', '4 lần chỉnh sửa'],
          sourceFiles: false,
        },
        {
          tier: 'Premium',
          title: 'Premium — Trọn gói Source File',
          price: premP,
          deliveryDays: 7 + (i % 5),
          revisions: 6,
          deliverables: ['3 phương án chuyên sâu', 'Kèm Source File chỉnh sửa', 'Mini Guide / Hướng dẫn bàn giao'],
          sourceFiles: true,
        },
      ],
      addons: [
        { id: `ADD-${i}-1`, name: 'Giao nhanh ưu tiên (-48h)', price: 800000, deliveryDaysDelta: -2 },
        { id: `ADD-${i}-2`, name: 'Thêm 1 phương án đề xuất', price: 1200000, deliveryDaysDelta: 1 },
        { id: `ADD-${i}-3`, name: 'Gói hỗ trợ chỉnh sửa thêm 30 ngày', price: 900000, deliveryDaysDelta: 0 },
      ],
      buyerRequirements: [
        'Tên thương hiệu / dự án và lĩnh vực hoạt động',
        'Mục tiêu chính & đối tượng khách hàng mục tiêu',
        'Tài liệu tham khảo hoặc mẫu yêu thích (nếu có)',
      ],
      faqs: [
        { q: 'Khi nào nền tảng giải ngân cho đối tác?', a: 'Chỉ sau khi khách hàng xác nhận nghiệm thu đạt yêu cầu (hoặc hết thời gian chờ đối soát Demo).' },
        { q: 'Có xuất hóa đơn hay hợp đồng không?', a: 'Trong Demo Mode bạn có thể xuất phiếu yêu cầu/báo giá PDF; bản chính thức cần cấu hình thông tin pháp nhân.' },
      ],
      portfolioLinks: ['https://example.com/portfolio-demo'],
      rating: Number((4.5 + (i % 5) * 0.1).toFixed(1)),
      reviewsCount: 4 + (i % 14),
      completedOrders: 3 + (i % 18),
      listingStatus,
      approvedBy: listingStatus === 'Published' ? 'Admin (Demo)' : undefined,
      approvedAt: listingStatus === 'Published' ? NOW : undefined,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      isDemo: true,
    });
  }
  return listings;
}

function buildMarketplaceOrders(listings: MarketplaceListing[], orgs: Organization[]): MarketplaceOrder[] {
  const statuses: MarketplaceOrder['orderStatus'][] = [
    'In Progress',
    'Delivered',
    'Completed',
    'Waiting Seller Acceptance',
    'Completed',
    'Disputed',
    'Revision Requested',
    'Accepted',
    'Completed',
    'In Progress',
    'Delivered',
    'Awaiting Requirements',
    'Completed',
    'Pending Payment',
    'Completed',
  ];
  return statuses.map((orderStatus, i) => {
    const listing = listings[i % Math.max(1, listings.length)];
    const org = orgs[i % Math.max(1, orgs.length)];
    const tier = i % 3 === 0 ? 'Standard' : i % 3 === 1 ? 'Basic' : 'Premium';
    const pkg = listing.packages.find((p) => p.tier === tier) || listing.packages[0];
    const gmv = pkg.price;
    const feePct = listing.platformFeePct || 15;
    const feeAmt = Math.round((gmv * feePct) / 100);
    const affiliateAmt = i % 3 === 0 ? Math.round(feeAmt * 0.2) : 0;
    return {
      id: `MKO-${String(i + 1).padStart(3, '0')}`,
      code: `MKT-ORD-${2001 + i}`,
      listingId: listing.id,
      listingTitle: listing.title,
      sellerId: listing.sellerId,
      sellerName: listing.sellerName,
      buyerOrgId: org?.id || 'ORG-ROAR',
      buyerName: org?.name || 'Khách hàng Demo',
      buyerEmail: org?.email || 'demo@example.com',
      packageTier: tier,
      selectedAddonNames: [],
      brief: `Yêu cầu triển khai ${listing.title} cho chiến dịch Q1/2027 (Demo).`,
      gmvAmount: gmv,
      platformFeePct: feePct,
      platformFeeAmount: feeAmt,
      sellerPayableAmount: gmv - feeAmt,
      affiliateCommissionAmount: affiliateAmt,
      affiliateSource: affiliateAmt > 0 ? 'from_platform_fee' : 'none',
      netPlatformContribution: feeAmt - affiliateAmt,
      orderStatus,
      deliveryUrl: orderStatus === 'Delivered' || orderStatus === 'Completed' ? 'https://preview.example.com/delivery' : undefined,
      revisionCount: orderStatus === 'Revision Requested' ? 1 : 0,
      timeline: [
        { time: NOW, label: `Khởi tạo đơn hàng Marketplace (${tier})`, actor: org?.name || 'Khách hàng' },
        { time: NOW, label: `Trạng thái hiện tại: ${orderStatus}`, actor: 'Hệ thống (Demo)' },
      ],
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      isDemo: true,
    };
  });
}

function buildPartnerWebsiteThemes(): PartnerWebsiteTheme[] {
  return [
    { id: 'PWT-01', code: 'CONSULTANT', name: 'Personal Consultant', description: 'Tập trung thương hiệu cá nhân, kinh nghiệm & lịch đặt tư vấn 1-1.', layoutKey: 'consultant', defaultPrimaryColor: '#081B33', defaultAccentColor: '#155EEF', recommendedFor: 'Chuyên gia tư vấn / CTV' },
    { id: 'PWT-02', code: 'RESELLER', name: 'Technology Reseller', description: 'Trang bán gói tên miền, hosting, email và phần mềm SaaS.', layoutKey: 'reseller', defaultPrimaryColor: '#081B33', defaultAccentColor: '#00B8A9', recommendedFor: 'Đại lý / Reseller' },
    { id: 'PWT-03', code: 'AGENCY', name: 'Digital Agency', description: 'Trưng bày portfolio, đội ngũ và gói dịch vụ dự án.', layoutKey: 'agency', defaultPrimaryColor: '#0F172A', defaultAccentColor: '#155EEF', recommendedFor: 'Agency / Studio' },
    { id: 'PWT-04', code: 'FREELANCER', name: 'Freelancer Portfolio', description: 'Hồ sơ năng lực, dịch vụ niêm yết (Gigs) và đánh giá.', layoutKey: 'freelancer', defaultPrimaryColor: '#18181B', defaultAccentColor: '#0D9488', recommendedFor: 'Freelancer / Designer / Dev' },
    { id: 'PWT-05', code: 'REGIONAL', name: 'Regional Partner', description: 'Khu vực phụ trách, giải pháp SME địa phương và liên hệ.', layoutKey: 'regional', defaultPrimaryColor: '#0B2545', defaultAccentColor: '#2970FF', recommendedFor: 'Đối tác khu vực' },
    { id: 'PWT-06', code: 'SOLUTIONS', name: 'Business Solutions', description: 'Trang đích tư vấn ERP, Marketing & Chuyển đổi số.', layoutKey: 'solutions', defaultPrimaryColor: '#081B33', defaultAccentColor: '#155EEF', recommendedFor: 'Strategic Partner' },
  ];
}

function buildProductTemplateAssignments(products: Product[]): Record<string, ServiceDetailTemplateKey> {
  const map: Record<string, ServiceDetailTemplateKey> = {};
  const byType: Record<string, ServiceDetailTemplateKey> = {
    DOMAIN: 'DomainDetailTemplate',
    HOSTING: 'HostingDetailTemplate',
    CLOUD_SERVER: 'CloudServerDetailTemplate',
    EMAIL_LICENSE: 'EmailDetailTemplate',
    SAAS: 'SoftwareDetailTemplate',
    PROJECT: 'WebsiteDetailTemplate',
    MARKETING_RETAINER: 'MarketingDetailTemplate',
    CREATIVE_SERVICE: 'BrandingDetailTemplate',
    MANAGED_SERVICE: 'ManagedITDetailTemplate',
    DIGITAL_DOWNLOAD: 'DigitalDownloadTemplate',
    CONSULTING: 'ConsultingDetailTemplate',
    CUSTOM_QUOTE: 'ERPDetailTemplate',
  };
  for (const p of products) {
    if (p.name.toLowerCase().includes('erp')) map[p.id] = 'ERPDetailTemplate';
    else if (p.name.toLowerCase().includes('ai') || p.name.toLowerCase().includes('chatbot')) map[p.id] = 'AIServiceDetailTemplate';
    else map[p.id] = byType[p.serviceType] || 'SoftwareDetailTemplate';
  }
  return map;
}

export function buildV12Extension(ctx: {
  partnerProfiles: PartnerProfile[];
  organizations: Organization[];
  subscriptions: Subscription[];
  products: Product[];
}): V12DatabaseExtension {
  const domainExtensions = buildDomainExtensions();
  const hostingPlans = buildHostingPlans();
  const cloudPresets = buildCloudPresets();
  const emailPlans = buildEmailPlans();
  const websiteModules = buildWebsiteModules();
  const websiteTemplates = buildWebsiteTemplates();
  const marketingPackages = buildMarketingPackages();
  const creativeServices = buildCreativeServices();
  const aiServices = buildAiServices();
  const marketplaceListings = buildMarketplaceListings(ctx.partnerProfiles);
  const marketplaceOrders = buildMarketplaceOrders(marketplaceListings, ctx.organizations);
  const partnerWebsiteThemes = buildPartnerWebsiteThemes();

  const customOffers: CustomOffer[] = Array.from({ length: 10 }, (_, i) => {
    const l = marketplaceListings[i % marketplaceListings.length];
    const org = ctx.organizations[i % Math.max(1, ctx.organizations.length)];
    return {
      id: `COF-${String(i + 1).padStart(3, '0')}`,
      code: `OFF-${1001 + i}`,
      buyerOrgId: org?.id || 'ORG-ROAR',
      buyerName: org?.name || 'Khách hàng Demo',
      sellerId: l.sellerId,
      sellerName: l.sellerName,
      title: `Đề xuất riêng: ${l.title}`,
      scope: 'Tùy chỉnh phạm vi và tiến độ theo yêu cầu cụ thể.',
      amount: 6000000 + i * 1200000,
      deliveryDays: 7 + (i % 7),
      offerStatus: i < 4 ? 'sent' : i < 8 ? 'accepted' : 'declined',
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      isDemo: true,
    };
  });

  const reviewRequests: ReviewRequest[] = Array.from({ length: 10 }, (_, i) => {
    const ord = marketplaceOrders[i % marketplaceOrders.length];
    return {
      id: `RVW-${String(i + 1).padStart(3, '0')}`,
      code: `REV-${1001 + i}`,
      marketplaceOrderId: ord.id,
      listingId: ord.listingId,
      sellerId: ord.sellerId,
      buyerOrgId: ord.buyerOrgId,
      rating: 4 + (i % 2),
      comment: 'Bàn giao đúng hạn, trao đổi rõ ràng và sản phẩm sát với Brief đã chốt (Demo).',
      verifiedPurchase: true,
      reviewStatus: i < 8 ? 'published' : 'pending',
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      isDemo: true,
    };
  });

  const sellerSettlements: SellerSettlement[] = Array.from({ length: 10 }, (_, i) => {
    const ord = marketplaceOrders[i % marketplaceOrders.length];
    return {
      id: `SST-${String(i + 1).padStart(3, '0')}`,
      code: `SET-${3001 + i}`,
      sellerId: ord.sellerId,
      sellerName: ord.sellerName,
      marketplaceOrderId: ord.id,
      gmvAmount: ord.gmvAmount,
      platformFeeAmount: ord.platformFeeAmount,
      netPayableAmount: ord.sellerPayableAmount,
      settlementStatus: i < 4 ? 'paid' : i < 8 ? 'eligible' : 'on_hold',
      paidAt: i < 4 ? NOW : undefined,
      reference: `Đối soát đơn ${ord.code} (Demo)`,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      isDemo: true,
    };
  });

  const disputeCases: DisputeCase[] = Array.from({ length: 5 }, (_, i) => {
    const ord = marketplaceOrders[i % marketplaceOrders.length];
    return {
      id: `DSP-${String(i + 1).padStart(3, '0')}`,
      code: `TRCH-${501 + i}`,
      marketplaceOrderId: ord.id,
      buyerOrgId: ord.buyerOrgId,
      sellerId: ord.sellerId,
      sellerName: ord.sellerName,
      reason: i % 2 === 0 ? 'Chậm tiến độ bàn giao so với thỏa thuận.' : 'Yêu cầu chỉnh sửa chưa đạt tiêu chí nghiệm thu.',
      amountInDispute: ord.gmvAmount,
      disputeStatus: i < 2 ? 'open' : i < 4 ? 'investigating' : 'resolved_release',
      resolutionNote: i === 4 ? 'Đã thống nhất bàn giao bản sửa v2 và giải phóng thanh toán Demo.' : undefined,
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      isDemo: true,
    };
  });

  const customerOwnerships: CustomerOwnershipRecord[] = ctx.subscriptions.slice(0, 12).map((sub, i) => {
    const orig = ctx.partnerProfiles[i % Math.max(1, ctx.partnerProfiles.length)];
    const cur = ctx.partnerProfiles[(i + 1) % Math.max(1, ctx.partnerProfiles.length)];
    return {
      id: `OWN-${String(i + 1).padStart(3, '0')}`,
      code: `OWN-${sub.code}`,
      organizationId: sub.organizationId,
      subscriptionId: sub.id,
      originalReferralPartnerId: orig?.id,
      originalSalesPartnerId: orig?.id,
      currentAccountManagerId: cur?.id,
      currentServicePartnerId: orig?.id,
      renewalPartnerId: i % 3 === 0 ? cur?.id : orig?.id,
      customerSuccessManagerId: cur?.id,
      renewalPolicy:
        i % 5 === 0
          ? 'shared_commission'
          : i % 5 === 1
            ? 'current_account_manager'
            : i % 5 === 2
              ? 'no_renewal_commission'
              : 'original_partner',
      commissionExpiresAt: addDaysIso(NOW, 365),
      sharedSplitPct: i % 5 === 0 ? { original: 60, current: 40 } : undefined,
      history: [],
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      isDemo: true,
    };
  });

  return {
    domainExtensions,
    hostingPlans,
    cloudPresets,
    emailPlans,
    websiteModules,
    websiteTemplates,
    marketingPackages,
    creativeServices,
    aiServices,
    marketplaceListings,
    marketplaceOrders,
    customOffers,
    reviewRequests,
    sellerSettlements,
    disputeCases,
    partnerWebsiteThemes,
    customerOwnerships,
    parentOrderGroups: [],
    domainSearchHistory: [],
    favoriteDomains: [],
    savedExpertIds: [],
    productTemplateAssignments: buildProductTemplateAssignments(ctx.products),
  };
}
