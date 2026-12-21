import type { Locale } from '../../types';

export interface TranslationDict {
  nav: {
    solutions: string;
    services: string;
    products: string;
    industries: string;
    marketplace: string;
    pricing: string;
    resources: string;
    partners: string;
    login: string;
    getStarted: string;
    supportCenter: string;
    systemStatus: string;
    searchPlaceholder: string;
  };
  hero: {
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    ctaTertiary: string;
  };
  common: {
    viewAll: string;
    learnMore: string;
    addToCart: string;
    buyNow: string;
    requestQuote: string;
    consultNow: string;
    save: string;
    cancel: string;
    confirm: string;
    reset: string;
    search: string;
    filter: string;
    sort: string;
    exportCsv: string;
    printPdf: string;
    demoBadge: string;
    backToHome: string;
    noResults: string;
    monthly: string;
    quarterly: string;
    annually: string;
    project: string;
    oneTime: string;
  };
  sections: {
    domainHeading: string;
    domainPlaceholder: string;
    domainButton: string;
    quickActions: string;
    byNeed: string;
    serviceCategories: string;
    ecosystem: string;
    featuredPricing: string;
    aiAdvisor: string;
    industries: string;
    marketplace: string;
    freeTools: string;
    portfolio: string;
    process: string;
    whyNexo: string;
    partnerProgram: string;
    knowledgeHub: string;
    faq: string;
    finalCta: string;
  };
  footer: {
    copyright: string;
    demoNotice: string;
  };
}

const vi: TranslationDict = {
  nav: {
    solutions: 'Giải pháp',
    services: 'Dịch vụ',
    products: 'Sản phẩm',
    industries: 'Ngành nghề',
    marketplace: 'Marketplace',
    pricing: 'Bảng giá',
    resources: 'Tài nguyên',
    partners: 'Đối tác',
    login: 'Đăng nhập',
    getStarted: 'Bắt đầu ngay',
    supportCenter: 'Trung tâm hỗ trợ',
    systemStatus: 'Trạng thái hệ thống',
    searchPlaceholder: 'Tìm dịch vụ, sản phẩm, công cụ, hướng dẫn...',
  },
  hero: {
    title: 'Công nghệ cho mọi bước phát triển.',
    subtitle:
      'Từ hạ tầng số, website, phần mềm quản trị đến AI và Marketing. NEXO ONE kết nối những giải pháp doanh nghiệp cần để vận hành hiệu quả và tăng trưởng.',
    ctaPrimary: 'Khám phá giải pháp',
    ctaSecondary: 'Tự tạo báo giá',
    ctaTertiary: 'Tư vấn cùng AI',
  },
  common: {
    viewAll: 'Xem tất cả',
    learnMore: 'Tìm hiểu thêm',
    addToCart: 'Thêm vào giỏ',
    buyNow: 'Mua ngay',
    requestQuote: 'Yêu cầu báo giá',
    consultNow: 'Đăng ký tư vấn',
    save: 'Lưu thay đổi',
    cancel: 'Hủy',
    confirm: 'Xác nhận',
    reset: 'Đặt lại',
    search: 'Tìm kiếm',
    filter: 'Bộ lọc',
    sort: 'Sắp xếp',
    exportCsv: 'Xuất CSV',
    printPdf: 'In / Xuất PDF A4',
    demoBadge: 'Dữ liệu Demo',
    backToHome: 'Về trang chủ',
    noResults: 'Không tìm thấy kết quả phù hợp.',
    monthly: 'Theo tháng',
    quarterly: 'Theo quý',
    annually: 'Theo năm',
    project: 'Theo dự án',
    oneTime: 'Một lần',
  },
  sections: {
    domainHeading: 'Khởi đầu thương hiệu của bạn với một tên miền.',
    domainPlaceholder: 'Nhập tên miền bạn muốn tìm (ví dụ: roarcoffee)',
    domainButton: 'Kiểm tra tên miền',
    quickActions: 'Thao tác nhanh',
    byNeed: 'Giải pháp theo nhu cầu doanh nghiệp',
    serviceCategories: '12 nhóm dịch vụ công nghệ',
    ecosystem: 'Hệ sinh thái NEXO ONE',
    featuredPricing: 'Gói giải pháp nổi bật',
    aiAdvisor: 'Tư vấn giải pháp thông minh (Rule-based Demo)',
    industries: 'Giải pháp theo ngành nghề',
    marketplace: 'Digital Marketplace nổi bật',
    freeTools: 'Công cụ miễn phí cho doanh nghiệp',
    portfolio: 'Dự án & Case Study minh họa',
    process: 'Quy trình triển khai 6 bước',
    whyNexo: 'Vì sao doanh nghiệp chọn NEXO ONE',
    partnerProgram: 'Chương trình đối tác & Affiliate',
    knowledgeHub: 'Trung tâm tri thức & Blog',
    faq: 'Câu hỏi thường gặp',
    finalCta: 'Sẵn sàng chuẩn hóa hạ tầng công nghệ doanh nghiệp?',
  },
  footer: {
    copyright: '© 2026 NEXO ONE. Bản quyền thuộc về NEXO ONE.',
    demoNotice:
      'Phiên bản V1.0 chạy ở chế độ Demo Mode cục bộ. Không sử dụng giao dịch thật hoặc thông tin thanh toán thực tế.',
  },
};

