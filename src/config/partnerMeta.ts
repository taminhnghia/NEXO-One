import type { PartnerLevelV11, PartnerTypeCode } from '../types/v11';

export interface PartnerTypeMeta {
  code: PartnerTypeCode;
  slug: string;
  label: string;
  labelEn: string;
  network: 'sales' | 'delivery' | 'both';
  summary: string;
  commissionNote: string;
}

export const PARTNER_TYPE_LIST: PartnerTypeMeta[] = [
  { code: 'PT01', slug: 'affiliate', label: 'Affiliate', labelEn: 'Affiliate Partner', network: 'sales', summary: 'Chia sẻ liên kết giới thiệu, mã coupon và QR để nhận hoa hồng tự động theo đơn hàng đủ điều kiện.', commissionNote: '5% – 30% tùy sản phẩm' },
  { code: 'PT02', slug: 'collaborators', label: 'Referral Collaborator', labelEn: 'Referral Collaborator', network: 'sales', summary: 'Giới thiệu đầu mối khách hàng doanh nghiệp, đội ngũ NEXO ONE tư vấn và chốt hợp đồng.', commissionNote: '5% – 15% đơn đầu' },
  { code: 'PT03', slug: 'collaborators', label: 'Sales Collaborator', labelEn: 'Sales Collaborator', network: 'sales', summary: 'Trực tiếp tư vấn, tạo báo giá trong phạm vi và phối hợp cùng kỹ thuật NEXO ONE để chốt đơn.', commissionNote: '10% – 20% + gia hạn' },
  { code: 'PT04', slug: 'collaborators', label: 'Sales Consultant', labelEn: 'Sales Consultant', network: 'sales', summary: 'Chuyên gia tư vấn giải pháp số, ERP và chuyển đổi số cho doanh nghiệp SME.', commissionNote: 'Theo hợp đồng' },
  { code: 'PT05', slug: 'resellers', label: 'Reseller / Đại lý', labelEn: 'Authorized Reseller', network: 'sales', summary: 'Phân phối dịch vụ theo bảng giá đại lý, chiết khấu theo sản lượng và quản lý khách hàng riêng.', commissionNote: 'Chiết khấu bán buôn' },
  { code: 'PT06', slug: 'agencies', label: 'Agency Partner', labelEn: 'Agency Partner', network: 'both', summary: 'Hợp tác hai chiều: vừa phân phối giải pháp, vừa nhận triển khai dự án bằng đội ngũ riêng.', commissionNote: 'Hoa hồng + phí dự án' },
  { code: 'PT07', slug: 'freelancers', label: 'Freelancer', labelEn: 'Independent Freelancer', network: 'delivery', summary: 'Nhận Work Order chuyên môn theo giờ, ngày, sản phẩm hoặc mốc bàn giao.', commissionNote: 'Phí dịch vụ thỏa thuận' },
  { code: 'PT08', slug: 'service-providers', label: 'Solution Partner', labelEn: 'Solution Partner', network: 'both', summary: 'Đồng thiết kế và triển khai các giải pháp ngành chuyên sâu trên nền tảng NEXO ONE.', commissionNote: 'Chia sẻ theo hợp đồng' },
  { code: 'PT09', slug: 'technology', label: 'Technology Partner', labelEn: 'Technology Partner', network: 'delivery', summary: 'Tích hợp API, phần mềm, cổng kết nối và hạ tầng công nghệ cùng hệ sinh thái NEXO ONE.', commissionNote: 'Thỏa thuận tích hợp' },
  { code: 'PT10', slug: 'service-providers', label: 'Service Provider', labelEn: 'Service Provider', network: 'delivery', summary: 'Đơn vị cung ứng dịch vụ kỹ thuật, nội dung, marketing, chụp ảnh và vận hành.', commissionNote: 'Đơn giá dịch vụ' },
  { code: 'PT11', slug: 'service-providers', label: 'Supplier', labelEn: 'Supplier', network: 'delivery', summary: 'Nhà cung cấp hạ tầng, tên miền, license phần mềm và tài nguyên đầu vào.', commissionNote: 'Bảng giá cung ứng' },
  { code: 'PT12', slug: 'white-label', label: 'White Label Partner', labelEn: 'White Label Partner', network: 'sales', summary: 'Sử dụng hạ tầng NEXO ONE dưới thương hiệu riêng (cấu hình preview trong V1.1).', commissionNote: 'Giá sỉ White Label' },
  { code: 'PT13', slug: 'regional', label: 'Strategic Partner', labelEn: 'Strategic Partner', network: 'both', summary: 'Liên minh chiến lược cấp hệ sinh thái, đồng phát triển khách hàng trọng điểm.', commissionNote: 'Hợp đồng chiến lược' },
  { code: 'PT14', slug: 'regional', label: 'Regional Partner', labelEn: 'Regional Partner', network: 'both', summary: 'Đại diện phát triển thị trường và hỗ trợ triển khai tại từng tỉnh/thành hoặc khu vực.', commissionNote: 'Hoa hồng khu vực' },
  { code: 'PT15', slug: 'academy', label: 'Training Partner', labelEn: 'Training Partner', network: 'delivery', summary: 'Đơn vị đào tạo, giảng viên và đối tác triển khai học viện chuyển đổi số.', commissionNote: 'Theo khóa / học viên' },
];

export const PARTNER_TYPE_MAP: Record<PartnerTypeCode, PartnerTypeMeta> = PARTNER_TYPE_LIST.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<PartnerTypeCode, PartnerTypeMeta>
);

export const PARTNER_LEVEL_META: Record<PartnerLevelV11, { label: string; minRevenue: number; bonusPct: number; color: string }> = {
  Registered: { label: 'Registered', minRevenue: 0, bonusPct: 0, color: '#667085' },
  Bronze: { label: 'Bronze', minRevenue: 50000000, bonusPct: 1, color: '#9A6B3E' },
  Silver: { label: 'Silver', minRevenue: 150000000, bonusPct: 2, color: '#64748B' },
  Gold: { label: 'Gold', minRevenue: 350000000, bonusPct: 3, color: '#B45309' },
  Platinum: { label: 'Platinum', minRevenue: 700000000, bonusPct: 4, color: '#155EEF' },
  Diamond: { label: 'Diamond', minRevenue: 1500000000, bonusPct: 5, color: '#00B8A9' },
  Strategic: { label: 'Strategic', minRevenue: 3000000000, bonusPct: 6, color: '#081B33' },
};

export const DELIVERY_ROLE_NAMES: string[] = [
  'Website Developer',
  'Frontend Developer',
  'Backend Developer',
  'Mobile Developer',
  'UI/UX Designer',
  'Graphic Designer',
  'Branding Specialist',
  'Content Writer',
  'Copywriter',
  'SEO Specialist',
  'Facebook Ads Specialist',
  'Google Ads Specialist',
  'TikTok Specialist',
  'Photographer',
  'Videographer',
  'Video Editor',
  'Motion Designer',
  'AI Specialist',
  'Automation Specialist',
  'ERP Consultant',
  'ERP Implementer',
  'IT Support',
  'Cloud Engineer',
  'Data Analyst',
  'Business Analyst',
  'Project Manager',
  'Trainer',
  'Translator',
  'E-commerce Operator',
  'Livestream Specialist',
];
