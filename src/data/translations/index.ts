import type { Locale } from '../../types';
import type { SuperstoreGroupKey } from '../superstoreV31';

export interface LocalizedHeroSlide {
  id: 'superstore' | 'ai-automation' | 'ecosystem-growth';
  order: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  imageAlt: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  metaLine: string;
}

export interface TranslationDict {
  localeName: string;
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
    preCommercialBar: string;
    languageLabel: string;
    currencyLabel: string;
    searchAria: string;
    cartAria: string;
    mobileMenuOpenAria: string;
    mobileMenuCloseAria: string;
    mainNavAria: string;
    homeAria: string;
    accountAdmin: string;
    accountSuperAdmin: string;
    accountWorkspace: string;
    accountPartner: string;
    accountPortal: string;
    mobileHome: string;
    mobileServices: string;
    mobileSearch: string;
    mobileCart: string;
    mobileMenu: string;
    mobileBuildSolution: string;
    mobileQuickSearchPlaceholder: string;
    mobileBottomNavAria: string;
    mobileDrawerAria: string;
  };
  mega: {
    servicesInfraTitle: string;
    servicesWebTitle: string;
    servicesTechTitle: string;
    servicesMarketCardTitle: string;
    servicesMarketCardDesc: string;
    servicesMarketCardCta: string;
    servicesAll12: string;
    servicesSellerDir: string;
    solutionsSizeTitle: string;
    solutionsEcoTitle: string;
    solutionsHelperTitle: string;
    solutionsHelperDesc: string;
    solutionsHelperCta: string;
    resourcesToolsTitle: string;
    resourcesSupportTitle: string;
    resourcesCompanyTitle: string;
    links: {
      domainHub: string;
      domainLiveSearch: string;
      domainPricing: string;
      domainBulk: string;
      hostingFast: string;
      cloudVps: string;
      cloudConfig: string;
      businessEmail: string;
      webService: string;
      webTemplates: string;
      webBuilder: string;
      webCustom: string;
      webMaintenance: string;
      domainTransfer: string;
      domainRenewal: string;
      softwareSaas: string;
      erpConfig: string;
      marketingPkg: string;
      marketingConfig: string;
      creativeBrand: string;
      creativeBrief: string;
      aiAutomation: string;
      aiConfig: string;
      bizPackages: string;
      solutionBuilder: string;
      aiAdvisor: string;
      compareProducts: string;
      domainSearch: string;
      ecoLabel: string;
      integrationReg: string;
      digitalAssets: string;
      freeTools20: string;
      blogInsights: string;
      academy: string;
      portfolio: string;
      supportCenter: string;
      knowledgeBase: string;
      systemStatus: string;
      developerCenter: string;
      aboutNexo: string;
      promotions: string;
      careers: string;
      contact: string;
      industry25: string;
      marketplaceDigital: string;
      partnerProgram: string;
      partnerRegister: string;
      portalCustomer: string;
      portalPartner: string;
      portalWorkspace: string;
      portalAdmin: string;
      portalAutomation: string;
      portalReadiness: string;
    };
    mobileGroups: {
      infra: string;
      solutions: string;
      ecosystem: string;
      marketplace: string;
      support: string;
      portals: string;
    };
  };
  hero: {
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    ctaTertiary: string;
    carouselAria: string;
    prevAria: string;
    nextAria: string;
    pauseAria: string;
    resumeAria: string;
    myPortalLink: string;
    slides: LocalizedHeroSlide[];
  };
  superstore: {
    eyebrow: string;
    heading: string;
    viewAll: string;
    groups: Record<SuperstoreGroupKey, { name: string; tagline: string }>;
  };
  home: {
    searchTabs: {
      domain: string;
      website: string;
      hosting: string;
      marketplace: string;
      software: string;
    };
    searchPlaceholders: {
      domain: string;
      website: string;
      hosting: string;
      marketplace: string;
      software: string;
    };
    searchBtn: string;
    statsPlatforms: string;
    statsCaseStudies: string;
    marqueeLabel: string;
    domainBarTitle: string;
    domainBarSubtitle: string;
    domainExtAria: string;
    directoryHeading: string;
    directorySub: string;
    expandAll: string;
    collapseAll: string;
    expandLabel: string;
    collapseLabel: string;
    detailLink: string;
    quoteOnlyLabel: string;
    contactConsult: string;
    includedLabel: string;
    coreItemsSuffix: string;
    fromPricePrefix: string;
    chooseLabel: string;
    serviceUnitSuffix: string;
    allFilter: string;
    ecoStatuses: Record<string, string>;
    panels: {
      ecosystem: { eyebrow: string; title: string; summary: string; count: string; action: string };
      catalog: { eyebrow: string; title: string; summary: string; count: string; action: string; tabCat: string; tabNeeds: string };
      packages: { eyebrow: string; title: string; summary: string; count: string; action: string; notice: string };
      industries: { eyebrow: string; title: string; summary: string; count: string; action: string };
      showcase: { eyebrow: string; title: string; summary: string; count: string; action: string };
      marketplace: {
        eyebrow: string;
        title: string;
        summary: string;
        count: string;
        action: string;
        tabTpl: string;
        tabSvc: string;
        tabAssets: string;
      };
      tools: { eyebrow: string; title: string; summary: string; count: string; action: string };
      process: { eyebrow: string; title: string; summary: string; count: string };
      resources: { eyebrow: string; title: string; summary: string; count: string; action: string; tabFaq: string; tabBlog: string };
    };
    needs: Array<{ title: string; desc: string }>;
    processSteps: string[];
    commitments: Array<{ title: string; desc: string }>;
    finderCard: {
      eyebrow: string;
      title: string;
      desc: string;
      primaryCta: string;
      secondaryCta: string;
    };
    partnerCard: {
      eyebrow: string;
      title: string;
      desc: string;
      primaryCta: string;
      secondaryCta: string;
    };
  };
  searchModal: {
    placeholder: string;
    closeLabel: string;
    filterAvailability: string;
    filterBilling: string;
    filterAll: string;
    filterAvailable: string;
    filterQuoteOnly: string;
    filterComingSoon: string;
    recentTitle: string;
    suggestedTitle: string;
    suggestedTerms: string[];
    emptyPrefix: string;
    groupProducts: string;
    groupEcosystem: string;
    groupPackages: string;
    groupIndustries: string;
    groupCategories: string;
    groupTools: string;
    groupArticles: string;
    quoteBadge: string;
    badgeGuide: string;
    badgeBlog: string;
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
    tagline: string;
    newsletterPlaceholder: string;
    newsletterBtn: string;
    newsletterInvalid: string;
    newsletterSuccess: string;
    colServicesTitle: string;
    colResourcesTitle: string;
    colPortalsTitle: string;
    linkDomains: string;
    linkHosting: string;
    linkTemplates: string;
    linkSoftware: string;
    linkMarketing: string;
    linkMarketplace: string;
    linkTools: string;
    linkAdvisor: string;
    linkIndustries: string;
    linkPartners: string;
    linkAffiliate: string;
    linkSupport: string;
    linkDevelopers: string;
    linkAbout: string;
    linkContact: string;
    linkStatus: string;
    copyright: string;
    demoNotice: string;
  };
}

