export const BRAND = {
  name: 'NEXO ONE',
  code: 'NXO',
  version: 'V1.2.1',
  repoName: 'NEXO-One',
  taglineVi: 'Một nền tảng. Mọi giải pháp.',
  taglineEn: 'One Platform. Every Solution.',
  heroVi: 'Một nền tảng cho mọi nhu cầu công nghệ.',
  heroEn: 'One Platform for Every Technology Need.',
  colors: {
    primaryNavy: '#081B33',
    primaryBlue: '#155EEF',
    secondaryBlue: '#2970FF',
    accentTeal: '#00B8A9',
    white: '#FFFFFF',
    background: '#F7F9FC',
    lightBlue: '#EFF5FF',
    heading: '#101828',
    bodyText: '#344054',
    mutedText: '#667085',
    border: '#E4E7EC',
    success: '#16A34A',
    warning: '#F59E0B',
    error: '#DC2626',
  },
  contactDefaults: {
    hotline: 'Chưa cấu hình (Demo)',
    supportEmail: 'support@example.com',
    salesEmail: 'sales@example.com',
    address: 'Thông tin địa chỉ cấu hình tại Admin > System Settings',
    workingHours: 'T2 – T6, 08:30 – 17:30 (GMT+7)',
  },
} as const;

export const STORAGE_KEY = 'nexo_one_db_v1';
export const BACKUP_KEY = 'nexo_one_db_v1_backup_before_v2';
export const BACKUP_KEY_V12 = 'nexo_one_db_v1_backup_before_v3';
export const SCHEMA_VERSION = 3;
export const DEMO_MODE = true;
