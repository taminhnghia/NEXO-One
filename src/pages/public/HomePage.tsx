import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  ChevronDown,
  ChevronUp,
  Globe,
  Server,
  Mail,
  Layout,
  Cpu,
  TrendingUp,
  Check,
  ShieldCheck,
  Layers,
  Headphones,
  Wallet,
  Compass,
  Package,
  BarChart3,
  Building2,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { useDict } from '../../data/translations';
import { CATEGORY_ICON_MAP } from '../../layouts/PublicLayout';
import { FREE_TOOLS_CATALOG } from '../../data/seeds/contentSeed';
import { DOMAIN_EXTENSIONS } from '../../utils/validators';
import { formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { ScrollReveal } from '../../components/common/MotionPrimitives';
import {
  CLIENT_REFERENCE_PROJECTS,
  INTEGRATION_REGISTRY,
} from '../../data/ecosystemV2';

export const HomePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const locale = useNexoStore((s) => s.locale);
  const currency = useNexoStore((s) => s.currency);
  const dict = useDict(locale);
  const navigate = useNavigate();

  const [domainInput, setDomainInput] = useState('');
  const [domainExt, setDomainExt] = useState<string>('.com');
  const [searchTab, setSearchTab] = useState<'domain' | 'website' | 'hosting' | 'marketplace' | 'software'>('domain');
  const [universalQuery, setUniversalQuery] = useState('');
  const [billingView, setBillingView] = useState<'monthly' | 'quarterly' | 'annually' | 'project'>('monthly');
  const [ecoFilter, setEcoFilter] = useState<string>('ALL');
  const [openFaqId, setOpenFaqId] = useState<string | null>(db.faqs[0]?.id || null);
  const [advisorPrompt, setAdvisorPrompt] = useState('');

  const cms = db.cms;
  const enabledSections = [...cms.sections].filter((s) => s.enabled).sort((a, b) => a.order - b.order);

  const handleDomainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = domainInput.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    navigate(`/domain-search?q=${encodeURIComponent(cleaned || 'doanhnghiep')}&ext=${encodeURIComponent(domainExt)}`);
  };

  const handleUniversalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = universalQuery.trim();
    if (searchTab === 'domain') {
      const cleaned = q.toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
      navigate(`/domain-search?q=${encodeURIComponent(cleaned || 'doanhnghiep')}&ext=${encodeURIComponent(domainExt)}`);
    } else if (searchTab === 'website') {
      navigate(`/websites/templates${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    } else if (searchTab === 'hosting') {
      navigate('/hosting');
    } else if (searchTab === 'marketplace') {
      navigate('/marketplace/services');
    } else {
      navigate('/software');
    }
  };

  const handleAdvisorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/ai-advisor?q=${encodeURIComponent(advisorPrompt.trim())}`);
  };

  const quickActions = [
    { label: 'Mua tên miền', to: '/domain-search', icon: Globe },
    { label: 'Thuê Hosting', to: '/hosting', icon: Server },
    { label: 'Cloud / VPS', to: '/cloud', icon: Layers },
    { label: 'Email doanh nghiệp', to: '/email', icon: Mail },
    { label: 'Kho mẫu Website', to: '/websites/templates', icon: Layout },
    { label: 'Phần mềm & ERP', to: '/software', icon: Building2 },
    { label: 'Digital Marketing', to: '/marketing/packages', icon: TrendingUp },
    { label: 'Sàn dịch vụ', to: '/marketplace/services', icon: Package },
  ];

  const businessNeeds = [
    { title: 'Tôi đang khởi nghiệp', desc: 'Tên miền, landing page, email và nhận diện cơ bản.', to: '/pricing' },
    { title: 'Tôi cần xây dựng thương hiệu', desc: 'Logo, bộ nhận diện, website và tài liệu hồ sơ năng lực.', to: '/services/branding-creative' },
    { title: 'Tôi muốn bán hàng online', desc: 'Website TMĐT, Shopee, Lazada, TikTok Shop đồng bộ.', to: '/services/ecommerce-operations' },
    { title: 'Tôi cần quản trị doanh nghiệp', desc: 'NEXO ERP, CRM, nhân sự, kho và công nợ tập trung.', to: '/services/erp-business-solutions' },
    { title: 'Tôi muốn tăng trưởng doanh thu', desc: 'SEO, Performance Ads, Content và báo cáo ROAS.', to: '/services/digital-marketing' },
    { title: 'Tôi muốn tự động hóa', desc: 'AI Chatbot, AI Sales Assistant và quy trình n8n.', to: '/services/ai-automation' },
    { title: 'Tôi cần bảo trì hệ thống', desc: 'IT thuê ngoài, sao lưu, giám sát uptime và Helpdesk.', to: '/services/it-managed-services' },
    { title: 'Tôi muốn chuyển đổi số', desc: 'Đánh giá hiện trạng và lộ trình triển khai theo giai đoạn.', to: '/ai-advisor' },
  ];

  const marketplaceItems = db.products.filter((p) => p.categoryId === 'CAT-12').slice(0, 6);

  const heroTitle = locale === 'vi' ? cms.heroTitle : dict.hero.title;
  const heroSubtitle = locale === 'vi' ? cms.heroSubtitle : dict.hero.subtitle;

  const renderSection = (key: string) => {
    switch (key) {
      case 'hero':
        return (
          <section key={key} className="nexo-hero-surface border-b border-[#E4E7EC]">
            <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 py-8 lg:py-11 grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center nexo-hero-stagger">
                {cms.announcementEnabled && (
                  <p className="text-xs font-semibold text-[#155EEF] mb-2.5 tracking-wide">
                    {cms.tagline}
                  </p>
                )}
                <h1 className="text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.12] font-bold tracking-tight text-[#081B33] text-balance">
                  {locale === 'vi' ? 'Công nghệ cho mọi bước phát triển.' : heroTitle}
                </h1>
                <p className="mt-3.5 text-sm sm:text-base text-[#344054] leading-relaxed max-w-xl">
                  {heroSubtitle}
                </p>

                {/* Universal Commercial Search */}
                <form onSubmit={handleUniversalSearch} className="mt-4 bg-[#F7F9FC]/95 border border-[#E4E7EC] rounded-lg p-2 max-w-xl shadow-[0_8px_22px_-16px_rgba(8,27,51,0.18)]">
                  <div className="flex flex-wrap gap-1 mb-2">
                    {([
                      ['domain', 'Tên miền'],
                      ['website', 'Website'],
                      ['hosting', 'Hosting'],
                      ['marketplace', 'Marketplace'],
                      ['software', 'Phần mềm'],
                    ] as const).map(([keyId, lbl]) => (
                      <button
                        key={keyId}
                        type="button"
                        onClick={() => setSearchTab(keyId)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                          searchTab === keyId ? 'bg-[#081B33] text-white' : 'text-[#475467] hover:text-[#081B33]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={universalQuery}
                      onChange={(e) => setUniversalQuery(e.target.value)}
                      placeholder={
                        searchTab === 'domain'
                          ? 'Nhập tên miền cần kiểm tra (VD: tencongty)...'
                          : searchTab === 'website'
                          ? 'Tìm mẫu website (VD: cà phê, spa, nội thất)...'
                          : searchTab === 'hosting'
                          ? 'Tìm gói Hosting NVMe / WordPress...'
                          : searchTab === 'marketplace'
                          ? 'Tìm dịch vụ thiết kế, SEO, automation...'
                          : 'Tìm giải pháp ERP, CRM, SaaS...'
                      }
                      className="flex-1 min-w-0 px-3 py-2 text-xs text-[#101828] bg-white border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0"
                    >
                      <Search className="w-3.5 h-3.5" /> Khám phá
                    </button>
                  </div>
                </form>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <Link
                    to="/domains/pricing"
                    className="group inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#155EEF] to-[#2970FF] hover:brightness-105 active:scale-[0.98] rounded-md transition-all whitespace-nowrap"
                  >
                    Bảng giá tên miền
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    to="/websites/builder"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#081B33] bg-white hover:bg-[#EFF5FF] border border-[#E4E7EC] hover:border-[#155EEF]/50 rounded-md transition-colors whitespace-nowrap"
                  >
                    Tạo Website (12 bước)
                  </Link>
                  <Link
                    to="/marketplace/services"
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-sm font-semibold text-[#155EEF] hover:underline whitespace-nowrap"
                  >
                    Sàn dịch vụ Marketplace
                  </Link>
                </div>
                <div className="mt-5 pt-4 border-t border-[#E4E7EC] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#667085]">
                  <span>One Account</span>
                  <span aria-hidden="true">·</span>
                  <span>One Dashboard</span>
                  <span aria-hidden="true">·</span>
                  <span>One Marketplace</span>
                  <span aria-hidden="true">·</span>
                  <span>One Support</span>
                  <span aria-hidden="true">·</span>
                  <span>One Ecosystem</span>
                </div>
              </div>

              {/* Crisp Flat Enterprise Dashboard Visual (Original SVG/UI Composition) */}
              <div className="lg:col-span-6 flex items-center">
                <div className="w-full bg-[#081B33] rounded-xl p-4 sm:p-5 text-white border border-slate-800 shadow-[0_22px_48px_-24px_rgba(8,27,51,0.55)] nexo-float-soft">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div>
                      <p className="text-xs font-semibold text-[#00B8A9]">NEXO ONE Control Hub</p>
                      <p className="text-sm font-semibold text-white mt-0.5">Tổng quan hệ sinh thái doanh nghiệp (Demo)</p>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">nexoone.asia</span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { k: 'Cloud & Web', v: 'Hoạt động', icon: Server, to: '/hosting' },
                      { k: 'ERP & CRM', v: 'Sẵn sàng', icon: Building2, to: '/software' },
                      { k: 'AI & n8n', v: 'Tự động', icon: Cpu, to: '/ai' },
                      { k: 'Marketing', v: 'Đa kênh', icon: TrendingUp, to: '/marketing/packages' },
                    ].map((mod) => {
                      const MIcon = mod.icon;
                      return (
                        <Link
                          key={mod.k}
                          to={mod.to}
                          className="bg-[#0F2744] hover:bg-[#14335a] border border-slate-700/70 hover:border-[#00B8A9]/60 rounded-md p-2.5 transition-all"
                        >
                          <MIcon className="w-4 h-4 text-[#00B8A9]" />
                          <p className="text-xs font-semibold text-white mt-1.5">{mod.k}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{mod.v}</p>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Connecting Diagram */}
                  <div className="mt-3 bg-[#0F2744] border border-slate-700/70 rounded-md p-3.5">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-medium text-slate-300">Phân bổ danh mục trên một nền tảng</span>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">12 nhóm · 120 dịch vụ</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                      {[
                        ['Tên miền, Hosting & Email', '30 dịch vụ', 'w-[92%]', '/domains'],
                        ['Website, App & ERP', '30 dịch vụ', 'w-[86%]', '/websites/templates'],
                        ['AI, Marketing & Sàn TMĐT', '30 dịch vụ', 'w-[78%]', '/ai'],
                        ['Branding, IT & Marketplace', '30 dịch vụ', 'w-[72%]', '/marketplace/services'],
                      ].map(([label, count, width, to], i) => (
                        <Link key={label} to={to} className="group block">
                          <div className="flex justify-between text-[11px] text-slate-300 group-hover:text-white mb-1 transition-colors">
                            <span className="truncate pr-2">{label}</span>
                            <span className="font-mono text-slate-400 shrink-0">{count}</span>
                          </div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full bg-gradient-to-r from-[#2970FF] to-[#00B8A9] nexo-bar-grow ${width}`}
                              style={{ animationDelay: `${0.15 + i * 0.08}s` }}
                            />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2.5 text-xs">
                    <Link to="/account" className="bg-slate-900/70 hover:bg-[#155EEF] transition-colors border border-slate-700 rounded-md px-3 py-2 text-center font-medium">
                      Customer Portal
                    </Link>
                    <Link to="/account/assets" className="bg-slate-900/70 hover:bg-[#155EEF] transition-colors border border-slate-700 rounded-md px-3 py-2 text-center font-medium">
                      Quản lý tài sản
                    </Link>
                    <Link to="/support" className="bg-slate-900/70 hover:bg-[#155EEF] transition-colors border border-slate-700 rounded-md px-3 py-2 text-center font-medium">
                      Support & SLA
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Ecosystem Domain Marquee */}
            <div className="relative z-10 border-t border-[#E4E7EC] bg-[#F7F9FC]/90 py-2.5">
              <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center gap-4">
                <Link
                  to="/ecosystem"
                  className="text-[11px] font-bold uppercase tracking-wider text-[#081B33] hover:text-[#155EEF] whitespace-nowrap shrink-0 transition-colors"
                >
                  Hệ sinh thái →
                </Link>
                <div className="nexo-marquee flex-1 min-w-0">
                  <div className="nexo-marquee-track gap-3 pr-3">
                    {[...INTEGRATION_REGISTRY.filter((e) => e.publicWebsiteUrl), ...INTEGRATION_REGISTRY.filter((e) => e.publicWebsiteUrl)].map(
                      (eco, idx) => (
                        <Link
                          key={`${eco.id}-${idx}`}
                          to={`/ecosystem/${eco.slug}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-md text-xs font-medium text-[#081B33] hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span className="font-semibold">{eco.name}</span>
                          <span className="text-[11px] font-mono text-[#667085]">
                            {eco.publicWebsiteUrl?.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                          </span>
                        </Link>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'domain':
        return (
          <section key={key} className="bg-[#081B33] text-white">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-md">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{dict.sections.domainHeading}</h2>
                  <p className="text-xs text-slate-300 mt-1.5">
                    Tra cứu RDAP hoặc DNS. Nhà đăng ký sẽ xác nhận khả năng đăng ký và giá cuối cùng.
                  </p>
                </div>
                <form onSubmit={handleDomainSubmit} className="flex-1 max-w-2xl flex flex-col sm:flex-row gap-2">
                  <input
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    placeholder={dict.sections.domainPlaceholder}
                    className="flex-1 px-4 py-3 text-sm text-[#101828] bg-white rounded-md outline-none focus:ring-2 focus:ring-[#2970FF]"
                  />
                  <select
                    aria-label="Chọn đuôi tên miền"
                    value={domainExt}
                    onChange={(e) => setDomainExt(e.target.value)}
                    className="px-3 py-3 text-sm text-[#101828] bg-white rounded-md outline-none sm:w-28 font-mono"
                  >
                    {DOMAIN_EXTENSIONS.map((ext) => (
                      <option key={ext} value={ext}>{ext}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-5 py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0"
                  >
                    {dict.sections.domainButton}
                  </button>
                </form>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-mono text-slate-300">
                  {db.v12.domainExtensions.filter((e) => e.status === 'active').slice(0, 6).map((ext) => (
                    <button
                      key={ext.id}
                      type="button"
                      onClick={() => setDomainExt(ext.extension)}
                      className={`hover:text-white tabular-nums ${domainExt === ext.extension ? 'text-[#00B8A9] font-semibold underline underline-offset-4' : ''}`}
                    >
                      {ext.extension} {formatMoney(ext.registrationPrice, currency, db.currencies)}
                    </button>
                  ))}
                </div>
                <Link to="/domains/pricing" className="text-xs font-semibold text-[#00B8A9] hover:underline whitespace-nowrap">
                  Xem toàn bộ bảng giá tên miền →
                </Link>
              </div>
            </div>
          </section>
        );

      case 'quick_actions':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8">
            <h2 className="text-lg font-bold text-[#101828] mb-3">{dict.sections.quickActions}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {quickActions.map((qa) => {
                const Icon = qa.icon;
                return (
                  <Link
                    key={qa.label}
                    to={qa.to}
                    className="nexo-card-lift flex flex-col items-start gap-2 p-3 bg-white border border-[#E4E7EC] rounded-lg hover:border-[#155EEF] hover:bg-[#EFF5FF]/40"
                  >
                    <Icon className="w-4 h-4 text-[#155EEF]" />
                    <span className="text-xs font-semibold text-[#101828] leading-snug">{qa.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        );

      case 'by_need':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">{dict.sections.byNeed}</h2>
                <p className="text-sm text-[#667085] mt-0.5">Chọn đúng mục tiêu hiện tại để xem nhóm giải pháp tương ứng.</p>
              </div>
              <Link to="/solutions" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                {dict.common.viewAll} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E4E7EC] border border-[#E4E7EC] rounded-lg overflow-hidden">
              {businessNeeds.map((n, idx) => (
                <Link
                  key={n.title}
                  to={n.to}
                  className="group bg-white p-4 hover:bg-[#EFF5FF]/60 transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <span className="text-xs font-mono text-[#667085]">0{idx + 1}.</span>
                    <h3 className="text-sm font-semibold text-[#101828] mt-1 group-hover:text-[#155EEF] transition-colors">{n.title}</h3>
                    <p className="text-xs text-[#667085] mt-1 leading-relaxed">{n.desc}</p>
                  </div>
                  <span className="text-xs font-medium text-[#155EEF] inline-flex items-center gap-1">
                    Xem gợi ý <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'categories':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">{dict.sections.serviceCategories}</h2>
                <p className="text-sm text-[#667085] mt-0.5">
                  Danh mục động gồm {db.products.length} dịch vụ &amp; sản phẩm trên 12 ngành hàng.
                </p>
              </div>
              <Link to="/services" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                Khám phá tất cả <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {db.categories.filter((c) => c.isVisible).map((cat) => {
                const Icon = CATEGORY_ICON_MAP[cat.icon] || Package;
                const count = db.products.filter((p) => p.categoryId === cat.id && p.isPublished).length;
                return (
                  <Link
                    key={cat.id}
                    to={`/services/${cat.slug}`}
                    className="group nexo-card-lift bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-md bg-[#EFF5FF] text-[#155EEF] flex items-center justify-center group-hover:bg-[#155EEF] group-hover:text-white transition-colors">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[#667085]">{count} DV</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#101828] mt-4 group-hover:text-[#155EEF]">{cat.name}</h3>
                      <p className="text-xs text-[#667085] mt-1.5 leading-relaxed">{cat.description}</p>
                    </div>
                    <p className="text-xs font-medium text-[#155EEF] mt-4 inline-flex items-center gap-1">
                      Xem danh mục <ArrowRight className="w-3.5 h-3.5" />
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        );

      case 'ecosystem': {
        const ecoFilteredList =
          ecoFilter === 'ALL'
            ? INTEGRATION_REGISTRY
            : INTEGRATION_REGISTRY.filter((e) => e.status === ecoFilter);
        const liveEcoCount = INTEGRATION_REGISTRY.filter((e) => e.publicWebsiteUrl).length;
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-[#E4E7EC]">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">{dict.sections.ecosystem}</h2>
                  <p className="text-sm text-[#667085] mt-0.5">
                    {INTEGRATION_REGISTRY.length} sản phẩm độc lập kết nối qua Integration Layer ({liveEcoCount} nền tảng có website hoạt động).
                  </p>
                </div>
                <div className="flex flex-wrap gap-1 p-1 bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg">
                  {['ALL', 'External Link', 'Manual Fulfillment', 'Coming Soon', 'Draft'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setEcoFilter(f)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        ecoFilter === f ? 'bg-[#081B33] text-white' : 'text-[#344054] hover:text-[#101828]'
                      }`}
                    >
                      {f === 'ALL' ? `Tất cả (${INTEGRATION_REGISTRY.length})` : f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {ecoFilteredList.map((eco) => (
                  <div key={eco.id} className="nexo-card-lift border border-[#E4E7EC] hover:border-[#155EEF]/60 rounded-lg p-4 flex flex-col justify-between bg-[#F7F9FC]/45">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-[#667085]">{eco.code}</span>
                        <StatusText status={eco.status} />
                      </div>
                      <Link to={`/ecosystem/${eco.slug}`} className="block">
                        <h3 className="text-base font-bold text-[#081B33] hover:text-[#155EEF] transition-colors mt-1.5">{eco.name}</h3>
                      </Link>
                      <p className="text-xs text-[#155EEF] font-medium mt-0.5">{eco.category}</p>
                      <p className="text-xs text-[#344054] mt-2 leading-relaxed line-clamp-2">{eco.summary}</p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#E4E7EC] flex items-center justify-between gap-2 text-xs">
                      {eco.publicWebsiteUrl && eco.publicWebsiteUrl.startsWith('https://') ? (
                        <a
                          href={eco.publicWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#155EEF] font-semibold hover:underline truncate"
                        >
                          {eco.publicWebsiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                        </a>
                      ) : (
                        <span className="text-[#667085] truncate pr-2">{eco.billingModel}</span>
                      )}
                      <Link to={`/ecosystem/${eco.slug}`} className="font-semibold text-[#155EEF] hover:underline whitespace-nowrap shrink-0">
                        Chi tiết →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'pricing':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">{dict.sections.featuredPricing}</h2>
                <p className="text-sm text-[#667085] mt-0.5">
                  Giá minh họa (Demo Mode) — Admin có thể chỉnh sửa trong Pricing Engine.
                </p>
              </div>
              <div className="inline-flex p-1 bg-white border border-[#E4E7EC] rounded-lg self-start">
                {[
                  ['monthly', dict.common.monthly],
                  ['quarterly', dict.common.quarterly],
                  ['annually', dict.common.annually],
                  ['project', dict.common.project],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setBillingView(k as typeof billingView)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      billingView === k ? 'bg-[#155EEF] text-white' : 'text-[#344054] hover:text-[#101828]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {db.businessPackages.map((pkg) => {
                const multiplier = billingView === 'quarterly' ? 3 * 0.95 : billingView === 'annually' ? 12 * 0.85 : 1;
                const priceDisplay = pkg.customQuote
                  ? 'Báo giá riêng'
                  : billingView === 'project'
                  ? formatMoney(pkg.setupFee, currency, db.currencies)
                  : formatMoney(Math.round(pkg.monthlyFee * multiplier), currency, db.currencies);
                const unitLabel = pkg.customQuote
                  ? 'Theo phạm vi dự án'
                  : billingView === 'project'
                  ? 'Phí khởi tạo tham khảo'
                  : billingView === 'quarterly'
                  ? '/ quý (giảm 5%)'
                  : billingView === 'annually'
                  ? '/ năm (giảm 15%)'
                  : '/ tháng';

                return (
                  <div
                    key={pkg.id}
                    className={`flex flex-col justify-between bg-white rounded-lg p-5 border ${
                      pkg.isFeatured ? 'border-[#155EEF]' : 'border-[#E4E7EC]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#081B33]">{pkg.name}</h3>
                        {pkg.isFeatured && <span className="text-[11px] font-semibold text-[#155EEF]">Phổ biến</span>}
                      </div>
                      <p className="text-xs text-[#667085] mt-1.5 min-h-[32px]">{pkg.tagline}</p>
                      <div className="mt-4 pt-4 border-t border-[#E4E7EC]">
                        <p className="text-xl font-bold font-mono tabular-nums text-[#101828]">{priceDisplay}</p>
                        <p className="text-[11px] text-[#667085] mt-0.5">{unitLabel}</p>
                        {!pkg.customQuote && billingView !== 'project' && (
                          <p className="text-[11px] text-[#667085] mt-1 font-mono tabular-nums">
                            Setup: {formatMoney(pkg.setupFee, currency, db.currencies)}
                          </p>
                        )}
                      </div>
                      <ul className="mt-4 space-y-2 text-xs text-[#344054]">
                        {pkg.includedServices.slice(0, 4).map((s) => (
                          <li key={s} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      to={pkg.customQuote ? '/quote' : `/solution-builder?package=${pkg.slug}`}
                      className={`mt-6 block text-center py-2.5 text-xs font-semibold rounded-md transition-colors ${
                        pkg.isFeatured
                          ? 'bg-[#155EEF] text-white hover:bg-[#2970FF]'
                          : 'bg-[#F7F9FC] text-[#081B33] border border-[#E4E7EC] hover:border-[#155EEF]'
                      }`}
                    >
                      {pkg.customQuote ? 'Yêu cầu báo giá' : 'Cấu hình gói này'}
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'ai_advisor':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="bg-gradient-to-br from-[#081B33] via-[#0d284a] to-[#081B33] text-white rounded-xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6">
                <p className="text-xs font-semibold text-[#00B8A9]">Rule-based Recommendation Engine (Demo Mode)</p>
                <h2 className="text-2xl sm:text-3xl font-bold mt-2 tracking-tight text-balance">
                  Mô tả nhu cầu của bạn, nhận ngay lộ trình giải pháp & dự toán.
                </h2>
                <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                  Phiên bản V1.0 sử dụng bộ quy tắc thực tế dựa trên danh mục 120 dịch vụ NEXO ONE (chưa kết nối AI API ngoài). Sẵn sàng mở rộng sang Gemini Adapter trong Production.
                </p>
              </div>
              <form onSubmit={handleAdvisorSubmit} className="lg:col-span-6 space-y-3">
                <textarea
                  rows={3}
                  value={advisorPrompt}
                  onChange={(e) => setAdvisorPrompt(e.target.value)}
                  placeholder="Ví dụ: Tôi mở chuỗi cà phê 3 chi nhánh, cần website đặt hàng, email doanh nghiệp, quản lý tài sản số và chạy Marketing..."
                  className="w-full px-4 py-3 text-sm text-[#101828] bg-white rounded-md outline-none focus:ring-2 focus:ring-[#00B8A9]"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">Hỗ trợ xuất PDF & chuyển thành báo giá ngay</span>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md transition-colors"
                  >
                    Nhận đề xuất ngay <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </section>
        );

      case 'industries':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">{dict.sections.industries}</h2>
                <p className="text-sm text-[#667085] mt-0.5">25 bộ giải pháp chuyên biệt theo đặc thù vận hành từng ngành.</p>
              </div>
              <Link to="/industries" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                Xem cả 25 ngành <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
              {db.industries.slice(0, 10).map((ind) => (
                <Link
                  key={ind.id}
                  to={`/industries/${ind.slug}`}
                  className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF] transition-colors"
                >
                  <p className="text-xs font-mono text-[#667085]">{ind.code}</p>
                  <p className="text-sm font-semibold text-[#101828] mt-1">{ind.name}</p>
                  <p className="text-xs text-[#667085] mt-1 line-clamp-2">{ind.summary}</p>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'marketplace':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10 space-y-9">
            {/* Website Templates Showcase */}
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-[#101828] tracking-tight">Kho mẫu Website dựng sẵn</h2>
                  <p className="text-sm text-[#667085] mt-1">
                    {db.v12.websiteTemplates.filter((t) => t.status === 'active').length} mẫu chuyên ngành có Live Preview tương tác và Website Configurator 12 bước.
                  </p>
                </div>
                <Link to="/websites/templates" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                  Xem tất cả mẫu <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {db.v12.websiteTemplates.filter((t) => t.status === 'active').slice(0, 4).map((tpl) => (
                  <div key={tpl.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-mono text-[#667085]">{tpl.templateCode} · {tpl.industryName}</p>
                      <h3 className="text-sm font-bold text-[#081B33] mt-1.5">{tpl.name}</h3>
                      <p className="text-xs text-[#667085] mt-1 line-clamp-2">{tpl.tagline}</p>
                    </div>
                    <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-between text-xs">
                      <span className="font-mono font-bold tabular-nums text-[#155EEF]">{formatMoney(tpl.implementationPrice, currency, db.currencies)}</span>
                      <div className="flex gap-2">
                        <Link to={`/websites/preview/${tpl.slug}`} className="font-semibold text-[#344054] hover:text-[#155EEF]">Preview</Link>
                        <Link to={`/websites/templates/${tpl.slug}`} className="font-semibold text-[#155EEF]">Chọn →</Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Approved Multi-Vendor Marketplace Highlight */}
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-[#101828] tracking-tight">Sàn dịch vụ Multi-Vendor Marketplace</h2>
                  <p className="text-sm text-[#667085] mt-1">
                    Dịch vụ từ Freelancer &amp; Agency đã qua phê duyệt Admin. Tách bạch rõ GMV, phí sàn và thực nhận nhà bán.
                  </p>
                </div>
                <Link to="/marketplace/services" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                  Vào Sàn dịch vụ <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {db.v12.marketplaceListings.filter((l) => l.listingStatus === 'Published').slice(0, 6).map((item) => {
                  const minPrice = item.packages.length ? Math.min(...item.packages.map((p) => p.price)) : 0;
                  return (
                    <Link
                      key={item.id}
                      to={`/marketplace/services/${item.slug}`}
                      className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors flex flex-col justify-between"
                    >
                      <div>
                        <p className="text-xs text-[#667085]">{item.category} · {item.sellerName}</p>
                        <h3 className="text-base font-semibold text-[#101828] mt-2">{item.title}</h3>
                        <p className="text-xs text-[#667085] mt-1.5 line-clamp-2">{item.shortDescription}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#E4E7EC] flex items-center justify-between">
                        <span className="text-sm font-bold font-mono tabular-nums text-[#155EEF]">
                          Từ {formatMoney(minPrice, currency, db.currencies)}
                        </span>
                        <span className="text-xs font-medium text-[#344054]">Xem gói →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Digital Marketplace Assets */}
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-[#101828] tracking-tight">{dict.sections.marketplace}</h2>
                  <p className="text-sm text-[#667085] mt-1">Template, biểu mẫu Excel, workflow n8n &amp; thư viện AI Prompt tải xuống ngay (Demo).</p>
                </div>
                <Link to="/marketplace" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                  Xem tài nguyên số <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {marketplaceItems.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to={`/marketplace/${item.slug}`}
                    className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs text-[#667085]">{item.subcategory} · {item.digitalMeta?.fileFormat}</p>
                      <h3 className="text-base font-semibold text-[#101828] mt-2">{item.name}</h3>
                      <p className="text-xs text-[#667085] mt-1.5 line-clamp-2">{item.shortDescription}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#E4E7EC] flex items-center justify-between">
                      <span className="text-sm font-bold font-mono tabular-nums text-[#155EEF]">
                        {formatMoney(item.basePrice, currency, db.currencies)}
                      </span>
                      <span className="text-xs font-medium text-[#344054]">Chi tiết →</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );

      case 'free_tools':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">{dict.sections.freeTools}</h2>
                <p className="text-sm text-[#667085] mt-0.5">20 tiện ích miễn phí hỗ trợ tính chi phí, Marketing, thương hiệu và vận hành.</p>
              </div>
              <Link to="/tools" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                Mở trung tâm công cụ <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {FREE_TOOLS_CATALOG.slice(0, 8).map((tool) => (
                <Link
                  key={tool.code}
                  to={`/tools/${tool.slug}`}
                  className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF] transition-colors"
                >
                  <p className="text-xs text-[#667085]">{tool.code} · {tool.category}</p>
                  <p className="text-sm font-semibold text-[#101828] mt-1.5">{tool.name}</p>
                  <p className="text-xs text-[#667085] mt-1 line-clamp-2">{tool.description}</p>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'portfolio':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10 space-y-6">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">Dự án khách hàng tiêu biểu ({CLIENT_REFERENCE_PROJECTS.length})</h2>
                  <p className="text-sm text-[#667085] mt-0.5">Các website và nền tảng thực tế triển khai theo ngành nghề.</p>
                </div>
                <Link to="/portfolio" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                  Xem tất cả case study <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {CLIENT_REFERENCE_PROJECTS.map((ref) => (
                  <a
                    key={ref.id}
                    href={ref.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group nexo-card-lift bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-4 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11px] font-medium text-[#155EEF]">{ref.industryGroup}</p>
                      <h3 className="text-sm font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors mt-1">{ref.name}</h3>
                      <p className="text-xs text-[#667085] mt-1 line-clamp-2">{ref.tagline}</p>
                    </div>
                    <p className="text-[11px] font-mono text-[#475467] group-hover:text-[#155EEF] mt-3 truncate">
                      {ref.liveUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')} →
                    </p>
                  </a>
                ))}
              </div>
            </div>
          </section>
        );

      case 'process':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight mb-4">{dict.sections.process}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              {[
                'Tiếp nhận nhu cầu',
                'Phân tích và tư vấn',
                'Báo giá minh bạch',
                'Triển khai dự án',
                'Nghiệm thu bàn giao',
                'Hỗ trợ và phát triển',
              ].map((step, i) => (
                <div key={step} className="bg-white border border-[#E4E7EC] rounded-lg p-4">
                  <p className="text-xs font-mono font-semibold text-[#155EEF]">0{i + 1}.</p>
                  <p className="text-sm font-semibold text-[#101828] mt-2">{step}</p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'why_nexo':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight mb-4">{dict.sections.whyNexo}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6">
              {[
                { icon: Compass, title: 'Một đầu mối công nghệ', desc: 'Không phải làm việc rời rạc với hàng chục nhà cung cấp nhỏ lẻ.' },
                { icon: Wallet, title: 'Chi phí minh bạch', desc: 'Tách rõ phí khởi tạo, phí định kỳ, VAT và ngân sách quảng cáo.' },
                { icon: Layers, title: 'Giải pháp có thể mở rộng', desc: 'Bắt đầu từ nhu cầu nhỏ, nâng cấp dần sang ERP & tự động hóa.' },
                { icon: BarChart3, title: 'Quản lý dịch vụ tập trung', desc: 'Theo dõi tên miền, hosting, SSL, hợp đồng và lịch gia hạn tại một nơi.' },
                { icon: ShieldCheck, title: 'Hệ sinh thái kết nối', desc: 'Sẵn sàng liên kết độc lập với NEXO ERP, VinaOffice, iMix qua API.' },
                { icon: Headphones, title: 'Đồng hành lâu dài', desc: 'Hệ thống Ticket theo SLA và đội ngũ hỗ trợ sau nghiệm thu.' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-md bg-[#EFF5FF] text-[#155EEF] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#101828]">{item.title}</h3>
                      <p className="text-xs text-[#667085] mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'partner':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="bg-[#EFF5FF] border border-blue-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold text-[#081B33]">{dict.sections.partnerProgram}</h2>
                <p className="text-sm text-[#344054] mt-2">
                  Dành cho Đại lý, Affiliate, Freelancer, Agency và nhà cung cấp công nghệ. Theo dõi link giới thiệu, khách hàng và hoa hồng minh bạch trên Partner Portal.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link to="/partners" className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
                  Đăng ký đối tác
                </Link>
                <Link to="/partner" className="px-5 py-2.5 text-sm font-semibold text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-md">
                  Vào Partner Portal
                </Link>
              </div>
            </div>
          </section>
        );

      case 'knowledge':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight">{dict.sections.knowledgeHub}</h2>
              <Link to="/blog" className="text-sm font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
                Đọc tất cả <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {db.blogPosts.slice(0, 3).map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors"
                >
                  <p className="text-xs text-[#667085]">{post.category} · {post.readTime}</p>
                  <h3 className="text-base font-semibold text-[#101828] mt-2 leading-snug">{post.title}</h3>
                  <p className="text-xs text-[#667085] mt-2 line-clamp-2">{post.excerpt}</p>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'faq':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="max-w-3xl">
              <h2 className="text-xl sm:text-2xl font-bold text-[#101828] tracking-tight mb-4">{dict.sections.faq}</h2>
              <div className="divide-y divide-[#E4E7EC] bg-white border border-[#E4E7EC] rounded-lg">
                {db.faqs.slice(0, 6).map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id}>
                      <button
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4"
                      >
                        <span className="text-sm font-semibold text-[#101828]">{faq.question}</span>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-[#667085] shrink-0" /> : <ChevronDown className="w-4 h-4 text-[#667085] shrink-0" />}
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-sm text-[#344054] leading-relaxed">{faq.answer}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      case 'final_cta':
        return (
          <section key={key} className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-9 sm:pt-10">
            <div className="bg-gradient-to-br from-[#081B33] via-[#0d284a] to-[#081B33] text-white rounded-xl p-6 sm:p-9 text-center">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance max-w-2xl mx-auto">
                {dict.sections.finalCta}
              </h2>
              <p className="text-sm text-slate-300 mt-3 max-w-xl mx-auto">
                Khởi tạo phương án triển khai, xuất báo giá A4 và trải nghiệm toàn bộ Customer Portal ngay trong Demo Mode.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link to="/solution-builder" className="px-5 py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
                  Mở Solution Builder
                </Link>
                <Link to="/account" className="px-5 py-3 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md">
                  Trải nghiệm Customer Portal
                </Link>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {enabledSections.map((s) => {
        const node = renderSection(s.key);
        if (!node) return null;
        if (s.key === 'hero') return node;
        return <ScrollReveal key={s.key}>{node}</ScrollReveal>;
      })}
    </>
  );
};