const vi: TranslationDict = {
  localeName: 'Tiếng Việt',
  nav: {
    solutions: 'Giải pháp',
    services: 'Dịch vụ',
    products: 'Hệ sinh thái',
    industries: 'Ngành nghề',
    marketplace: 'Sàn dịch vụ',
    pricing: 'Bảng giá',
    resources: 'Tài nguyên',
    partners: 'Đối tác',
    login: 'Đăng nhập',
    getStarted: 'Bắt đầu ngay',
    supportCenter: 'Trung tâm hỗ trợ',
    systemStatus: 'Trạng thái hệ thống',
    searchPlaceholder: 'Tìm dịch vụ, sản phẩm, công cụ, hướng dẫn...',
    preCommercialBar: 'NEXO ONE — Nền tảng tiền thương mại',
    languageLabel: 'Ngôn ngữ',
    currencyLabel: 'Tiền tệ',
    searchAria: 'Tìm kiếm toàn trang',
    cartAria: 'Giỏ hàng',
    mobileMenuOpenAria: 'Mở menu di động',
    mobileMenuCloseAria: 'Đóng menu di động',
    mainNavAria: 'Điều hướng chính',
    homeAria: 'Trang chủ NEXO ONE',
    accountAdmin: 'Quản trị',
    accountSuperAdmin: 'Quản trị cao cấp',
    accountWorkspace: 'Không gian nhân viên',
    accountPartner: 'Cổng đối tác',
    accountPortal: 'Tài khoản',
    mobileHome: 'Trang chủ',
    mobileServices: 'Dịch vụ',
    mobileSearch: 'Tìm kiếm',
    mobileCart: 'Giỏ hàng',
    mobileMenu: 'Danh mục',
    mobileBuildSolution: 'Xây giải pháp',
    mobileQuickSearchPlaceholder: 'Tìm dịch vụ, tên miền, 25 ngành nghề...',
    mobileBottomNavAria: 'Thanh điều hướng nhanh di động',
    mobileDrawerAria: 'Danh mục điều hướng di động',
  },
  mega: {
    servicesInfraTitle: 'Tên miền & Hạ tầng số',
    servicesWebTitle: 'Website & Thương mại điện tử',
    servicesTechTitle: 'Phần mềm, Marketing & AI',
    servicesMarketCardTitle: 'Sàn dịch vụ đa nhà bán',
    servicesMarketCardDesc: 'Kết nối chuyên gia và đơn vị triển khai đã được kiểm duyệt.',
    servicesMarketCardCta: 'Vào sàn dịch vụ',
    servicesAll12: 'Tất cả 12 nhóm dịch vụ',
    servicesSellerDir: 'Danh bạ nhà bán',
    solutionsSizeTitle: 'Theo quy mô & nhu cầu',
    solutionsEcoTitle: 'Hạ tầng & Hệ sinh thái',
    solutionsHelperTitle: 'Chưa biết bắt đầu từ đâu?',
    solutionsHelperDesc: 'Chọn quy mô và mục tiêu, bộ tư vấn theo quy tắc sẽ đề xuất lộ trình phù hợp.',
    solutionsHelperCta: 'Mở tư vấn giải pháp',
    resourcesToolsTitle: 'Công cụ & Tri thức',
    resourcesSupportTitle: 'Hỗ trợ & Kỹ thuật',
    resourcesCompanyTitle: 'Doanh nghiệp',
    links: {
      domainHub: 'Trung tâm tên miền',
      domainLiveSearch: 'Tra cứu tên miền trực tiếp',
      domainPricing: 'Bảng giá đuôi tên miền',
      domainBulk: 'Tra cứu hàng loạt',
      hostingFast: 'Hosting tốc độ cao',
      cloudVps: 'Cloud VPS & Máy chủ',
      cloudConfig: 'Cấu hình máy chủ riêng',
      businessEmail: 'Email doanh nghiệp',
      webService: 'Dịch vụ thiết kế Website',
      webTemplates: 'Kho hơn 30 mẫu Website',
      webBuilder: 'Cấu hình Website 12 bước',
      webCustom: 'Thiết kế theo yêu cầu',
      webMaintenance: 'Bảo trì & tối ưu Website',
      domainTransfer: 'Chuyển tên miền về NEXO',
      domainRenewal: 'Hướng dẫn gia hạn',
      softwareSaas: 'Phần mềm & SaaS',
      erpConfig: 'Cấu hình NEXO ERP',
      marketingPkg: 'Gói tiếp thị số',
      marketingConfig: 'Cấu hình chiến dịch quảng cáo',
      creativeBrand: 'Sáng tạo & Thương hiệu',
      creativeBrief: 'Gửi yêu cầu thiết kế',
      aiAutomation: 'AI & Tự động hóa',
      aiConfig: 'Cấu hình AI & n8n',
      bizPackages: 'Các gói giải pháp doanh nghiệp',
      solutionBuilder: 'Tự cấu hình giải pháp',
      aiAdvisor: 'Tư vấn giải pháp thông minh',
      compareProducts: 'So sánh sản phẩm & dịch vụ',
      domainSearch: 'Tìm kiếm tên miền',
      ecoLabel: 'Hệ sinh thái NEXO ONE',
      integrationReg: 'Danh bạ tích hợp',
      digitalAssets: 'Quản lý tài sản số & gia hạn',
      freeTools20: '20 công cụ miễn phí',
      blogInsights: 'Bài viết & góc nhìn',
      academy: 'Học viện NEXO',
      portfolio: 'Dự án & trường hợp thực tế',
      supportCenter: 'Trung tâm hỗ trợ',
      knowledgeBase: 'Cơ sở tri thức',
      systemStatus: 'Trạng thái hệ thống',
      developerCenter: 'Trung tâm nhà phát triển',
      aboutNexo: 'Về NEXO ONE',
      promotions: 'Chương trình ưu đãi',
      careers: 'Tuyển dụng',
      contact: 'Liên hệ',
      industry25: '25 giải pháp ngành nghề',
      marketplaceDigital: 'Tài nguyên số',
      partnerProgram: 'Chương trình đối tác & giới thiệu',
      partnerRegister: 'Đăng ký làm đối tác',
      portalCustomer: 'Cổng khách hàng',
      portalPartner: 'Cổng đối tác',
      portalWorkspace: 'Không gian nhân viên',
      portalAdmin: 'Bảng quản trị',
      portalAutomation: 'Trung tâm tự động hóa',
      portalReadiness: 'Mức độ sẵn sàng hệ thống',
    },
    mobileGroups: {
      infra: 'Tên miền & Hạ tầng số',
      solutions: 'Website, Phần mềm & AI',
      ecosystem: 'Hệ sinh thái & 25 ngành nghề',
      marketplace: 'Sàn dịch vụ & Đối tác',
      support: 'Tài nguyên & Hỗ trợ',
      portals: 'Cổng quản trị',
    },
  },
  hero: {
    title: 'Một nền tảng. Mọi giải pháp doanh nghiệp số.',
    subtitle:
      'Kết nối tên miền, hosting, website, phần mềm quản trị, AI tự động hóa và mạng lưới đối tác trong một không gian vận hành thống nhất.',
    ctaPrimary: 'Tư vấn giải pháp',
    ctaSecondary: 'Bảng giá tên miền',
    ctaTertiary: 'Tư vấn cùng AI',
    carouselAria: 'Banner nổi bật NEXO ONE',
    prevAria: 'Banner trước',
    nextAria: 'Banner tiếp theo',
    pauseAria: 'Tạm dừng chuyển banner',
    resumeAria: 'Tiếp tục tự động chuyển banner',
    myPortalLink: 'Cổng My NEXO →',
    slides: [
      {
        id: 'superstore',
        order: '01',
        shortLabel: 'Hạ tầng & Siêu thị số',
        eyebrow: 'Siêu thị giải pháp doanh nghiệp số',
        title: 'Một nền tảng. Mọi giải pháp doanh nghiệp số.',
        subtitle:
          'Kết nối tên miền, hosting, website, phần mềm quản trị, AI tự động hóa và mạng lưới đối tác trong một không gian vận hành thống nhất.',
        imageAlt: 'Hạ tầng công nghệ số NEXO ONE với kiến trúc máy chủ kính xanh navy',
        primaryCtaLabel: 'Tư vấn giải pháp',
        secondaryCtaLabel: 'Bảng giá tên miền',
        metaLine: 'Một tài khoản · Một bảng điều khiển · nexoone.asia',
      },
      {
        id: 'ai-automation',
        order: '02',
        shortLabel: 'AI & Tự động hóa',
        eyebrow: 'AI & Tự động hóa quy trình',
        title: 'Tự động hóa vận hành thông minh cho đội ngũ hiện đại.',
        subtitle:
          'Từ công cụ tư vấn theo quy tắc đến SOCIVI, ViecAI và luồng tự động hóa chuẩn hóa giúp tiết kiệm thời gian xử lý lặp lại.',
        imageAlt: 'Các khối mô-đun AI và luồng tự động hóa xanh dương trên nền navy',
        primaryCtaLabel: 'Mở tư vấn giải pháp',
        secondaryCtaLabel: 'Khám phá SOCIVI',
        metaLine: 'Tư vấn theo quy tắc · SOCIVI · ViecAI · n8n',
      },
      {
        id: 'ecosystem-growth',
        order: '03',
        shortLabel: 'Hệ sinh thái & Đối tác',
        eyebrow: 'Hệ sinh thái kết nối & tăng trưởng',
        title: 'Mở rộng kinh doanh cùng 14 nền tảng & mạng lưới đối tác.',
        subtitle:
          'Khám phá NEXO ERP, VinaOffice, NESTRA, NTrip, VietSource, VISTA24, ThôngTinHọcHành, BIZBOX cùng các dự án khách hàng thực tế.',
        imageAlt: 'Không gian công nghệ hiện đại nhìn ra đường chân trời thành phố',
        primaryCtaLabel: 'Xem hệ sinh thái',
        secondaryCtaLabel: 'Đăng ký đối tác',
        metaLine: 'Dự án khách hàng · Cổng đối tác · Đa tổ chức',
      },
    ],
  },
  superstore: {
    eyebrow: 'Siêu thị giải pháp doanh nghiệp số',
    heading: '8 nhóm giải pháp hợp nhất',
    viewAll: 'Toàn bộ danh mục',
    groups: {
      infrastructure: { name: 'NEXO Infrastructure', tagline: 'Tên miền, Hosting, Cloud VPS & Email bảo mật' },
      web: { name: 'NEXO Web', tagline: 'Website doanh nghiệp, TMĐT & trang đích' },
      software: { name: 'NEXO Software', tagline: 'ERP, CRM, nhân sự & văn phòng số' },
      ai: { name: 'NEXO AI', tagline: 'Tư vấn giải pháp, Chatbot & tự động hóa' },
      marketing: { name: 'NEXO Marketing', tagline: 'SEO, nội dung & tăng trưởng số' },
      marketplace: { name: 'NEXO Marketplace', tagline: 'Dịch vụ số, mẫu dựng sẵn & tích hợp' },
      partners: { name: 'NEXO Partners', tagline: 'Đối tác giới thiệu, đại lý & triển khai' },
      ecosystem: { name: 'NEXO Ecosystem', tagline: '14 nền tảng chuyên biệt trong hệ sinh thái' },
    },
  },
  home: {
    searchTabs: {
      domain: 'Tên miền',
      website: 'Website',
      hosting: 'Hosting',
      marketplace: 'Sàn dịch vụ',
      software: 'Phần mềm',
    },
    searchPlaceholders: {
      domain: 'Nhập tên miền (ví dụ: tencongty)...',
      website: 'Tìm mẫu website (ví dụ: cà phê, spa, nội thất)...',
      hosting: 'Tìm gói Hosting tốc độ cao...',
      marketplace: 'Tìm dịch vụ thiết kế, SEO, tự động hóa...',
      software: 'Tìm giải pháp ERP, CRM, SaaS...',
    },
    searchBtn: 'Tìm',
    statsPlatforms: 'nền tảng',
    statsCaseStudies: 'dự án thực tế',
    marqueeLabel: 'Hệ sinh thái →',
    domainBarTitle: 'Kiểm tra tên miền trực tiếp',
    domainBarSubtitle: 'Tra cứu RDAP / DNS · Xác nhận đăng ký chính thức qua nhà đăng ký.',
    domainExtAria: 'Chọn đuôi tên miền',
    directoryHeading: 'Khám phá chi tiết theo từng khối',
    directorySub: 'Bấm vào từng mục để mở rộng nội dung cần xem — giữ trang chủ gọn nhẹ và dễ theo dõi.',
    expandAll: 'Mở tất cả',
    collapseAll: 'Thu gọn tất cả',
    expandLabel: 'Xem chi tiết',
    collapseLabel: 'Thu gọn',
    detailLink: 'Chi tiết →',
    quoteOnlyLabel: 'Liên hệ báo giá',
    contactConsult: 'Tư vấn →',
    includedLabel: 'Bao gồm:',
    coreItemsSuffix: 'hạng mục cốt lõi',
    fromPricePrefix: 'Từ',
    chooseLabel: 'Chọn →',
    serviceUnitSuffix: 'DV',
    allFilter: 'Tất cả',
    ecoStatuses: {
      'External Link': 'Liên kết ngoài',
      'Manual Fulfillment': 'Triển khai thủ công',
      'Coming Soon': 'Sắp ra mắt',
      Draft: 'Bản nháp',
    },
    panels: {
      ecosystem: {
        eyebrow: 'Hệ sinh thái',
        title: 'Hệ sinh thái sản phẩm phần mềm & nền tảng liên kết',
        summary: 'NEXO ERP, VinaOffice, NESTRA, NTrip, SOCIVI, BIZBOX, VietSource, ViecAI, VISTA24, ThôngTinHọcHành...',
        count: '{n} sản phẩm · {live} website hoạt động',
        action: 'Trang hệ sinh thái',
      },
      catalog: {
        eyebrow: 'Danh mục',
        title: 'Danh mục dịch vụ & giải pháp theo nhu cầu doanh nghiệp',
        summary: '12 danh mục chuẩn hóa cùng 8 lộ trình chọn nhanh theo mục tiêu kinh doanh.',
        count: '{n} dịch vụ · 12 danh mục',
        action: 'Xem tất cả',
        tabCat: '12 danh mục dịch vụ',
        tabNeeds: '8 nhu cầu phổ biến',
      },
      packages: {
        eyebrow: 'Gói giải pháp',
        title: '10 gói giải pháp doanh nghiệp đề xuất',
        summary: 'Khởi nghiệp, SME, bán lẻ, ẩm thực, khách sạn, bất động sản, văn phòng, sản xuất, giáo dục, doanh nghiệp lớn.',
        count: '10 gói · Báo giá theo khảo sát',
        action: 'Tự cấu hình gói',
        notice: 'Ở giai đoạn tiền thương mại, các gói giải pháp áp dụng trạng thái liên hệ báo giá — không hiển thị giá chưa được phê duyệt.',
      },
      industries: {
        eyebrow: 'Ngành nghề',
        title: 'Giải pháp chuyên biệt theo 25 ngành nghề',
        summary: 'Ẩm thực, bán lẻ, chuỗi cung ứng, sản xuất, nông nghiệp, xuất nhập khẩu, bất động sản, khách sạn, giáo dục...',
        count: '{n} ngành nghề',
        action: 'Xem cả 25 ngành',
      },
      showcase: {
        eyebrow: 'Dự án thực tế',
        title: 'Website & nền tảng thực tế đã triển khai',
        summary: 'SOCIVI, Mama Care 360, Ginseng Corporate, CUBIC Architecture, AGRI GROW, ROAR COFFEE®.',
        count: '{n} dự án',
        action: 'Trung tâm dự án',
      },
      marketplace: {
        eyebrow: 'Sàn dịch vụ',
        title: 'Kho mẫu Website, sàn dịch vụ & tài nguyên số',
        summary: 'Xem nhanh mẫu website dựng sẵn, dịch vụ đối tác đã duyệt và tài nguyên tải xuống.',
        count: '{tpl} mẫu · {svc} dịch vụ',
        action: 'Vào sàn dịch vụ',
        tabTpl: 'Mẫu Website ({n})',
        tabSvc: 'Sàn dịch vụ ({n})',
        tabAssets: 'Tài nguyên số ({n})',
      },
      tools: {
        eyebrow: 'Công cụ',
        title: 'Trung tâm 20 công cụ miễn phí',
        summary: 'Tiện ích tính chi phí, ROAS, đặt tên miền, danh mục kiểm tra SEO và hỗ trợ vận hành nhanh.',
        count: '{n} công cụ',
        action: 'Mở tất cả',
      },
      process: {
        eyebrow: 'Phương pháp',
        title: 'Quy trình triển khai 6 bước & cam kết minh bạch',
        summary: 'Một đầu mối công nghệ, chi phí tách bạch, phân quyền bảo mật và hỗ trợ sau bàn giao.',
        count: '6 bước · 6 nguyên tắc',
      },
      resources: {
        eyebrow: 'Tài nguyên',
        title: 'Kiến thức, bài viết & câu hỏi thường gặp',
        summary: 'Tài liệu hướng dẫn sử dụng nền tảng, bài viết công nghệ và giải đáp thắc mắc nhanh.',
        count: '{blog} bài viết · {faq} câu hỏi',
        action: 'Cơ sở tri thức',
        tabFaq: 'Câu hỏi thường gặp',
        tabBlog: 'Bài viết mới',
      },
    },
    needs: [
      { title: 'Khởi nghiệp số nhanh', desc: 'Tên miền, trang đích, email và nhận diện cơ bản.' },
      { title: 'Xây dựng thương hiệu', desc: 'Biểu trưng, bộ nhận diện, website và hồ sơ năng lực.' },
      { title: 'Bán hàng trực tuyến', desc: 'Website thương mại điện tử và vận hành đa kênh.' },
      { title: 'Quản trị doanh nghiệp', desc: 'NEXO ERP, CRM, nhân sự, kho và công nợ tập trung.' },
      { title: 'Tăng trưởng doanh thu', desc: 'SEO, quảng cáo hiệu suất, nội dung và đo lường chuyển đổi.' },
      { title: 'Tự động hóa AI & n8n', desc: 'Trợ lý hội thoại AI, hỗ trợ bán hàng và quy trình tự động.' },
      { title: 'Bảo trì & quản trị IT', desc: 'IT thuê ngoài, sao lưu, giám sát hoạt động và hỗ trợ kỹ thuật.' },
      { title: 'Tư vấn chuyển đổi số', desc: 'Khảo sát hiện trạng và lộ trình theo từng giai đoạn.' },
    ],
    processSteps: [
      'Tiếp nhận nhu cầu',
      'Phân tích & tư vấn',
      'Báo giá minh bạch',
      'Triển khai dự án',
      'Nghiệm thu bàn giao',
      'Hỗ trợ & mở rộng',
    ],
    commitments: [
      { title: 'Một đầu mối công nghệ', desc: 'Quản lý tập trung hạ tầng, website, phần mềm và đối tác.' },
      { title: 'Chi phí minh bạch', desc: 'Không tự hiển thị giá chưa duyệt; tách rõ phí khởi tạo và định kỳ.' },
      { title: 'Kiến trúc mở rộng', desc: 'Bắt đầu gọn nhẹ, nâng cấp dần sang ERP và tự động hóa.' },
      { title: 'Theo dõi tập trung', desc: 'Quản lý đơn hàng, yêu cầu tư vấn, phiếu hỗ trợ và gia hạn trong My NEXO.' },
      { title: 'Bảo mật & phân quyền', desc: 'Cô lập dữ liệu theo tài khoản/tổ chức và chính sách an toàn.' },
      { title: 'Đồng hành thực chất', desc: 'Tiếp nhận hỗ trợ theo quy trình rõ ràng, không tạo dữ liệu ảo.' },
    ],
    finderCard: {
      eyebrow: 'Gợi ý giải pháp',
      title: 'Chưa chắc nên bắt đầu từ đâu?',
      desc: 'Chọn ngành nghề, quy mô và mục tiêu — hệ thống gợi ý các hạng mục ưu tiên theo giai đoạn và tạo yêu cầu tư vấn nhanh.',
      primaryCta: 'Mở gợi ý giải pháp',
      secondaryCta: 'Liên hệ tư vấn',
    },
    partnerCard: {
      eyebrow: 'Mạng lưới đối tác',
      title: 'Đồng hành cùng mạng lưới đối tác',
      desc: 'Dành cho đối tác giới thiệu, đại lý và đơn vị triển khai. Quản lý liên kết chính thức trên nexoone.asia và theo dõi công việc rõ ràng.',
      primaryCta: 'Đăng ký đối tác',
      secondaryCta: 'Cổng đối tác',
    },
  },
  searchModal: {
    placeholder: 'Tìm dịch vụ, sản phẩm, công cụ, hướng dẫn (có dấu hoặc không dấu)...',
    closeLabel: 'Đóng tìm kiếm',
    filterAvailability: 'Trạng thái',
    filterBilling: 'Chu kỳ',
    filterAll: 'Tất cả',
    filterAvailable: 'Sẵn sàng',
    filterQuoteOnly: 'Liên hệ báo giá',
    filterComingSoon: 'Sắp ra mắt',
    recentTitle: 'Tìm kiếm gần đây',
    suggestedTitle: 'Gợi ý tìm kiếm nhanh',
    suggestedTerms: ['Business Hosting', 'Website doanh nghiệp', 'NEXO ERP', 'n8n', 'SEO', 'ROAS', 'AI Chatbot'],
    emptyPrefix: 'Không tìm thấy kết quả cho',
    groupProducts: 'Dịch vụ & Sản phẩm',
    groupEcosystem: 'Hệ sinh thái & Tích hợp',
    groupPackages: 'Gói giải pháp doanh nghiệp',
    groupIndustries: 'Giải pháp theo ngành nghề',
    groupCategories: 'Danh mục',
    groupTools: 'Công cụ miễn phí',
    groupArticles: 'Bài viết & Hướng dẫn',
    quoteBadge: 'Liên hệ báo giá',
    badgeGuide: 'Hướng dẫn',
    badgeBlog: 'Bài viết',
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
    demoBadge: 'Dữ liệu minh họa',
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
    aiAdvisor: 'Tư vấn giải pháp thông minh',
    industries: 'Giải pháp theo ngành nghề',
    marketplace: 'Sàn dịch vụ số nổi bật',
    freeTools: 'Công cụ miễn phí cho doanh nghiệp',
    portfolio: 'Dự án & trường hợp thực tế',
    process: 'Quy trình triển khai 6 bước',
    whyNexo: 'Vì sao doanh nghiệp chọn NEXO ONE',
    partnerProgram: 'Chương trình đối tác & giới thiệu',
    knowledgeHub: 'Trung tâm tri thức & bài viết',
    faq: 'Câu hỏi thường gặp',
    finalCta: 'Sẵn sàng chuẩn hóa hạ tầng công nghệ doanh nghiệp?',
  },
  footer: {
    tagline:
      'Một nền tảng. Mọi giải pháp. Kết nối hạ tầng số, website, ERP, AI tự động hóa, tiếp thị số và sàn dịch vụ trong một hệ sinh thái.',
    newsletterPlaceholder: 'Email nhận bản tin công nghệ...',
    newsletterBtn: 'Đăng ký',
    newsletterInvalid: 'Vui lòng nhập địa chỉ email hợp lệ.',
    newsletterSuccess: 'Đã ghi nhận đăng ký bản tin.',
    colServicesTitle: 'Dịch vụ & Cửa hàng',
    colResourcesTitle: 'Tài nguyên & Đối tác',
    colPortalsTitle: 'Cổng quản trị & Hỗ trợ',
    linkDomains: 'Tên miền & bảng giá',
    linkHosting: 'Hosting & Cloud VPS',
    linkTemplates: 'Kho mẫu Website',
    linkSoftware: 'Phần mềm & ERP',
    linkMarketing: 'Tiếp thị số & AI',
    linkMarketplace: 'Sàn dịch vụ đa nhà bán',
    linkTools: '20 công cụ miễn phí',
    linkAdvisor: 'Tư vấn giải pháp thông minh',
    linkIndustries: '25 giải pháp ngành nghề',
    linkPartners: 'Chương trình đối tác',
    linkAffiliate: 'Mạng lưới giới thiệu',
    linkSupport: 'Trung tâm hỗ trợ',
    linkDevelopers: 'Trung tâm nhà phát triển',
    linkAbout: 'Giới thiệu',
    linkContact: 'Liên hệ',
    linkStatus: 'Trạng thái',
    copyright: '© 2026 NEXO ONE. Bản quyền thuộc về NEXO ONE.',
    demoNotice:
      'Phiên bản V3.5 đang hoạt động ở chế độ tiền thương mại. Không thực hiện thanh toán thật hay chi trả tự động.',
  },
};

