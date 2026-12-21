/**
 * Migration classification planner (DRY-RUN ONLY — does not mutate live DB).
 * Separates NEXO ONE seed records into:
 *  - Group A: Permanent master data (safe to migrate after verification)
 *  - Group B: Business data requiring explicit owner approval before publishing
 *  - Group C: Demo-only records strictly EXCLUDED from production
 */
export type MigrationGroup = 'A_MASTER' | 'B_NEEDS_APPROVAL' | 'C_DEMO_EXCLUDED';

export interface MigrationPlanEntry {
  collection: string;
  group: MigrationGroup;
  description: string;
  includeInProduction: boolean;
}

export const NEXO_MIGRATION_PLAN: MigrationPlanEntry[] = [
  {
    collection: 'products',
    group: 'A_MASTER',
    description: 'Danh mục sản phẩm / dịch vụ cốt lõi (chỉ publish các mục đã duyệt giá)',
    includeInProduction: true,
  },
  {
    collection: 'priceLists',
    group: 'B_NEEDS_APPROVAL',
    description: 'Bảng giá & mức thuế VAT (bắt buộc owner duyệt priceApproved=true trước khi mở bán)',
    includeInProduction: false,
  },
  {
    collection: 'systemSettings',
    group: 'A_MASTER',
    description: 'Cấu hình chung không chứa secret (tên thương hiệu, hotline thật sau khi thay placeholder)',
    includeInProduction: true,
  },
  {
    collection: 'featureFlags',
    group: 'A_MASTER',
    description: '24 Feature flags kiểm soát theo môi trường',
    includeInProduction: true,
  },
  {
    collection: 'coupons',
    group: 'B_NEEDS_APPROVAL',
    description: 'Mã giảm giá (không tự động kích hoạt mã demo NEXO10/WELCOME200 trên production)',
    includeInProduction: false,
  },
  {
    collection: 'orders',
    group: 'C_DEMO_EXCLUDED',
    description: 'Đơn hàng mẫu seed (TUYỆT ĐỐI KHÔNG import vào production)',
    includeInProduction: false,
  },
  {
    collection: 'leads',
    group: 'C_DEMO_EXCLUDED',
    description: 'Khách hàng tiềm năng mẫu (TUYỆT ĐỐI KHÔNG import vào production)',
    includeInProduction: false,
  },
  {
    collection: 'quotes',
    group: 'C_DEMO_EXCLUDED',
    description: 'Báo giá mẫu (TUYỆT ĐỐI KHÔNG import vào production)',
    includeInProduction: false,
  },
  {
    collection: 'supportTickets',
    group: 'C_DEMO_EXCLUDED',
    description: 'Ticket hỗ trợ mẫu (TUYỆT ĐỐI KHÔNG import vào production)',
    includeInProduction: false,
  },
  {
    collection: 'auditLogs',
    group: 'C_DEMO_EXCLUDED',
    description: 'Nhật ký mẫu (production chỉ sinh tự động qua thao tác thật)',
    includeInProduction: false,
  },
];

export function buildDryRunMigrationReport() {
  const groupA = NEXO_MIGRATION_PLAN.filter((e) => e.group === 'A_MASTER');
  const groupB = NEXO_MIGRATION_PLAN.filter((e) => e.group === 'B_NEEDS_APPROVAL');
  const groupC = NEXO_MIGRATION_PLAN.filter((e) => e.group === 'C_DEMO_EXCLUDED');
  return {
    mode: 'dry_run',
    generatedAt: new Date().toISOString(),
    summary: {
      groupACount: groupA.length,
      groupBCount: groupB.length,
      groupCCount: groupC.length,
    },
    groupA,
    groupB,
    groupC,
  };
}