const en: TranslationDict = {
  nav: {
    solutions: 'Solutions',
    services: 'Services',
    products: 'Products',
    industries: 'Industries',
    marketplace: 'Marketplace',
    pricing: 'Pricing',
    resources: 'Resources',
    partners: 'Partners',
    login: 'Sign in',
    getStarted: 'Get Started',
    supportCenter: 'Support Center',
    systemStatus: 'System Status',
    searchPlaceholder: 'Search services, products, tools, guides...',
  },
  hero: {
    title: 'Technology for Every Stage of Growth.',
    subtitle:
      'From cloud infrastructure, websites, and ERP software to AI automation and Digital Marketing. NEXO ONE unifies every solution businesses need to operate and grow.',
    ctaPrimary: 'Explore Solutions',
    ctaSecondary: 'Build a Quote',
    ctaTertiary: 'AI Solution Advisor',
  },
  common: {
    viewAll: 'View all',
    learnMore: 'Learn more',
    addToCart: 'Add to cart',
    buyNow: 'Buy now',
    requestQuote: 'Request quote',
    consultNow: 'Book consultation',
    save: 'Save changes',
    cancel: 'Cancel',
    confirm: 'Confirm',
    reset: 'Reset',
    search: 'Search',
    filter: 'Filter',
    sort: 'Sort',
    exportCsv: 'Export CSV',
    printPdf: 'Print / Export PDF A4',
    demoBadge: 'Demo Data',
    backToHome: 'Back to Home',
    noResults: 'No matching results found.',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    annually: 'Annually',
    project: 'Per project',
    oneTime: 'One-time',
  },
  sections: {
    domainHeading: 'Start your brand with the right domain.',
    domainPlaceholder: 'Enter a domain name (e.g. roarcoffee)',
    domainButton: 'Check Domain',
    quickActions: 'Quick Actions',
    byNeed: 'Solutions by Business Need',
    serviceCategories: '12 Core Service Categories',
    ecosystem: 'NEXO ONE Ecosystem',
    featuredPricing: 'Featured Business Packages',
    aiAdvisor: 'Smart Solution Advisor (Rule-based Demo)',
    industries: 'Industry Solutions',
    marketplace: 'Featured Digital Marketplace',
    freeTools: 'Free Business Tools',
    portfolio: 'Showcase & Sample Case Studies',
    process: '6-Step Implementation Process',
    whyNexo: 'Why Businesses Choose NEXO ONE',
    partnerProgram: 'Partner & Affiliate Network',
    knowledgeHub: 'Knowledge Hub & Blog',
    faq: 'Frequently Asked Questions',
    finalCta: 'Ready to unify your business technology stack?',
  },
  footer: {
    copyright: '© 2026 NEXO ONE. All rights reserved.',
    demoNotice:
      'Version V1.0 runs in local Demo Mode. No real payments or live third-party integrations are executed.',
  },
};

const zh: TranslationDict = {
  ...en,
  nav: {
    ...en.nav,
    solutions: '解决方案',
    services: '服务目录',
    products: '产品生态',
    industries: '行业方案',
    marketplace: '数字市场',
    pricing: '价格方案',
    resources: '资源中心',
    partners: '合作伙伴',
    login: '登录',
    getStarted: '立即开始',
    supportCenter: '帮助中心',
    systemStatus: '系统状态',
    searchPlaceholder: '搜索服务、产品、工具或文档...',
  },
  hero: {
    title: '赋能企业每一阶段的技术平台。',
    subtitle:
      '从云基础设施、网站建设、ERP管理软件到AI自动化与数字营销，NEXO ONE 将企业所需的一切技术整合于同一平台。',
    ctaPrimary: '探索解决方案',
    ctaSecondary: '定制报价',
    ctaTertiary: 'AI 方案顾问',
  },
  common: {
    ...en.common,
    viewAll: '查看全部',
    addToCart: '加入购物车',
    buyNow: '立即购买',
    requestQuote: '申请报价',
    save: '保存',
    cancel: '取消',
    confirm: '确认',
    demoBadge: '演示数据',
    monthly: '按月',
    quarterly: '按季',
    annually: '按年',
    project: '按项目',
  },
};

const ja: TranslationDict = {
  ...en,
  nav: {
    ...en.nav,
    solutions: 'ソリューション',
    services: 'サービス',
    products: '製品',
    industries: '業種別',
    marketplace: 'マーケット',
    pricing: '料金プラン',
    resources: 'リソース',
    partners: 'パートナー',
    login: 'ログイン',
    getStarted: '今すぐ始める',
    supportCenter: 'サポート',
    systemStatus: '稼働状況',
    searchPlaceholder: 'サービス・製品・ツール・ガイドを検索...',
  },
  hero: {
    title: '成長のあらゆる段階を支えるテクノロジー。',
    subtitle:
      'クラウド基盤・Web制作・ERP・AI自動化・デジタルマーケティングまで、NEXO ONE はビジネス成長に必要なソリューションを統合します。',
    ctaPrimary: 'ソリューションを見る',
    ctaSecondary: '見積もりを作成',
    ctaTertiary: 'AIアドバイザー',
  },
  common: {
    ...en.common,
    viewAll: 'すべて見る',
    addToCart: 'カートに入れる',
    buyNow: '今すぐ購入',
    requestQuote: '見積もり依頼',
    save: '保存',
    cancel: 'キャンセル',
    confirm: '確認',
    demoBadge: 'デモデータ',
    monthly: '月額',
    quarterly: '四半期',
    annually: '年額',
    project: 'プロジェクト単位',
  },
};

export const TRANSLATIONS: Record<Locale, TranslationDict> = { vi, en, zh, ja };

export function useDict(locale: Locale): TranslationDict {
  return TRANSLATIONS[locale] || TRANSLATIONS.vi;
}