const en: TranslationDict = {
  localeName: 'English',
  nav: {
    solutions: 'Solutions',
    services: 'Services',
    products: 'Ecosystem',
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
    preCommercialBar: 'NEXO ONE — Pre-Commercial Platform',
    languageLabel: 'Language',
    currencyLabel: 'Currency',
    searchAria: 'Search entire site',
    cartAria: 'Shopping cart',
    mobileMenuOpenAria: 'Open mobile menu',
    mobileMenuCloseAria: 'Close mobile menu',
    mainNavAria: 'Primary navigation',
    homeAria: 'NEXO ONE Home',
    accountAdmin: 'Admin',
    accountSuperAdmin: 'Super Admin',
    accountWorkspace: 'Workspace',
    accountPartner: 'Partner',
    accountPortal: 'Portal',
    mobileHome: 'Home',
    mobileServices: 'Services',
    mobileSearch: 'Search',
    mobileCart: 'Cart',
    mobileMenu: 'Menu',
    mobileBuildSolution: 'Build Solution',
    mobileQuickSearchPlaceholder: 'Search services, domains, 25 industries...',
    mobileBottomNavAria: 'Mobile quick navigation',
    mobileDrawerAria: 'Mobile navigation drawer',
  },
  mega: {
    servicesInfraTitle: 'Domains & Cloud Infrastructure',
    servicesWebTitle: 'Websites & E-Commerce',
    servicesTechTitle: 'Software, Marketing & AI',
    servicesMarketCardTitle: 'Multi-Vendor Marketplace',
    servicesMarketCardDesc: 'Connect with verified specialists and delivery agencies.',
    servicesMarketCardCta: 'Explore Marketplace',
    servicesAll12: 'All 12 service categories',
    servicesSellerDir: 'Seller directory',
    solutionsSizeTitle: 'By Size & Objective',
    solutionsEcoTitle: 'Infrastructure & Ecosystem',
    solutionsHelperTitle: 'Not sure where to start?',
    solutionsHelperDesc: 'Share your size and goals—our rule-based advisor recommends a phased roadmap.',
    solutionsHelperCta: 'Open Solution Finder',
    resourcesToolsTitle: 'Tools & Knowledge',
    resourcesSupportTitle: 'Support & Engineering',
    resourcesCompanyTitle: 'Company',
    links: {
      domainHub: 'Domain Center',
      domainLiveSearch: 'Live domain search',
      domainPricing: 'Domain extension pricing',
      domainBulk: 'Bulk domain lookup',
      hostingFast: 'High-speed Hosting',
      cloudVps: 'Cloud VPS & Servers',
      cloudConfig: 'Custom Cloud configurator',
      businessEmail: 'Business Email',
      webService: 'Website Services',
      webTemplates: '30+ Website Templates',
      webBuilder: '12-Step Website Configurator',
      webCustom: 'Custom web design',
      webMaintenance: 'Maintenance & optimization',
      domainTransfer: 'Transfer domain to NEXO',
      domainRenewal: 'Renewal guide',
      softwareSaas: 'Software & SaaS',
      erpConfig: 'NEXO ERP Configurator',
      marketingPkg: 'Digital Marketing Packages',
      marketingConfig: 'Ad campaign configurator',
      creativeBrand: 'Creative & Branding',
      creativeBrief: 'Submit creative brief',
      aiAutomation: 'AI & Automation',
      aiConfig: 'AI & n8n configurator',
      bizPackages: 'Business solution packages',
      solutionBuilder: 'Solution Builder',
      aiAdvisor: 'Smart Solution Advisor',
      compareProducts: 'Compare products & services',
      domainSearch: 'Domain search',
      ecoLabel: 'NEXO ONE Ecosystem',
      integrationReg: 'Integration Registry',
      digitalAssets: 'Digital assets & renewals',
      freeTools20: '20 free business tools',
      blogInsights: 'Blog & insights',
      academy: 'NEXO Academy',
      portfolio: 'Portfolio & case studies',
      supportCenter: 'Support Center',
      knowledgeBase: 'Knowledge Base',
      systemStatus: 'System Status',
      developerCenter: 'Developer Center',
      aboutNexo: 'About NEXO ONE',
      promotions: 'Promotions',
      careers: 'Careers',
      contact: 'Contact',
      industry25: '25 Industry Solutions',
      marketplaceDigital: 'Digital Marketplace',
      partnerProgram: 'Partner & Affiliate Program',
      partnerRegister: 'Become a Partner',
      portalCustomer: 'Customer Portal',
      portalPartner: 'Partner Portal',
      portalWorkspace: 'Employee Workspace',
      portalAdmin: 'Admin Console',
      portalAutomation: 'Automation Center',
      portalReadiness: 'System Readiness',
    },
    mobileGroups: {
      infra: 'Domains & Infrastructure',
      solutions: 'Websites, Software & AI',
      ecosystem: 'Ecosystem & 25 Industries',
      marketplace: 'Marketplace & Partners',
      support: 'Resources & Support',
      portals: 'Management Portals',
    },
  },
  hero: {
    title: 'One Platform. Every Digital Business Solution.',
    subtitle:
      'Unify domains, hosting, websites, ERP software, AI automation, and your partner network inside a single operating hub.',
    ctaPrimary: 'Explore Solutions',
    ctaSecondary: 'Domain Pricing',
    ctaTertiary: 'Solution Finder',
    carouselAria: 'NEXO ONE Featured Banners',
    prevAria: 'Previous banner',
    nextAria: 'Next banner',
    pauseAria: 'Pause banner rotation',
    resumeAria: 'Resume banner rotation',
    myPortalLink: 'My NEXO →',
    slides: [
      {
        id: 'superstore',
        order: '01',
        shortLabel: 'Cloud & Superstore',
        eyebrow: 'Digital Business Superstore',
        title: 'One Platform. Every Digital Business Solution.',
        subtitle:
          'Unify domains, hosting, websites, ERP software, AI automation, and your partner network inside a single operating hub.',
        imageAlt: 'NEXO ONE digital infrastructure hub with navy glass server architecture',
        primaryCtaLabel: 'Explore Solutions',
        secondaryCtaLabel: 'Domain Pricing',
        metaLine: 'One Account · One Dashboard · nexoone.asia',
      },
      {
        id: 'ai-automation',
        order: '02',
        shortLabel: 'AI & Automation',
        eyebrow: 'AI & Workflow Automation',
        title: 'Smart workflow automation for modern teams.',
        subtitle:
          'From our rule-based Solution Finder to SOCIVI, ViecAI, and standardized automation flows that eliminate repetitive tasks.',
        imageAlt: 'Glowing blue and teal AI automation modules over a dark navy grid',
        primaryCtaLabel: 'Open Solution Finder',
        secondaryCtaLabel: 'Explore SOCIVI',
        metaLine: 'Rule-based Advisor · SOCIVI · ViecAI · n8n',
      },
      {
        id: 'ecosystem-growth',
        order: '03',
        shortLabel: 'Ecosystem & Partners',
        eyebrow: 'Connected Ecosystem & Growth',
        title: 'Scale with 14 connected platforms and partners.',
        subtitle:
          'Discover NEXO ERP, VinaOffice, NESTRA, NTrip, VietSource, VISTA24, HocHanh, BIZBOX, and verified client reference projects.',
        imageAlt: 'Modern technology workspace overlooking a city skyline at dusk',
        primaryCtaLabel: 'View Ecosystem',
        secondaryCtaLabel: 'Partner Program',
        metaLine: 'Client Showcase · Partner Portal · Multi-Org',
      },
    ],
  },
  superstore: {
    eyebrow: 'Digital Business Superstore',
    heading: '8 Unified Solution Groups',
    viewAll: 'Full catalog',
    groups: {
      infrastructure: { name: 'NEXO Infrastructure', tagline: 'Domains, Hosting, Cloud VPS & Business Email' },
      web: { name: 'NEXO Web', tagline: 'Corporate websites, E-commerce & landing pages' },
      software: { name: 'NEXO Software', tagline: 'ERP, CRM, HRM & digital workplace' },
      ai: { name: 'NEXO AI', tagline: 'Solution Finder, chatbots & workflow automation' },
      marketing: { name: 'NEXO Marketing', tagline: 'SEO, content & digital growth' },
      marketplace: { name: 'NEXO Marketplace', tagline: 'Digital services, templates & integrations' },
      partners: { name: 'NEXO Partners', tagline: 'Affiliate, agency, reseller & delivery partners' },
      ecosystem: { name: 'NEXO Ecosystem', tagline: '14 specialized platforms in one ecosystem' },
    },
  },
  home: {
    searchTabs: {
      domain: 'Domains',
      website: 'Websites',
      hosting: 'Hosting',
      marketplace: 'Marketplace',
      software: 'Software',
    },
    searchPlaceholders: {
      domain: 'Enter a domain name (e.g. mycompany)...',
      website: 'Search website templates (e.g. coffee, spa, retail)...',
      hosting: 'Search NVMe / WordPress hosting plans...',
      marketplace: 'Search design, SEO, automation services...',
      software: 'Search ERP, CRM, SaaS solutions...',
    },
    searchBtn: 'Search',
    statsPlatforms: 'platforms',
    statsCaseStudies: 'case studies',
    marqueeLabel: 'Ecosystem →',
    domainBarTitle: 'Live Domain Availability',
    domainBarSubtitle: 'RDAP / DNS lookup · Final registration confirmed via accredited registrar.',
    domainExtAria: 'Select domain extension',
    directoryHeading: 'Explore Each Section in Detail',
    directorySub: 'Expand only what you need—keeping the homepage clean, scannable, and executive-ready.',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    expandLabel: 'Expand',
    collapseLabel: 'Collapse',
    detailLink: 'Details →',
    quoteOnlyLabel: 'Contact for quote',
    contactConsult: 'Inquire →',
    includedLabel: 'Includes:',
    coreItemsSuffix: 'core modules',
    fromPricePrefix: 'From',
    chooseLabel: 'Select →',
    serviceUnitSuffix: 'items',
    allFilter: 'All',
    ecoStatuses: {
      'External Link': 'External Link',
      'Manual Fulfillment': 'Manual Fulfillment',
      'Coming Soon': 'Coming Soon',
      Draft: 'Draft',
    },
    panels: {
      ecosystem: {
        eyebrow: 'Ecosystem',
        title: 'Connected Software Products & Platforms',
        summary: 'NEXO ERP, VinaOffice, NESTRA, NTrip, SOCIVI, BIZBOX, VietSource, ViecAI, VISTA24, HocHanh...',
        count: '{n} products · {live} live websites',
        action: 'Ecosystem page',
      },
      catalog: {
        eyebrow: 'Catalog',
        title: 'Service Catalog & Business Need Paths',
        summary: '12 standardized product categories plus 8 quick-start paths aligned to business goals.',
        count: '{n} services · 12 categories',
        action: 'View all',
        tabCat: '12 Service Categories',
        tabNeeds: '8 Common Needs',
      },
      packages: {
        eyebrow: 'Packages',
        title: '10 Recommended Business Solution Packages',
        summary: 'Startup, SME, Retail, F&B, Hotel, Property, Office, Manufacturing, Education, Enterprise.',
        count: '10 packages · Scoped quotation',
        action: 'Open Builder',
        notice: 'During pre-commercial mode, packages strictly use CONTACT_FOR_QUOTE—no unapproved commercial pricing is shown.',
      },
      industries: {
        eyebrow: 'Industries',
        title: '25 Industry-Specific Solution Blueprints',
        summary: 'F&B, Retail, Supply Chain, Manufacturing, Agriculture, Export, Real Estate, Hospitality, Education...',
        count: '{n} industries',
        action: 'View all 25',
      },
      showcase: {
        eyebrow: 'Showcase',
        title: 'Live Websites & Reference Projects',
        summary: 'SOCIVI, Mama Care 360, Ginseng Corporate, CUBIC Architecture, AGRI GROW, ROAR COFFEE®.',
        count: '{n} projects',
        action: 'Showcase Hub',
      },
      marketplace: {
        eyebrow: 'Marketplace',
        title: 'Website Templates, Services & Digital Assets',
        summary: 'Browse ready-made website templates, vetted partner services, and downloadable resources.',
        count: '{tpl} templates · {svc} services',
        action: 'Open Marketplace',
        tabTpl: 'Templates ({n})',
        tabSvc: 'Services ({n})',
        tabAssets: 'Digital Assets ({n})',
      },
      tools: {
        eyebrow: 'Tools',
        title: '20 Free Business Utility Tools',
        summary: 'Calculators for cost, ROAS, domain naming, SEO checklists, and quick operations support.',
        count: '{n} tools',
        action: 'Open all',
      },
      process: {
        eyebrow: 'Methodology',
        title: '6-Step Delivery Process & Commitments',
        summary: 'Single point of accountability, transparent scoping, role-based security, and post-launch care.',
        count: '6 steps · 6 principles',
      },
      resources: {
        eyebrow: 'Resources',
        title: 'Knowledge Base, Articles & FAQ',
        summary: 'Platform guides, engineering insights, and quick answers for common questions.',
        count: '{blog} articles · {faq} FAQs',
        action: 'Knowledge Base',
        tabFaq: 'FAQ',
        tabBlog: 'Latest Articles',
      },
    },
    needs: [
      { title: 'Launch Fast Online', desc: 'Domain, landing page, business email, and starter brand kit.' },
      { title: 'Build Your Brand', desc: 'Logo, visual identity, corporate website, and capability deck.' },
      { title: 'Sell Online', desc: 'E-commerce storefront with omnichannel fulfillment workflows.' },
      { title: 'Run Operations', desc: 'Unified NEXO ERP, CRM, HR, inventory, and receivables.' },
      { title: 'Grow Revenue', desc: 'SEO, performance ads, content engine, and conversion tracking.' },
      { title: 'Automate with AI & n8n', desc: 'AI assistants, lead routing, and automated back-office workflows.' },
      { title: 'Managed IT Care', desc: 'Outsourced IT, backups, uptime monitoring, and helpdesk.' },
      { title: 'Digital Transformation', desc: 'Current-state audit and phased implementation roadmap.' },
    ],
    processSteps: [
      'Discovery intake',
      'Analysis & scoping',
      'Transparent quote',
      'Project delivery',
      'Acceptance & handover',
      'Support & expansion',
    ],
    commitments: [
      { title: 'One Technology Partner', desc: 'Centralized oversight for infrastructure, web, software, and vendors.' },
      { title: 'Transparent Pricing', desc: 'No unapproved live pricing; setup and recurring fees separated clearly.' },
      { title: 'Modular Architecture', desc: 'Start lean and scale cleanly into ERP and workflow automation.' },
      { title: 'Unified Tracking', desc: 'Manage orders, quotes, support tickets, and renewals in My NEXO.' },
      { title: 'Role-Based Security', desc: 'Strict account and organization isolation with fail-closed access.' },
      { title: 'Honest Execution', desc: 'Clear processes and verified status—no fabricated metrics or fake data.' },
    ],
    finderCard: {
      eyebrow: 'Solution Finder',
      title: 'Not sure where to start?',
      desc: 'Select your industry, team size, and goal—get phased recommendations and submit a consultation request in minutes.',
      primaryCta: 'Open Solution Finder',
      secondaryCta: 'Contact Sales',
    },
    partnerCard: {
      eyebrow: 'Partner Ecosystem',
      title: 'Grow with our partner network',
      desc: 'Built for affiliates, agencies, resellers, and delivery partners. Manage official nexoone.asia referral links and work orders.',
      primaryCta: 'Become a Partner',
      secondaryCta: 'Partner Portal',
    },
  },
  searchModal: {
    placeholder: 'Search services, products, tools, guides...',
    closeLabel: 'Close search',
    filterAvailability: 'Availability',
    filterBilling: 'Billing',
    filterAll: 'All',
    filterAvailable: 'Available',
    filterQuoteOnly: 'Contact for quote',
    filterComingSoon: 'Coming soon',
    recentTitle: 'Recent searches',
    suggestedTitle: 'Quick suggestions',
    suggestedTerms: ['Business Hosting', 'Corporate Website', 'NEXO ERP', 'n8n', 'SEO', 'ROAS', 'AI Chatbot'],
    emptyPrefix: 'No results found for',
    groupProducts: 'Services & Products',
    groupEcosystem: 'Ecosystem & Integrations',
    groupPackages: 'Business Solution Packages',
    groupIndustries: 'Industry Solutions',
    groupCategories: 'Categories',
    groupTools: 'Free Tools',
    groupArticles: 'Articles & Guides',
    quoteBadge: 'Contact for quote',
    badgeGuide: 'Guide',
    badgeBlog: 'Article',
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
    demoBadge: 'Sample Data',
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
    aiAdvisor: 'Smart Solution Advisor',
    industries: 'Industry Solutions',
    marketplace: 'Featured Digital Marketplace',
    freeTools: 'Free Business Tools',
    portfolio: 'Showcase & Reference Case Studies',
    process: '6-Step Implementation Process',
    whyNexo: 'Why Businesses Choose NEXO ONE',
    partnerProgram: 'Partner & Affiliate Network',
    knowledgeHub: 'Knowledge Hub & Blog',
    faq: 'Frequently Asked Questions',
    finalCta: 'Ready to unify your business technology stack?',
  },
  footer: {
    tagline:
      'One platform. Every solution. Unifying cloud infrastructure, websites, ERP, AI automation, digital marketing, and marketplace services.',
    newsletterPlaceholder: 'Work email for tech updates...',
    newsletterBtn: 'Subscribe',
    newsletterInvalid: 'Please enter a valid email address.',
    newsletterSuccess: 'Newsletter request recorded.',
    colServicesTitle: 'Services & Store',
    colResourcesTitle: 'Resources & Partners',
    colPortalsTitle: 'Portals & Support',
    linkDomains: 'Domains & Pricing',
    linkHosting: 'Hosting & Cloud VPS',
    linkTemplates: 'Website Templates',
    linkSoftware: 'Software & ERP',
    linkMarketing: 'Digital Marketing & AI',
    linkMarketplace: 'Multi-Vendor Marketplace',
    linkTools: '20 Free Business Tools',
    linkAdvisor: 'Smart Solution Advisor',
    linkIndustries: '25 Industry Solutions',
    linkPartners: 'Partner Program',
    linkAffiliate: 'Affiliate Network',
    linkSupport: 'Support Center',
    linkDevelopers: 'Developer Center',
    linkAbout: 'About',
    linkContact: 'Contact',
    linkStatus: 'Status',
    copyright: '© 2026 NEXO ONE. All rights reserved.',
    demoNotice:
      'Version V3.5 runs in pre-commercial mode. No live payments or automated payouts are executed.',
  },
};

const zh: TranslationDict = {
  localeName: '简体中文',
  nav: {
    solutions: '解决方案',
    services: '服务目录',
    products: '生态产品',
    industries: '行业方案',
    marketplace: '服务市场',
    pricing: '价格方案',
    resources: '资源中心',
    partners: '合作伙伴',
    login: '登录',
    getStarted: '立即开始',
    supportCenter: '帮助中心',
    systemStatus: '系统状态',
    searchPlaceholder: '搜索服务、产品、工具或指南...',
    preCommercialBar: 'NEXO ONE — 商用筹备平台',
    languageLabel: '语言',
    currencyLabel: '币种',
    searchAria: '全站搜索',
    cartAria: '购物车',
    mobileMenuOpenAria: '打开移动菜单',
    mobileMenuCloseAria: '关闭移动菜单',
    mainNavAria: '主导航',
    homeAria: 'NEXO ONE 首页',
    accountAdmin: '管理后台',
    accountSuperAdmin: '超级管理员',
    accountWorkspace: '员工工作台',
    accountPartner: '合作门户',
    accountPortal: '账户中心',
    mobileHome: '首页',
    mobileServices: '服务',
    mobileSearch: '搜索',
    mobileCart: '购物车',
    mobileMenu: '菜单',
    mobileBuildSolution: '定制方案',
    mobileQuickSearchPlaceholder: '搜索服务、域名、25个行业...',
    mobileBottomNavAria: '移动端快捷导航',
    mobileDrawerAria: '移动端导航菜单',
  },
  mega: {
    servicesInfraTitle: '域名与云基础设施',
    servicesWebTitle: '网站与电子商务',
    servicesTechTitle: '软件、营销与人工智能',
    servicesMarketCardTitle: '多商户服务市场',
    servicesMarketCardDesc: '连接经审核的专业服务团队与交付伙伴。',
    servicesMarketCardCta: '进入服务市场',
    servicesAll12: '全部12大服务分类',
    servicesSellerDir: '服务商目录',
    solutionsSizeTitle: '按规模与目标',
    solutionsEcoTitle: '基础设施与生态',
    solutionsHelperTitle: '不确定从哪里开始？',
    solutionsHelperDesc: '输入企业规模与目标，规则顾问将为您推荐分阶段落地路径。',
    solutionsHelperCta: '打开方案顾问',
    resourcesToolsTitle: '工具与知识库',
    resourcesSupportTitle: '支持与技术',
    resourcesCompanyTitle: '关于企业',
    links: {
      domainHub: '域名中心',
      domainLiveSearch: '实时域名查询',
      domainPricing: '域名后缀价格',
      domainBulk: '批量查询域名',
      hostingFast: '高速主机',
      cloudVps: '云服务器与 VPS',
      cloudConfig: '自定义云配置',
      businessEmail: '企业邮箱',
      webService: '网站建设服务',
      webTemplates: '30+ 精选网站模板',
      webBuilder: '12步网站配置器',
      webCustom: '定制化设计开发',
      webMaintenance: '网站运维与优化',
      domainTransfer: '域名转入',
      domainRenewal: '续费指南',
      softwareSaas: '企业软件与 SaaS',
      erpConfig: 'NEXO ERP 配置',
      marketingPkg: '数字营销套餐',
      marketingConfig: '广告投放配置',
      creativeBrand: '创意与品牌设计',
      creativeBrief: '提交设计需求',
      aiAutomation: '人工智能与自动化',
      aiConfig: '智能流程配置',
      bizPackages: '企业解决方案套餐',
      solutionBuilder: '方案自由配置',
      aiAdvisor: '智能方案顾问',
      compareProducts: '产品与服务对比',
      domainSearch: '域名查询',
      ecoLabel: 'NEXO ONE 生态系统',
      integrationReg: '集成平台目录',
      digitalAssets: '数字资产与续费管理',
      freeTools20: '20款免费效率工具',
      blogInsights: '专栏文章与洞察',
      academy: 'NEXO 学院',
      portfolio: '案例与实景展示',
      supportCenter: '帮助中心',
      knowledgeBase: '知识库',
      systemStatus: '系统状态',
      developerCenter: '开发者中心',
      aboutNexo: '关于 NEXO ONE',
      promotions: '优惠活动',
      careers: '加入我们',
      contact: '联系我们',
      industry25: '25大行业解决方案',
      marketplaceDigital: '数字资源市场',
      partnerProgram: '合作伙伴与推广计划',
      partnerRegister: '申请成为合作伙伴',
      portalCustomer: '客户门户',
      portalPartner: '合作伙伴门户',
      portalWorkspace: '员工工作台',
      portalAdmin: '管理控制台',
      portalAutomation: '自动化中心',
      portalReadiness: '系统就绪度',
    },
    mobileGroups: {
      infra: '域名与基础设施',
      solutions: '网站、软件与智能',
      ecosystem: '生态与25大行业',
      marketplace: '服务市场与合作',
      support: '资源与支持',
      portals: '管理门户',
    },
  },
  hero: {
    title: '一个平台，赋能全场景数字业务。',
    subtitle: '将域名、主机、网站、ERP管理软件、智能自动化与合作伙伴网络整合于统一运营平台。',
    ctaPrimary: '咨询方案',
    ctaSecondary: '域名价格',
    ctaTertiary: '方案顾问',
    carouselAria: 'NEXO ONE 精选横幅',
    prevAria: '上一张横幅',
    nextAria: '下一张横幅',
    pauseAria: '暂停自动轮播',
    resumeAria: '恢复自动轮播',
    myPortalLink: '进入 My NEXO →',
    slides: [
      {
        id: 'superstore',
        order: '01',
        shortLabel: '云基建与平台',
        eyebrow: '企业级数字解决方案平台',
        title: '一个平台，赋能全场景数字业务。',
        subtitle: '将域名、主机、网站、ERP管理软件、智能自动化与合作伙伴网络整合于统一运营平台。',
        imageAlt: '深蓝玻璃建筑风格的 NEXO ONE 数字化基础设施视觉图',
        primaryCtaLabel: '咨询方案',
        secondaryCtaLabel: '域名价格',
        metaLine: '单一账号 · 统一控制台 · nexoone.asia',
      },
      {
        id: 'ai-automation',
        order: '02',
        shortLabel: '智能与自动化',
        eyebrow: '智能与工作流自动化',
        title: '为现代团队打造高效智能运营流程。',
        subtitle: '从规则顾问到 SOCIVI、ViecAI 及标准化自动化流程，大幅减少重复性人工操作。',
        imageAlt: '深蓝背景上的智能自动化模块与发光流程网络',
        primaryCtaLabel: '打开方案顾问',
        secondaryCtaLabel: '了解 SOCIVI',
        metaLine: '规则顾问 · SOCIVI · ViecAI · n8n',
      },
      {
        id: 'ecosystem-growth',
        order: '03',
        shortLabel: '生态与伙伴',
        eyebrow: '互联生态与业务增长',
        title: '携手14大生态平台与合作伙伴共同扩张。',
        subtitle: '探索 NEXO ERP、VinaOffice、NESTRA、NTrip、VietSource、VISTA24、HocHanh、BIZBOX 及真实客户案例。',
        imageAlt: '俯瞰黄昏城市天际线的现代科技办公空间',
        primaryCtaLabel: '浏览生态产品',
        secondaryCtaLabel: '成为合作伙伴',
        metaLine: '客户案例 · 合作门户 · 多组织架构',
      },
    ],
  },
  superstore: {
    eyebrow: '企业级数字解决方案平台',
    heading: '8大整合解决方案矩阵',
    viewAll: '查看全部目录',
    groups: {
      infrastructure: { name: 'NEXO Infrastructure', tagline: '域名、主机、云服务器与企业邮箱' },
      web: { name: 'NEXO Web', tagline: '企业官网、电商平台与营销落地页' },
      software: { name: 'NEXO Software', tagline: 'ERP、CRM、人事与数字办公' },
      ai: { name: 'NEXO AI', tagline: '方案顾问、智能客服与流程自动化' },
      marketing: { name: 'NEXO Marketing', tagline: '搜索引擎优化、内容与数字增长' },
      marketplace: { name: 'NEXO Marketplace', tagline: '数字服务、模板与系统集成' },
      partners: { name: 'NEXO Partners', tagline: '推广、代理、转售与交付伙伴' },
      ecosystem: { name: 'NEXO Ecosystem', tagline: '14个垂直领域专业平台矩阵' },
    },
  },
  home: {
    searchTabs: {
      domain: '域名',
      website: '网站',
      hosting: '主机',
      marketplace: '市场',
      software: '软件',
    },
    searchPlaceholders: {
      domain: '输入域名（例如：mycompany）...',
      website: '搜索网站模板（例如：咖啡、美容、零售）...',
      hosting: '搜索高速主机方案...',
      marketplace: '搜索设计、SEO、自动化服务...',
      software: '搜索 ERP、CRM、SaaS 解决方案...',
    },
    searchBtn: '搜索',
    statsPlatforms: '生态平台',
    statsCaseStudies: '客户案例',
    marqueeLabel: '生态矩阵 →',
    domainBarTitle: '实时域名可用性查询',
    domainBarSubtitle: 'RDAP / DNS 查询 · 正式注册需通过授权注册商确认。',
    domainExtAria: '选择域名后缀',
    directoryHeading: '按模块展开浏览详情',
    directorySub: '仅展开您关心的内容，让首页保持简洁、清晰、易于决策。',
    expandAll: '全部展开',
    collapseAll: '全部收起',
    expandLabel: '展开详情',
    collapseLabel: '收起',
    detailLink: '详情 →',
    quoteOnlyLabel: '联系报价',
    contactConsult: '咨询 →',
    includedLabel: '包含：',
    coreItemsSuffix: '项核心模块',
    fromPricePrefix: '起价',
    chooseLabel: '选择 →',
    serviceUnitSuffix: '项',
    allFilter: '全部',
    ecoStatuses: {
      'External Link': '外部链接',
      'Manual Fulfillment': '人工交付',
      'Coming Soon': '即将上线',
      Draft: '草稿',
    },
    panels: {
      ecosystem: {
        eyebrow: '生态系统',
        title: '软件产品与互联平台矩阵',
        summary: 'NEXO ERP、VinaOffice、NESTRA、NTrip、SOCIVI、BIZBOX、VietSource、ViecAI、VISTA24、HocHanh...',
        count: '{n} 个产品 · {live} 个在线站点',
        action: '进入生态页',
      },
      catalog: {
        eyebrow: '服务目录',
        title: '标准化服务分类与业务需求路径',
        summary: '12大标准化服务类别及8条按业务目标划分的快捷路径。',
        count: '{n} 项服务 · 12 个分类',
        action: '查看全部',
        tabCat: '12大服务分类',
        tabNeeds: '8大常见需求',
      },
      packages: {
        eyebrow: '方案套餐',
        title: '10套推荐企业数字化套餐',
        summary: '初创、中小企业、零售、餐饮、酒店、地产、办公、制造、教育、大型集团。',
        count: '10 套方案 · 按需报价',
        action: '定制配置',
        notice: '商用筹备阶段所有套餐统一采用“联系报价”，不展示未经审批的商业价格。',
      },
      industries: {
        eyebrow: '行业方案',
        title: '25大行业专属数字化蓝图',
        summary: '餐饮、零售、供应链、制造、农业、外贸、地产、酒店、教育等行业。',
        count: '{n} 个行业',
        action: '查看全部25项',
      },
      showcase: {
        eyebrow: '客户案例',
        title: '已上线的网站与参考平台',
        summary: 'SOCIVI、Mama Care 360、Ginseng Corporate、CUBIC Architecture、AGRI GROW、ROAR COFFEE®。',
        count: '{n} 个项目',
        action: '案例中心',
      },
      marketplace: {
        eyebrow: '服务市场',
        title: '网站模板、合作服务与数字资产',
        summary: '浏览现成网站模板、已审核的合作伙伴服务与可下载资源。',
        count: '{tpl} 套模板 · {svc} 项服务',
        action: '进入市场',
        tabTpl: '网站模板 ({n})',
        tabSvc: '服务市场 ({n})',
        tabAssets: '数字资产 ({n})',
      },
      tools: {
        eyebrow: '效率工具',
        title: '20款企业免费实用工具',
        summary: '成本测算、ROAS计算、域名构思、SEO检查清单等快捷工具。',
        count: '{n} 款工具',
        action: '打开全部',
      },
      process: {
        eyebrow: '交付方法',
        title: '6步实施流程与透明承诺',
        summary: '单一责任窗口、费用结构清晰、权限隔离安全与持续售后支持。',
        count: '6 个步骤 · 6 项原则',
      },
      resources: {
        eyebrow: '资源中心',
        title: '知识库、专栏文章与常见问题',
        summary: '平台使用指南、技术分享与高频问题解答。',
        count: '{blog} 篇文章 · {faq} 个问答',
        action: '知识库',
        tabFaq: '常见问题',
        tabBlog: '最新文章',
      },
    },
    needs: [
      { title: '快速线上启动', desc: '域名、落地页、企业邮箱与基础品牌形象。' },
      { title: '品牌形象建设', desc: '标志设计、视觉规范、官网与企业画册。' },
      { title: '线上商城销售', desc: '电商网站与全渠道订单履约流程。' },
      { title: '企业集中管理', desc: '整合 ERP、CRM、人事、库存与应收账款。' },
      { title: '业绩持续增长', desc: 'SEO、效果广告、内容运营与转化追踪。' },
      { title: '智能流程自动化', desc: '智能客服、线索分配与自动化办公流程。' },
      { title: 'IT运维托管', desc: 'IT外包、数据备份、在线率监控与工单支持。' },
      { title: '数字化转型咨询', desc: '现状评估与分阶段落地路线图。' },
    ],
    processSteps: ['需求调研', '方案分析', '透明报价', '项目实施', '验收交付', '运维扩展'],
    commitments: [
      { title: '单一技术窗口', desc: '集中统筹基础设施、网站、软件与合作供应商。' },
      { title: '费用透明公开', desc: '绝不展示未审批价格，清晰区分一次性与周期费用。' },
      { title: '模块化可扩展', desc: '轻量化起步，平滑升级至 ERP 与自动化体系。' },
      { title: '统一进度追踪', desc: '在 My NEXO 集中管理订单、报价、工单与续费。' },
      { title: '安全权限隔离', desc: '按账户与组织严格隔离数据，默认拒绝未授权访问。' },
      { title: '务实透明交付', desc: '流程清晰、状态真实，绝不虚构数据或指标。' },
    ],
    finderCard: {
      eyebrow: '方案顾问',
      title: '不确定从哪里开始？',
      desc: '选择行业、规模与目标，快速获取分阶段优先级建议并提交咨询请求。',
      primaryCta: '打开方案顾问',
      secondaryCta: '联系顾问',
    },
    partnerCard: {
      eyebrow: '伙伴网络',
      title: '携手合作伙伴网络共赢增长',
      desc: '面向推广伙伴、代理商与交付团队，统一管理 nexoone.asia 官方推广链接与工单。',
      primaryCta: '申请成为伙伴',
      secondaryCta: '伙伴门户',
    },
  },
  searchModal: {
    placeholder: '搜索服务、产品、工具或指南...',
    closeLabel: '关闭搜索',
    filterAvailability: '状态',
    filterBilling: '周期',
    filterAll: '全部',
    filterAvailable: '可用',
    filterQuoteOnly: '联系报价',
    filterComingSoon: '即将上线',
    recentTitle: '最近搜索',
    suggestedTitle: '热门搜索推荐',
    suggestedTerms: ['企业主机', '企业官网', 'NEXO ERP', 'n8n', 'SEO', 'ROAS', '智能客服'],
    emptyPrefix: '未找到相关结果：',
    groupProducts: '服务与产品',
    groupEcosystem: '生态系统与集成',
    groupPackages: '企业解决方案套餐',
    groupIndustries: '行业解决方案',
    groupCategories: '服务分类',
    groupTools: '免费工具',
    groupArticles: '文章与指南',
    quoteBadge: '联系报价',
    badgeGuide: '指南',
    badgeBlog: '文章',
  },
  common: {
    viewAll: '查看全部',
    learnMore: '了解更多',
    addToCart: '加入购物车',
    buyNow: '立即购买',
    requestQuote: '申请报价',
    consultNow: '预约咨询',
    save: '保存更改',
    cancel: '取消',
    confirm: '确认',
    reset: '重置',
    search: '搜索',
    filter: '筛选',
    sort: '排序',
    exportCsv: '导出 CSV',
    printPdf: '打印 / 导出 PDF',
    demoBadge: '示例数据',
    backToHome: '返回首页',
    noResults: '未找到匹配结果。',
    monthly: '按月',
    quarterly: '按季',
    annually: '按年',
    project: '按项目',
    oneTime: '一次性',
  },
  sections: {
    domainHeading: '用一个好域名开启您的品牌。',
    domainPlaceholder: '输入您想查询的域名（例如：roarcoffee）',
    domainButton: '查询域名',
    quickActions: '快捷操作',
    byNeed: '按企业需求选择方案',
    serviceCategories: '12大核心服务分类',
    ecosystem: 'NEXO ONE 生态系统',
    featuredPricing: '推荐企业套餐',
    aiAdvisor: '智能方案顾问',
    industries: '行业解决方案',
    marketplace: '精选数字市场',
    freeTools: '企业免费工具',
    portfolio: '案例展示',
    process: '6步实施流程',
    whyNexo: '为什么选择 NEXO ONE',
    partnerProgram: '合作伙伴与推广计划',
    knowledgeHub: '知识中心与博客',
    faq: '常见问题',
    finalCta: '准备好统一升级您的企业技术栈了吗？',
  },
  footer: {
    tagline: '一个平台，全面赋能。将云基础设施、网站、ERP、智能自动化、数字营销与服务市场融为一体。',
    newsletterPlaceholder: '输入邮箱订阅技术动态...',
    newsletterBtn: '订阅',
    newsletterInvalid: '请输入有效的邮箱地址。',
    newsletterSuccess: '已记录您的订阅请求。',
    colServicesTitle: '服务与商店',
    colResourcesTitle: '资源与伙伴',
    colPortalsTitle: '门户与支持',
    linkDomains: '域名与价格',
    linkHosting: '主机与云服务器',
    linkTemplates: '网站模板库',
    linkSoftware: '软件与 ERP',
    linkMarketing: '数字营销与智能',
    linkMarketplace: '多商户服务市场',
    linkTools: '20款免费工具',
    linkAdvisor: '智能方案顾问',
    linkIndustries: '25大行业方案',
    linkPartners: '合作伙伴计划',
    linkAffiliate: '推广联盟',
    linkSupport: '帮助中心',
    linkDevelopers: '开发者中心',
    linkAbout: '关于我们',
    linkContact: '联系我们',
    linkStatus: '系统状态',
    copyright: '© 2026 NEXO ONE. 保留所有权利。',
    demoNotice: '当前 V3.5 版本运行于商用筹备模式，不执行真实收款或自动结算。',
  },
};

const ja: TranslationDict = {
  localeName: '日本語',
  nav: {
    solutions: 'ソリューション',
    services: 'サービス',
    products: 'エコシステム',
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
    preCommercialBar: 'NEXO ONE — プレ商用プラットフォーム',
    languageLabel: '言語',
    currencyLabel: '通貨',
    searchAria: 'サイト内検索',
    cartAria: 'カート',
    mobileMenuOpenAria: 'メニューを開く',
    mobileMenuCloseAria: 'メニューを閉じる',
    mainNavAria: 'メインナビゲーション',
    homeAria: 'NEXO ONE ホーム',
    accountAdmin: '管理画面',
    accountSuperAdmin: '統括管理',
    accountWorkspace: 'ワークスペース',
    accountPartner: 'パートナー',
    accountPortal: 'ポータル',
    mobileHome: 'ホーム',
    mobileServices: 'サービス',
    mobileSearch: '検索',
    mobileCart: 'カート',
    mobileMenu: 'メニュー',
    mobileBuildSolution: '構成を作成',
    mobileQuickSearchPlaceholder: 'サービス・ドメイン・25業種を検索...',
    mobileBottomNavAria: 'モバイルクイックナビ',
    mobileDrawerAria: 'モバイルナビゲーション',
  },
  mega: {
    servicesInfraTitle: 'ドメイン・クラウド基盤',
    servicesWebTitle: 'Web制作・ECサイト',
    servicesTechTitle: 'ソフト・マーケ・AI',
    servicesMarketCardTitle: 'マルチベンダー市場',
    servicesMarketCardDesc: '審査済みの専門家や制作会社とスムーズに連携します。',
    servicesMarketCardCta: 'マーケットへ',
    servicesAll12: '全12サービスカテゴリ',
    servicesSellerDir: '出品者ディレクトリ',
    solutionsSizeTitle: '規模・目的別',
    solutionsEcoTitle: '基盤・エコシステム',
    solutionsHelperTitle: '何から始めるか迷っていますか？',
    solutionsHelperDesc: '規模と課題を選ぶと、ルールベースの案内が段階的な導入計画をご提案します。',
    solutionsHelperCta: '構成ガイドを開く',
    resourcesToolsTitle: 'ツール・ナレッジ',
    resourcesSupportTitle: 'サポート・技術',
    resourcesCompanyTitle: '企業情報',
    links: {
      domainHub: 'ドメインセンター',
      domainLiveSearch: 'リアルタイム検索',
      domainPricing: 'ドメイン料金表',
      domainBulk: '一括ドメイン検索',
      hostingFast: '高速ホスティング',
      cloudVps: 'クラウドVPS・サーバー',
      cloudConfig: 'クラウド構成ツール',
      businessEmail: '法人メール',
      webService: 'Web制作サービス',
      webTemplates: '30以上のWebテンプレート',
      webBuilder: '12ステップ構成ツール',
      webCustom: 'フルオーダー制作',
      webMaintenance: '保守・運用最適化',
      domainTransfer: 'ドメイン移管',
      domainRenewal: '更新ガイド',
      softwareSaas: 'ソフト・SaaS',
      erpConfig: 'NEXO ERP 構成',
      marketingPkg: 'マーケ支援プラン',
      marketingConfig: '広告運用構成',
      creativeBrand: 'クリエイティブ・ブランド',
      creativeBrief: '制作ブリーフ送信',
      aiAutomation: 'AI・業務自動化',
      aiConfig: 'AI・n8n 構成',
      bizPackages: '法人向けパッケージ',
      solutionBuilder: 'ソリューション構成',
      aiAdvisor: 'スマート診断ガイド',
      compareProducts: '製品・サービス比較',
      domainSearch: 'ドメイン検索',
      ecoLabel: 'NEXO ONE エコシステム',
      integrationReg: '連携レジストリ',
      digitalAssets: 'デジタル資産・更新管理',
      freeTools20: '20の無料業務ツール',
      blogInsights: '記事・インサイト',
      academy: 'NEXO アカデミー',
      portfolio: '実績・導入事例',
      supportCenter: 'サポートセンター',
      knowledgeBase: 'ナレッジベース',
      systemStatus: '稼働状況',
      developerCenter: '開発者センター',
      aboutNexo: 'NEXO ONE について',
      promotions: 'キャンペーン',
      careers: '採用情報',
      contact: 'お問い合わせ',
      industry25: '25業種別ソリューション',
      marketplaceDigital: 'デジタルマーケット',
      partnerProgram: 'パートナー・紹介制度',
      partnerRegister: 'パートナー登録',
      portalCustomer: '顧客ポータル',
      portalPartner: 'パートナーポータル',
      portalWorkspace: '社員ワークスペース',
      portalAdmin: '管理コンソール',
      portalAutomation: '自動化センター',
      portalReadiness: 'システム準備状況',
    },
    mobileGroups: {
      infra: 'ドメイン・基盤',
      solutions: 'Web・ソフト・AI',
      ecosystem: 'エコシステム・25業種',
      marketplace: 'マーケット・パートナー',
      support: 'リソース・サポート',
      portals: '管理ポータル',
    },
  },
  hero: {
    title: 'ひとつの基盤で、あらゆる事業課題を解決。',
    subtitle: 'ドメイン・ホスティング・Web制作・ERP・AI自動化・パートナー連携を統合したビジネスプラットフォーム。',
    ctaPrimary: '導入相談へ',
    ctaSecondary: 'ドメイン料金',
    ctaTertiary: '構成ガイド',
    carouselAria: 'NEXO ONE 特集バナー',
    prevAria: '前のバナー',
    nextAria: '次のバナー',
    pauseAria: '自動切替を一時停止',
    resumeAria: '自動切替を再開',
    myPortalLink: 'My NEXO へ →',
    slides: [
      {
        id: 'superstore',
        order: '01',
        shortLabel: '基盤・統合ストア',
        eyebrow: '法人向けデジタル統合ストア',
        title: 'ひとつの基盤で、あらゆる事業課題を解決。',
        subtitle: 'ドメイン・ホスティング・Web制作・ERP・AI自動化・パートナー連携を統合したビジネスプラットフォーム。',
        imageAlt: 'ネイビーブルーのガラス建築による NEXO ONE デジタル基盤イメージ',
        primaryCtaLabel: '導入相談へ',
        secondaryCtaLabel: 'ドメイン料金',
        metaLine: 'ワンアカウント · 統合管理画面 · nexoone.asia',
      },
      {
        id: 'ai-automation',
        order: '02',
        shortLabel: 'AI・自動化',
        eyebrow: 'AI・業務フロー自動化',
        title: '現代のチームのためのスマートな業務自動化。',
        subtitle: 'ルールベースの構成診断から SOCIVI・ViecAI・標準化ワークフローまで、定型業務の負担を軽減します。',
        imageAlt: 'ダークネイビー背景に光るAI自動化モジュール群',
        primaryCtaLabel: '構成ガイドを開く',
        secondaryCtaLabel: 'SOCIVI を見る',
        metaLine: 'ルール診断 · SOCIVI · ViecAI · n8n',
      },
      {
        id: 'ecosystem-growth',
        order: '03',
        shortLabel: '連携・パートナー',
        eyebrow: 'エコシステム連携と成長',
        title: '14の専門基盤とパートナー網で事業を拡大。',
        subtitle: 'NEXO ERP・VinaOffice・NESTRA・NTrip・VietSource・VISTA24・HocHanh・BIZBOX と実績事例をご案内。',
        imageAlt: '夕暮れの都市を望むモダンなテクノロジーオフィス空間',
        primaryCtaLabel: 'エコシステム一覧',
        secondaryCtaLabel: 'パートナー登録',
        metaLine: '導入事例 · パートナー基盤 · マルチ組織対応',
      },
    ],
  },
  superstore: {
    eyebrow: '法人向けデジタル統合ストア',
    heading: '8つの統合ソリューショングループ',
    viewAll: 'カテゴリ一覧',
    groups: {
      infrastructure: { name: 'NEXO Infrastructure', tagline: 'ドメイン・ホスティング・VPS・法人メール' },
      web: { name: 'NEXO Web', tagline: '企業サイト・EC・ランディングページ' },
      software: { name: 'NEXO Software', tagline: 'ERP・CRM・人事・デジタルオフィス' },
      ai: { name: 'NEXO AI', tagline: '構成診断・チャットボット・業務自動化' },
      marketing: { name: 'NEXO Marketing', tagline: 'SEO・コンテンツ・デジタル成長支援' },
      marketplace: { name: 'NEXO Marketplace', tagline: 'デジタルサービス・テンプレート・連携' },
      partners: { name: 'NEXO Partners', tagline: '紹介・代理店・再販・導入パートナー' },
      ecosystem: { name: 'NEXO Ecosystem', tagline: '14の専門プラットフォーム群' },
    },
  },
  home: {
    searchTabs: {
      domain: 'ドメイン',
      website: 'Web制作',
      hosting: 'サーバー',
      marketplace: 'マーケット',
      software: 'ソフト',
    },
    searchPlaceholders: {
      domain: 'ドメイン名を入力（例：mycompany）...',
      website: 'テンプレートを検索（例：カフェ、サロン）...',
      hosting: '高速ホスティングを検索...',
      marketplace: 'デザイン・SEO・自動化を検索...',
      software: 'ERP・CRM・SaaS を検索...',
    },
    searchBtn: '検索',
    statsPlatforms: '連携基盤',
    statsCaseStudies: '導入事例',
    marqueeLabel: 'エコシステム →',
    domainBarTitle: 'ドメイン空き状況チェック',
    domainBarSubtitle: 'RDAP / DNS 照会 · 正式登録は認定レジストラにて確定します。',
    domainExtAria: '拡張子を選択',
    directoryHeading: 'セクションごとに詳細を確認',
    directorySub: '必要な項目だけを開いて閲覧できるため、トップページはすっきりと見やすく保たれます。',
    expandAll: 'すべて展開',
    collapseAll: 'すべて閉じる',
    expandLabel: '詳細を開く',
    collapseLabel: '閉じる',
    detailLink: '詳細 →',
    quoteOnlyLabel: 'お見積り',
    contactConsult: '相談 →',
    includedLabel: '内容：',
    coreItemsSuffix: '項目の中核構成',
    fromPricePrefix: '下限',
    chooseLabel: '選択 →',
    serviceUnitSuffix: '件',
    allFilter: 'すべて',
    ecoStatuses: {
      'External Link': '外部リンク',
      'Manual Fulfillment': '手動対応',
      'Coming Soon': '公開予定',
      Draft: '下書き',
    },
    panels: {
      ecosystem: {
        eyebrow: 'エコシステム',
        title: '連携ソフトウェア製品・プラットフォーム',
        summary: 'NEXO ERP・VinaOffice・NESTRA・NTrip・SOCIVI・BIZBOX・VietSource・ViecAI・VISTA24・HocHanh...',
        count: '{n} 製品 · {live} 稼働サイト',
        action: '一覧ページ',
      },
      catalog: {
        eyebrow: 'カタログ',
        title: 'サービスカテゴリ・目的別ガイド',
        summary: '標準化された12カテゴリと事業目標別の8つの導入ルート。',
        count: '{n} サービス · 12カテゴリ',
        action: 'すべて見る',
        tabCat: '12カテゴリ',
        tabNeeds: '8つの課題別',
      },
      packages: {
        eyebrow: 'パッケージ',
        title: 'おすすめ法人パッケージ（全10種）',
        summary: 'スタートアップ・中小企業・小売・飲食・ホテル・不動産・オフィス・製造・教育・大企業。',
        count: '10パッケージ · 個別お見積り',
        action: '構成を作成',
        notice: 'プレ商用モードでは全パッケージが個別お見積りとなり、未承認価格は表示しません。',
      },
      industries: {
        eyebrow: '業種別',
        title: '25業種向け専用ソリューション',
        summary: '飲食・小売・物流・製造・農業・貿易・不動産・宿泊・教育など。',
        count: '{n} 業種',
        action: '全25業種を見る',
      },
      showcase: {
        eyebrow: '導入事例',
        title: '公開中のWebサイト・参考プロジェクト',
        summary: 'SOCIVI・Mama Care 360・Ginseng Corporate・CUBIC Architecture・AGRI GROW・ROAR COFFEE®。',
        count: '{n} 事例',
        action: '事例センター',
      },
      marketplace: {
        eyebrow: 'マーケット',
        title: 'Webテンプレート・サービス・デジタル資産',
        summary: 'テンプレート、審査済みパートナーサービス、ダウンロード資産を閲覧できます。',
        count: '{tpl} テンプレート · {svc} サービス',
        action: 'マーケットへ',
        tabTpl: 'テンプレート ({n})',
        tabSvc: 'サービス ({n})',
        tabAssets: 'デジタル資産 ({n})',
      },
      tools: {
        eyebrow: '無料ツール',
        title: '20の無料ビジネスツール',
        summary: '費用試算・ROAS計算・ドメイン案・SEOチェックなど即座に使える便利ツール。',
        count: '{n} ツール',
        action: 'すべて開く',
      },
      process: {
        eyebrow: '導入手順',
        title: '6ステップ導入プロセスと透明性への約束',
        summary: '窓口一元化、明確な費用区分、権限分離セキュリティ、導入後サポート。',
        count: '6ステップ · 6原則',
      },
      resources: {
        eyebrow: 'リソース',
        title: 'ナレッジ・記事・よくある質問',
        summary: '活用ガイド、技術記事、よくあるご質問をまとめて確認できます。',
        count: '{blog} 記事 · {faq} 質問',
        action: 'ナレッジベース',
        tabFaq: 'よくある質問',
        tabBlog: '最新記事',
      },
    },
    needs: [
      { title: '迅速に立ち上げる', desc: 'ドメイン・LP・法人メール・基本ブランド整備。' },
      { title: 'ブランドを構築', desc: 'ロゴ・デザイン規定・企業サイト・紹介資料。' },
      { title: 'オンライン販売', desc: 'ECサイト構築とオムニチャネル運用。' },
      { title: '経営・業務統合', desc: 'ERP・CRM・人事・在庫・請求を一元管理。' },
      { title: '売上・集客強化', desc: 'SEO・広告運用・コンテンツ・効果測定。' },
      { title: 'AI・業務自動化', desc: 'チャット支援・リード振分・自動化フロー。' },
      { title: 'IT保守・運用', desc: '外部IT・バックアップ・死活監視・窓口対応。' },
      { title: 'DX導入相談', desc: '現状診断と段階的な導入ロードマップ策定。' },
    ],
    processSteps: ['ヒアリング', '分析・提案', '明確な見積り', '構築・実装', '検収・納品', '保守・拡張'],
    commitments: [
      { title: '窓口の一元化', desc: '基盤・Web・ソフト・協力会社をまとめて管理。' },
      { title: '明確な料金区分', desc: '未承認価格は非表示。初期費用と継続費用を分離。' },
      { title: '段階的な拡張性', desc: '小さく始めてERPや自動化へ無理なく拡張。' },
      { title: '進捗の可視化', desc: '注文・見積り・チケット・更新を My NEXO で一元確認。' },
      { title: '権限セキュリティ', desc: 'アカウント・組織単位で厳格にデータを分離。' },
      { title: '誠実な運用', desc: '架空データや誇張を避け、検証済みの状態のみ表示。' },
    ],
    finderCard: {
      eyebrow: '構成ガイド',
      title: '何から始めればよいですか？',
      desc: '業種・規模・目標を選択すると、優先すべき導入項目と相談窓口をすぐにご案内します。',
      primaryCta: '構成ガイドを開く',
      secondaryCta: 'お問い合わせ',
    },
    partnerCard: {
      eyebrow: 'パートナー網',
      title: 'パートナーネットワークと共創する',
      desc: '紹介・代理店・実装パートナー向けに、nexoone.asia 公式リンクと案件管理を提供します。',
      primaryCta: 'パートナー登録',
      secondaryCta: 'パートナー基盤',
    },
  },
  searchModal: {
    placeholder: 'サービス・製品・ツール・ガイドを検索...',
    closeLabel: '検索を閉じる',
    filterAvailability: '状態',
    filterBilling: '周期',
    filterAll: 'すべて',
    filterAvailable: '利用可能',
    filterQuoteOnly: 'お見積り',
    filterComingSoon: '公開予定',
    recentTitle: '最近の検索',
    suggestedTitle: 'おすすめキーワード',
    suggestedTerms: ['ホスティング', '企業サイト', 'NEXO ERP', 'n8n', 'SEO', 'ROAS', 'チャットボット'],
    emptyPrefix: '該当する結果が見つかりません：',
    groupProducts: 'サービス・製品',
    groupEcosystem: 'エコシステム・連携',
    groupPackages: '法人パッケージ',
    groupIndustries: '業種別ソリューション',
    groupCategories: 'カテゴリ',
    groupTools: '無料ツール',
    groupArticles: '記事・ガイド',
    quoteBadge: 'お見積り',
    badgeGuide: 'ガイド',
    badgeBlog: '記事',
  },
  common: {
    viewAll: 'すべて見る',
    learnMore: '詳しく見る',
    addToCart: 'カートに入れる',
    buyNow: '今すぐ購入',
    requestQuote: '見積もり依頼',
    consultNow: '相談を予約',
    save: '保存',
    cancel: 'キャンセル',
    confirm: '確認',
    reset: 'リセット',
    search: '検索',
    filter: '絞り込み',
    sort: '並び替え',
    exportCsv: 'CSV出力',
    printPdf: '印刷 / PDF出力',
    demoBadge: 'サンプルデータ',
    backToHome: 'ホームへ戻る',
    noResults: '一致する結果が見つかりません。',
    monthly: '月額',
    quarterly: '四半期',
    annually: '年額',
    project: '案件単位',
    oneTime: '一回払い',
  },
  sections: {
    domainHeading: '理想のドメインでブランドを始めましょう。',
    domainPlaceholder: 'ドメイン名を入力（例：roarcoffee）',
    domainButton: '空き状況確認',
    quickActions: 'クイック操作',
    byNeed: '課題別ソリューション',
    serviceCategories: '12の主要サービスカテゴリ',
    ecosystem: 'NEXO ONE エコシステム',
    featuredPricing: 'おすすめパッケージ',
    aiAdvisor: 'スマート診断ガイド',
    industries: '業種別ソリューション',
    marketplace: 'デジタルマーケット',
    freeTools: '無料ビジネスツール',
    portfolio: '導入事例',
    process: '6ステップ導入プロセス',
    whyNexo: '選ばれる理由',
    partnerProgram: 'パートナー・紹介制度',
    knowledgeHub: 'ナレッジ・ブログ',
    faq: 'よくある質問',
    finalCta: 'ビジネス基盤の統合を始めませんか？',
  },
  footer: {
    tagline: 'ひとつの基盤、すべての解決策。クラウド・Web・ERP・AI自動化・マーケティング・市場を統合します。',
    newsletterPlaceholder: '最新情報の受け取り用メール...',
    newsletterBtn: '登録',
    newsletterInvalid: '有効なメールアドレスを入力してください。',
    newsletterSuccess: 'ご登録を受け付けました。',
    colServicesTitle: 'サービス・ストア',
    colResourcesTitle: 'リソース・連携',
    colPortalsTitle: 'ポータル・サポート',
    linkDomains: 'ドメイン・料金',
    linkHosting: 'ホスティング・VPS',
    linkTemplates: 'Webテンプレート',
    linkSoftware: 'ソフト・ERP',
    linkMarketing: 'マーケ・AI',
    linkMarketplace: 'マルチベンダー市場',
    linkTools: '20の無料ツール',
    linkAdvisor: 'スマート診断ガイド',
    linkIndustries: '25業種別方案',
    linkPartners: 'パートナー制度',
    linkAffiliate: '紹介ネットワーク',
    linkSupport: 'サポートセンター',
    linkDevelopers: '開発者センター',
    linkAbout: '会社概要',
    linkContact: 'お問い合わせ',
    linkStatus: '稼働状況',
    copyright: '© 2026 NEXO ONE. All rights reserved.',
    demoNotice: 'V3.5 はプレ商用モードで稼働しています。実決済や自動送金は実行されません。',
  },
};

export const TRANSLATIONS: Record<Locale, TranslationDict> = { vi, en, zh, ja };

export function useDict(locale: Locale): TranslationDict {
  return TRANSLATIONS[locale] || TRANSLATIONS.vi;
}
