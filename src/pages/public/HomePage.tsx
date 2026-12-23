import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  ChevronDown,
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
  Briefcase,
  Handshake,
  Sparkles,
  Wrench,
  BookOpen,
  ChevronsUpDown,
  ExternalLink,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { useDict } from '../../data/translations';
import { CATEGORY_ICON_MAP } from '../../layouts/PublicLayout';
import { FREE_TOOLS_CATALOG } from '../../data/seeds/contentSeed';
import { DOMAIN_EXTENSIONS } from '../../utils/validators';
import { formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import {
  CLIENT_REFERENCE_PROJECTS,
  INDUSTRY_SOLUTIONS_25,
  INTEGRATION_REGISTRY,
} from '../../data/ecosystemV2';
import {
  BUSINESS_SOLUTION_PACKAGES_10,
  REF_PROJECT_CLASSIFICATION,
  SHOWCASE_CLASSIFICATION_META,
  SUPERSTORE_SOLUTION_GROUPS,
  type SuperstoreGroupKey,
} from '../../data/superstoreV31';

const GROUP_ICON_MAP: Record<SuperstoreGroupKey, React.FC<{ className?: string }>> = {
  infrastructure: Server,
  web: Layout,
  software: Building2,
  ai: Cpu,
  marketing: TrendingUp,
  marketplace: Package,
  partners: Handshake,
  ecosystem: Layers,
};

interface AccordionBlockProps {
  id: string;
  icon: React.FC<{ className?: string }>;
  eyebrow: string;
  title: string;
  summary: string;
  countLabel: string;
  isOpen: boolean;
  onToggle: (id: string) => void;
  actionHref?: string;
  actionLabel?: string;
  children: React.ReactNode;
}

const AccordionBlock: React.FC<AccordionBlockProps> = ({
  id,
  icon: Icon,
  eyebrow,
  title,
  summary,
  countLabel,
  isOpen,
  onToggle,
  actionHref,
  actionLabel,
  children,
}) => {
  return (
    <section
      id={id}
      className={`bg-white border rounded-xl transition-colors duration-200 overflow-hidden ${
        isOpen ? 'border-[#155EEF]/50 shadow-[0_12px_32px_-20px_rgba(8,27,51,0.16)]' : 'border-[#E4E7EC] hover:border-[#C5D1E4]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5">
        <button
          type="button"
          onClick={() => onToggle(id)}
          aria-expanded={isOpen}
          aria-controls={`${id}-panel`}
          className="flex items-start sm:items-center gap-3.5 text-left flex-1 min-w-0 group focus:outline-none"
        >
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              isOpen ? 'bg-[#155EEF] text-white' : 'bg-[#EFF5FF] text-[#155EEF] group-hover:bg-[#155EEF]/15'
            }`}
          >
            <Icon className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-[11px] font-mono font-semibold text-[#155EEF] uppercase tracking-wider">
                {eyebrow}
              </span>
              <span className="text-[11px] font-mono text-[#667085]">{countLabel}</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors mt-0.5 truncate">
              {title}
            </h2>
            <p className="text-xs text-[#667085] mt-0.5 line-clamp-1">{summary}</p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
          {actionHref && actionLabel && (
            <Link
              to={actionHref}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#475467] hover:text-[#155EEF] transition-colors whitespace-nowrap"
            >
              {actionLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => onToggle(id)}
            aria-expanded={isOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
              isOpen
                ? 'bg-[#081B33] text-white border-[#081B33]'
                : 'bg-[#F7F9FC] text-[#081B33] border-[#E4E7EC] hover:border-[#155EEF] hover:text-[#155EEF]'
            }`}
          >
            {isOpen ? 'Thu gọn' : 'Xem chi tiết'}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      <div
        id={`${id}-panel`}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#E4E7EC] bg-[#F7F9FC]/35">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};

const ALL_PANEL_IDS = [
  'ecosystem',
  'catalog',
  'packages',
  'industries',
  'showcase',
  'marketplace',
  'tools',
  'process',
  'resources',
] as const;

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

  // Compact collapsible state: all panels default collapsed for a crisp executive homepage
  const [openPanels, setOpenPanels] = useState<Record<string, boolean>>({});
  const [ecoFilter, setEcoFilter] = useState<string>('ALL');
  const [catalogTab, setCatalogTab] = useState<'categories' | 'needs'>('categories');
  const [marketTab, setMarketTab] = useState<'templates' | 'services' | 'assets'>('templates');
  const [resourceTab, setResourceTab] = useState<'blog' | 'faq'>('faq');
  const [openFaqId, setOpenFaqId] = useState<string | null>(db.faqs[0]?.id || null);

  const togglePanel = (id: string) => {
    setOpenPanels((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openCount = ALL_PANEL_IDS.filter((id) => Boolean(openPanels[id])).length;
  const allExpanded = openCount === ALL_PANEL_IDS.length;

  const toggleAllPanels = () => {
    if (allExpanded) {
      setOpenPanels({});
    } else {
      const next: Record<string, boolean> = {};
      for (const id of ALL_PANEL_IDS) next[id] = true;
      setOpenPanels(next);
    }
  };

  const cms = db.cms;
  const heroTitle = locale === 'vi' ? cms.heroTitle : dict.hero.title;
  const heroSubtitle = locale === 'vi' ? cms.heroSubtitle : dict.hero.subtitle;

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

  const businessNeeds = useMemo(
    () => [
      { title: 'Khởi nghiệp số nhanh', desc: 'Tên miền, landing page, email và nhận diện cơ bản.', to: '/pricing' },
      { title: 'Xây dựng thương hiệu', desc: 'Logo, bộ nhận diện, website và hồ sơ năng lực.', to: '/services/branding-creative' },
      { title: 'Bán hàng online', desc: 'Website TMĐT và vận hành kênh bán hàng đa nền tảng.', to: '/services/ecommerce-operations' },
      { title: 'Quản trị doanh nghiệp', desc: 'NEXO ERP, CRM, nhân sự, kho và công nợ tập trung.', to: '/services/erp-business-solutions' },
      { title: 'Tăng trưởng doanh thu', desc: 'SEO, Performance Ads, Content và báo cáo chuyển đổi.', to: '/services/digital-marketing' },
      { title: 'Tự động hóa AI & n8n', desc: 'AI Chatbot, AI Sales Assistant và quy trình tự động.', to: '/services/ai-automation' },
      { title: 'Bảo trì & IT quản trị', desc: 'IT thuê ngoài, sao lưu, giám sát uptime và Helpdesk.', to: '/services/it-managed-services' },
      { title: 'Tư vấn chuyển đổi số', desc: 'Khảo sát hiện trạng và lộ trình theo từng giai đoạn.', to: '/ai-advisor' },
    ],
    []
  );

  const liveEcoSites = useMemo(() => INTEGRATION_REGISTRY.filter((e) => e.publicWebsiteUrl), []);
  const ecoFilteredList =
    ecoFilter === 'ALL'
      ? INTEGRATION_REGISTRY
      : INTEGRATION_REGISTRY.filter((e) => e.status === ecoFilter);

  const marketplaceAssets = useMemo(() => db.products.filter((p) => p.categoryId === 'CAT-12').slice(0, 6), [db.products]);
  const activeTemplates = useMemo(() => db.v12.websiteTemplates.filter((t) => t.status === 'active'), [db.v12.websiteTemplates]);
  const publishedServices = useMemo(
    () => db.v12.marketplaceListings.filter((l) => l.listingStatus === 'Published'),
    [db.v12.marketplaceListings]
  );

  const showcaseItems = useMemo(() => {
    const sociviEntry = INTEGRATION_REGISTRY.find((e) => e.id === 'INT-ECO-11');
    const items: Array<{
      id: string;
      name: string;
      subtitle: string;
      industry: string;
      url: string;
      classification: 'CLIENT_PROJECT' | 'INTERNAL_PRODUCT';
      thumbnailUrl?: string;
    }> = CLIENT_REFERENCE_PROJECTS.map((r) => ({
      id: r.id,
      name: r.name,
      subtitle: r.tagline,
      industry: r.industryGroup,
      url: r.liveUrl,
      classification: REF_PROJECT_CLASSIFICATION[r.id] === 'INTERNAL_PRODUCT' ? 'INTERNAL_PRODUCT' : 'CLIENT_PROJECT',
      thumbnailUrl: r.thumbnailUrl,
    }));
    if (sociviEntry && sociviEntry.publicWebsiteUrl) {
      items.unshift({
        id: sociviEntry.id,
        name: sociviEntry.name,
        subtitle: 'AI Social Automation OS — Create. Automate. Publish. Convert.',
        industry: sociviEntry.category,
        url: sociviEntry.publicWebsiteUrl,
        classification: 'INTERNAL_PRODUCT',
        thumbnailUrl: sociviEntry.thumbnailUrl,
      });
    }
    return items;
  }, []);

  return (
    <div className="space-y-6 pb-4">
      {/* 01. COMPACT EXECUTIVE HERO */}
      <section className="nexo-hero-surface border-b border-[#E4E7EC]">
        <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 py-7 lg:py-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col justify-center nexo-hero-stagger">
            {cms.announcementEnabled && (
              <p className="text-[11px] font-mono font-semibold text-[#155EEF] uppercase tracking-wider mb-2">
                Digital Business Superstore &amp; Technology Ecosystem
              </p>
            )}
            <h1 className="text-[clamp(1.85rem,3.4vw,2.85rem)] leading-[1.12] font-bold tracking-tight text-[#081B33] text-balance">
              {locale === 'vi' ? 'Một nền tảng. Mọi giải pháp doanh nghiệp số.' : heroTitle}
            </h1>
            <p className="mt-2.5 text-sm text-[#344054] leading-relaxed max-w-xl">
              {heroSubtitle}
            </p>

            {/* 02. UNIFIED PRODUCT SEARCH */}
            <form
              onSubmit={handleUniversalSearch}
              className="mt-4 bg-[#F7F9FC]/95 border border-[#E4E7EC] rounded-lg p-2 max-w-xl shadow-[0_8px_22px_-18px_rgba(8,27,51,0.18)]"
            >
              <div className="flex flex-wrap gap-1 mb-1.5">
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
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors ${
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
                      ? 'Nhập tên miền (VD: tencongty)...'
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0 transition-colors"
                >
                  <Search className="w-3.5 h-3.5" /> Tìm
                </button>
              </div>
            </form>

            <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
              <Link
                to="/ai-advisor"
                className="group inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#081B33] hover:bg-[#155EEF] rounded-md transition-colors whitespace-nowrap"
              >
                Tư vấn giải pháp (Solution Finder)
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/domains/pricing"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#081B33] bg-white hover:bg-[#EFF5FF] border border-[#E4E7EC] rounded-md transition-colors whitespace-nowrap"
              >
                Bảng giá tên miền
              </Link>
              <Link
                to="/account"
                className="inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-[#155EEF] hover:underline whitespace-nowrap"
              >
                My NEXO Portal →
              </Link>
            </div>
          </div>

          {/* Compact Enterprise Control Card */}
          <div className="lg:col-span-5">
            <div className="bg-[#081B33] rounded-xl p-4 text-white border border-slate-800 shadow-[0_18px_40px_-24px_rgba(8,27,51,0.5)]">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                <p className="text-xs font-semibold text-[#00B8A9]">NEXO ONE Ecosystem Hub</p>
                <span className="text-[11px] font-mono text-slate-400">nexoone.asia</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {[
                  { label: 'Hạ tầng & Tên miền', sub: 'Tra cứu RDAP/DNS trực tiếp', to: '/domains', icon: Globe },
                  { label: 'Hệ sinh thái', sub: `${INTEGRATION_REGISTRY.length} nền tảng chuyên biệt`, to: '/ecosystem', icon: Layers },
                  { label: 'Case Study', sub: `${showcaseItems.length} website thực tế`, to: '/portfolio', icon: Briefcase },
                  { label: 'Đối tác', sub: 'Affiliate / Agency / Reseller', to: '/partners', icon: Handshake },
                ].map((tile) => {
                  const TileIcon = tile.icon;
                  return (
                    <Link
                      key={tile.label}
                      to={tile.to}
                      className="bg-[#0F2744] hover:bg-[#14335a] border border-slate-700/70 hover:border-[#00B8A9]/60 rounded-lg p-2.5 transition-colors"
                    >
                      <TileIcon className="w-3.5 h-3.5 text-[#00B8A9]" />
                      <p className="font-semibold text-white mt-1.5 leading-snug">{tile.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{tile.sub}</p>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="font-mono">One Account · One Dashboard</span>
                <Link to="/solution-builder" className="text-[#00B8A9] font-semibold hover:underline">
                  Solution Builder →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Live Ecosystem Marquee Strip */}
        <div className="relative z-10 border-t border-[#E4E7EC] bg-[#F7F9FC]/90 py-2">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center gap-3">
            <Link
              to="/ecosystem"
              className="text-[11px] font-bold uppercase tracking-wider text-[#081B33] hover:text-[#155EEF] whitespace-nowrap shrink-0"
            >
              Hệ sinh thái →
            </Link>
            <div className="nexo-marquee flex-1 min-w-0">
              <div className="nexo-marquee-track gap-2.5 pr-2.5">
                {[...liveEcoSites, ...liveEcoSites].map((eco, idx) => (
                  <Link
                    key={`${eco.id}-${idx}`}
                    to={`/ecosystem/${eco.slug}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded text-[11px] font-medium text-[#081B33] hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span className="font-semibold">{eco.name}</span>
                    <span className="font-mono text-[#667085]">
                      {eco.publicWebsiteUrl?.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03. SLIM DOMAIN SEARCH BAR */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="bg-[#081B33] text-white rounded-xl px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="shrink-0">
            <p className="text-sm font-bold tracking-tight flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#00B8A9]" />
              Kiểm tra tên miền trực tiếp
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5">Tra cứu RDAP / DNS · Xác nhận đăng ký chính thức qua nhà đăng ký.</p>
          </div>
          <form onSubmit={handleDomainSubmit} className="flex-1 max-w-2xl flex flex-col sm:flex-row gap-2">
            <input
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder={dict.sections.domainPlaceholder}
              className="flex-1 min-w-0 px-3 py-2 text-xs text-[#101828] bg-white rounded-md outline-none focus:ring-2 focus:ring-[#2970FF]"
            />
            <select
              aria-label="Chọn đuôi tên miền"
              value={domainExt}
              onChange={(e) => setDomainExt(e.target.value)}
              className="px-2.5 py-2 text-xs text-[#101828] bg-white rounded-md outline-none sm:w-24 font-mono"
            >
              {DOMAIN_EXTENSIONS.map((ext) => (
                <option key={ext} value={ext}>{ext}</option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0 transition-colors"
            >
              {dict.sections.domainButton}
            </button>
          </form>
        </div>
      </section>

      {/* 04. EIGHT SOLUTION CATEGORIES (DIGITAL BUSINESS SUPERSTORE) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
          <div>
            <p className="text-[11px] font-mono font-semibold text-[#155EEF] uppercase tracking-wider">Digital Business Superstore</p>
            <h2 className="text-lg sm:text-xl font-bold text-[#081B33] tracking-tight">8 nhóm giải pháp hợp nhất</h2>
          </div>
          <Link to="/services" className="text-xs font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
            Toàn bộ danh mục <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SUPERSTORE_SOLUTION_GROUPS.map((grp) => {
            const Icon = GROUP_ICON_MAP[grp.key] || Package;
            return (
              <Link
                key={grp.id}
                to={grp.href}
                className="group nexo-card-lift bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-7 h-7 rounded-md bg-[#EFF5FF] text-[#155EEF] group-hover:bg-[#155EEF] group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[10px] font-mono text-[#667085]">{grp.order}</span>
                </div>
                <div className="mt-1">
                  <h3 className="text-xs sm:text-sm font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors truncate">
                    {grp.name}
                  </h3>
                  <p className="text-[11px] text-[#667085] line-clamp-1 mt-0.5">{grp.tagline}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* EXPANDABLE EXECUTIVE DIRECTORY */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#081B33]">
              Khám phá chi tiết theo từng khối
            </h2>
            <p className="text-xs text-[#667085]">
              Bấm vào từng mục để mở rộng nội dung cần xem — giữ trang chủ gọn nhẹ và dễ quét thông tin.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAllPanels}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-md transition-colors whitespace-nowrap"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#155EEF]" />
            {allExpanded ? 'Thu gọn tất cả' : `Mở tất cả (${openCount}/${ALL_PANEL_IDS.length})`}
          </button>
        </div>

        {/* 05. ECOSYSTEM MASTER REGISTRY */}
        <AccordionBlock
          id="ecosystem"
          icon={Layers}
          eyebrow="Ecosystem"
          title="Hệ sinh thái sản phẩm phần mềm & nền tảng liên kết"
          summary={`NEXO ERP, VinaOffice, NESTRA, NTrip, SOCIVI, BIZBOX, VietSource, ViecAI, VISTA24, ThôngTinHọcHành, iMix...`}
          countLabel={`${INTEGRATION_REGISTRY.length} sản phẩm · ${liveEcoSites.length} website hoạt động`}
          isOpen={Boolean(openPanels.ecosystem)}
          onToggle={togglePanel}
          actionHref="/ecosystem"
          actionLabel="Trang Ecosystem"
        >
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            {['ALL', 'External Link', 'Manual Fulfillment', 'Coming Soon', 'Draft'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setEcoFilter(f)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                  ecoFilter === f
                    ? 'bg-[#081B33] text-white border-[#081B33]'
                    : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#155EEF]'
                }`}
              >
                {f === 'ALL' ? `Tất cả (${INTEGRATION_REGISTRY.length})` : f}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {ecoFilteredList.map((eco) => (
              <div key={eco.id} className="bg-white border border-[#E4E7EC] hover:border-[#155EEF]/60 rounded-lg p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#667085]">{eco.code}</span>
                    <StatusText status={eco.status} />
                  </div>
                  <Link to={`/ecosystem/${eco.slug}`} className="block">
                    <h3 className="text-sm font-bold text-[#081B33] hover:text-[#155EEF] mt-1">{eco.name}</h3>
                  </Link>
                  <p className="text-[11px] font-medium text-[#155EEF]">{eco.category}</p>
                  <p className="text-xs text-[#344054] mt-1.5 line-clamp-2 leading-relaxed">{eco.summary}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#E4E7EC] flex items-center justify-between gap-2 text-xs">
                  {eco.publicWebsiteUrl && eco.publicWebsiteUrl.startsWith('https://') ? (
                    <a
                      href={eco.publicWebsiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#155EEF] font-semibold hover:underline truncate inline-flex items-center gap-1"
                    >
                      {eco.publicWebsiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-[#667085] truncate">{eco.billingModel}</span>
                  )}
                  <Link to={`/ecosystem/${eco.slug}`} className="font-semibold text-[#081B33] hover:text-[#155EEF] shrink-0">
                    Chi tiết →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </AccordionBlock>

        {/* 06. CATALOG & NEEDS */}
        <AccordionBlock
          id="catalog"
          icon={Package}
          eyebrow="Catalog"
          title="Danh mục dịch vụ & giải pháp theo nhu cầu doanh nghiệp"
          summary="12 danh mục sản phẩm/dịch vụ chuẩn hóa cùng 8 lộ trình chọn nhanh theo mục tiêu kinh doanh."
          countLabel={`${db.products.length} dịch vụ · 12 danh mục`}
          isOpen={Boolean(openPanels.catalog)}
          onToggle={togglePanel}
          actionHref="/services"
          actionLabel="Xem tất cả"
        >
          <div className="inline-flex p-1 bg-white border border-[#E4E7EC] rounded-lg mb-3">
            <button
              type="button"
              onClick={() => setCatalogTab('categories')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                catalogTab === 'categories' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              12 Danh mục dịch vụ
            </button>
            <button
              type="button"
              onClick={() => setCatalogTab('needs')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                catalogTab === 'needs' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              8 Nhu cầu phổ biến
            </button>
          </div>

          {catalogTab === 'categories' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {db.categories.filter((c) => c.isVisible).map((cat) => {
                const Icon = CATEGORY_ICON_MAP[cat.icon] || Package;
                const count = db.products.filter((p) => p.categoryId === cat.id && p.isPublished).length;
                return (
                  <Link
                    key={cat.id}
                    to={`/services/${cat.slug}`}
                    className="group bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <Icon className="w-4 h-4 text-[#155EEF]" />
                        <span className="text-[11px] font-mono text-[#667085]">{count} DV</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#081B33] group-hover:text-[#155EEF] mt-2">{cat.name}</h3>
                      <p className="text-xs text-[#667085] mt-1 line-clamp-2">{cat.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {businessNeeds.map((n, idx) => (
                <Link
                  key={n.title}
                  to={n.to}
                  className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
                >
                  <span className="text-[11px] font-mono text-[#667085]">0{idx + 1}.</span>
                  <h3 className="text-sm font-semibold text-[#081B33] mt-1">{n.title}</h3>
                  <p className="text-xs text-[#667085] mt-1 leading-relaxed">{n.desc}</p>
                </Link>
              ))}
            </div>
          )}
        </AccordionBlock>

        {/* 07. 10 RECOMMENDED BUSINESS SOLUTION PACKAGES */}
        <AccordionBlock
          id="packages"
          icon={Briefcase}
          eyebrow="Packages"
          title="10 Gói giải pháp doanh nghiệp đề xuất (V3.1)"
          summary="Startup Launch, SME Digital, Retail Commerce, Restaurant & Cafe, Hotel, Property, Office, Manufacturing, Education, Enterprise."
          countLabel="10 gói · Báo giá theo khảo sát"
          isOpen={Boolean(openPanels.packages)}
          onToggle={togglePanel}
          actionHref="/solution-builder"
          actionLabel="Mở Solution Builder"
        >
          <p className="text-xs text-[#475467] mb-3">
            Ở giai đoạn tiền thương mại, các gói giải pháp áp dụng trạng thái <strong>CONTACT_FOR_QUOTE</strong> — không hiển thị giá chưa được chủ dự án phê duyệt.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {BUSINESS_SOLUTION_PACKAGES_10.map((pkg) => (
              <div
                key={pkg.packageId}
                className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
              >
                <div>
                  <span className="text-[10px] font-mono text-[#667085]">{pkg.packageId}</span>
                  <h3 className="text-sm font-bold text-[#081B33] mt-0.5">{pkg.name}</h3>
                  <p className="text-[11px] font-medium text-[#155EEF]">{pkg.segment}</p>
                  <p className="text-xs text-[#475467] mt-1.5 line-clamp-2 leading-relaxed">{pkg.scopeSummary}</p>
                  <p className="text-[11px] text-[#667085] mt-2">
                    Bao gồm: <span className="font-mono">{pkg.includedProducts.length}</span> hạng mục cốt lõi
                  </p>
                </div>
                <div className="pt-2 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-semibold text-[#D97706]">CONTACT_FOR_QUOTE</span>
                  <Link
                    to={`/quote?pkg=${encodeURIComponent(pkg.packageId)}`}
                    className="text-[11px] font-semibold text-[#155EEF] hover:underline whitespace-nowrap"
                  >
                    Tư vấn →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </AccordionBlock>

        {/* 08. 25 INDUSTRY SOLUTIONS */}
        <AccordionBlock
          id="industries"
          icon={Building2}
          eyebrow="Industries"
          title="Giải pháp chuyên biệt theo 25 ngành nghề"
          summary="F&B, Bán lẻ, Chuỗi cung ứng, Sản xuất, Nông nghiệp, Xuất nhập khẩu, BĐS, Khách sạn, Du lịch, Giáo dục..."
          countLabel={`${INDUSTRY_SOLUTIONS_25.length} ngành nghề`}
          isOpen={Boolean(openPanels.industries)}
          onToggle={togglePanel}
          actionHref="/industries"
          actionLabel="Xem cả 25 ngành"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {INDUSTRY_SOLUTIONS_25.map((ind) => (
              <Link
                key={ind.id}
                to={`/industries/${ind.slug}`}
                className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3 transition-colors"
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-[#667085]">
                  <span>{ind.code}</span>
                  <span className="truncate">{ind.group}</span>
                </div>
                <p className="text-xs font-semibold text-[#081B33] mt-1">{ind.name}</p>
              </Link>
            ))}
          </div>
        </AccordionBlock>

        {/* 09. DIGITAL SHOWCASE CENTER */}
        <AccordionBlock
          id="showcase"
          icon={Sparkles}
          eyebrow="Showcase"
          title="Website & nền tảng thực tế đã triển khai"
          summary="SOCIVI, Mama Care 360, Ginseng Corporate, CUBIC Architecture, AGRI GROW, ROAR COFFEE®."
          countLabel={`${showcaseItems.length} dự án`}
          isOpen={Boolean(openPanels.showcase)}
          onToggle={togglePanel}
          actionHref="/portfolio"
          actionLabel="Trung tâm Showcase"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {showcaseItems.map((item) => {
              const clsMeta = SHOWCASE_CLASSIFICATION_META[item.classification];
              return (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#155EEF] truncate">{item.industry}</span>
                        <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border shrink-0 ${clsMeta.badgeClass}`}>
                          {clsMeta.label}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#667085] line-clamp-2">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="px-3.5 py-2 border-t border-[#E4E7EC] bg-[#F7F9FC]/60 flex items-center justify-between text-[11px] font-mono text-[#475467]">
                    <span className="truncate">{item.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 group-hover:text-[#155EEF]" />
                  </div>
                </a>
              );
            })}
          </div>
        </AccordionBlock>

        {/* 10. MARKETPLACE & TEMPLATES */}
        <AccordionBlock
          id="marketplace"
          icon={Layout}
          eyebrow="Marketplace"
          title="Kho mẫu Website, Sàn dịch vụ & Tài nguyên số"
          summary="Xem nhanh mẫu website dựng sẵn, dịch vụ đối tác đã duyệt và tài nguyên tải xuống."
          countLabel={`${activeTemplates.length} mẫu · ${publishedServices.length} dịch vụ`}
          isOpen={Boolean(openPanels.marketplace)}
          onToggle={togglePanel}
          actionHref="/marketplace/services"
          actionLabel="Vào Marketplace"
        >
          <div className="inline-flex flex-wrap p-1 bg-white border border-[#E4E7EC] rounded-lg mb-3 gap-1">
            {([
              ['templates', `Mẫu Website (${activeTemplates.length})`],
              ['services', `Sàn dịch vụ (${publishedServices.length})`],
              ['assets', `Tài nguyên số (${marketplaceAssets.length})`],
            ] as const).map(([tab, lbl]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMarketTab(tab)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  marketTab === tab ? 'bg-[#081B33] text-white' : 'text-[#475467]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {marketTab === 'templates' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {activeTemplates.slice(0, 4).map((tpl) => (
                <div key={tpl.id} className="bg-white border border-[#E4E7EC] rounded-lg p-3.5 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-mono text-[#667085]">{tpl.templateCode} · {tpl.industryName}</p>
                    <h3 className="text-sm font-bold text-[#081B33] mt-1">{tpl.name}</h3>
                    <p className="text-xs text-[#667085] mt-1 line-clamp-2">{tpl.tagline}</p>
                  </div>
                  <div className="pt-2 border-t border-[#E4E7EC] flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#155EEF]">{formatMoney(tpl.implementationPrice, currency, db.currencies)}</span>
                    <Link to={`/websites/templates/${tpl.slug}`} className="font-semibold text-[#081B33] hover:text-[#155EEF]">Chọn →</Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {marketTab === 'services' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {publishedServices.slice(0, 6).map((item) => {
                const minPrice = item.packages.length ? Math.min(...item.packages.map((p) => p.price)) : 0;
                return (
                  <Link
                    key={item.id}
                    to={`/marketplace/services/${item.slug}`}
                    className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <p className="text-[11px] text-[#667085]">{item.category} · {item.sellerName}</p>
                      <h3 className="text-sm font-semibold text-[#081B33] mt-1">{item.title}</h3>
                    </div>
                    <p className="text-xs font-mono font-bold text-[#155EEF] mt-2">
                      Từ {formatMoney(minPrice, currency, db.currencies)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}

          {marketTab === 'assets' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {marketplaceAssets.slice(0, 3).map((item) => (
                <Link
                  key={item.id}
                  to={`/marketplace/${item.slug}`}
                  className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
                >
                  <p className="text-[11px] text-[#667085]">{item.subcategory}</p>
                  <h3 className="text-sm font-semibold text-[#081B33] mt-1">{item.name}</h3>
                  <p className="text-xs font-mono font-bold text-[#155EEF] mt-2">
                    {formatMoney(item.basePrice, currency, db.currencies)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </AccordionBlock>

        {/* 11. FREE TOOLS */}
        <AccordionBlock
          id="tools"
          icon={Wrench}
          eyebrow="Tools"
          title="Trung tâm 20 công cụ miễn phí"
          summary="Tiện ích tính chi phí, ROAS, đặt tên miền, SEO checklist và hỗ trợ vận hành nhanh."
          countLabel={`${FREE_TOOLS_CATALOG.length} công cụ`}
          isOpen={Boolean(openPanels.tools)}
          onToggle={togglePanel}
          actionHref="/tools"
          actionLabel="Mở tất cả"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {FREE_TOOLS_CATALOG.slice(0, 8).map((tool) => (
              <Link
                key={tool.code}
                to={`/tools/${tool.slug}`}
                className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
              >
                <p className="text-[10px] font-mono text-[#667085]">{tool.code} · {tool.category}</p>
                <p className="text-xs font-semibold text-[#081B33] mt-1">{tool.name}</p>
                <p className="text-[11px] text-[#667085] mt-1 line-clamp-2">{tool.description}</p>
              </Link>
            ))}
          </div>
        </AccordionBlock>

        {/* 12. PROCESS & WHY NEXO */}
        <AccordionBlock
          id="process"
          icon={ShieldCheck}
          eyebrow="Methodology"
          title="Quy trình triển khai 6 bước & cam kết minh bạch"
          summary="Một đầu mối công nghệ, chi phí tách bạch, phân quyền bảo mật và hỗ trợ sau bàn giao."
          countLabel="6 bước · 6 nguyên tắc"
          isOpen={Boolean(openPanels.process)}
          onToggle={togglePanel}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-4">
            {[
              'Tiếp nhận nhu cầu',
              'Phân tích & tư vấn',
              'Báo giá minh bạch',
              'Triển khai dự án',
              'Nghiệm thu bàn giao',
              'Hỗ trợ & mở rộng',
            ].map((step, i) => (
              <div key={step} className="bg-white border border-[#E4E7EC] rounded-lg p-3">
                <p className="text-[11px] font-mono font-semibold text-[#155EEF]">0{i + 1}.</p>
                <p className="text-xs font-semibold text-[#081B33] mt-1">{step}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { icon: Compass, title: 'Một đầu mối công nghệ', desc: 'Quản lý tập trung hạ tầng, web, phần mềm và đối tác.' },
              { icon: Wallet, title: 'Chi phí minh bạch', desc: 'Không tự hiển thị giá chưa duyệt; tách rõ phí khởi tạo và định kỳ.' },
              { icon: Layers, title: 'Kiến trúc mở rộng', desc: 'Bắt đầu gọn nhẹ, nâng cấp dần sang ERP & tự động hóa.' },
              { icon: BarChart3, title: 'Theo dõi tập trung', desc: 'Quản lý đơn hàng, yêu cầu tư vấn, ticket và gia hạn trong My NEXO.' },
              { icon: ShieldCheck, title: 'Bảo mật & phân quyền', desc: 'Cô lập dữ liệu theo tài khoản/tổ chức và chính sách an toàn.' },
              { icon: Headphones, title: 'Đồng hành thực chất', desc: 'Tiếp nhận hỗ trợ theo quy trình rõ ràng, không tạo dữ liệu ảo.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-2.5 bg-white border border-[#E4E7EC] rounded-lg p-3">
                  <Icon className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-semibold text-[#081B33]">{item.title}</h3>
                    <p className="text-[11px] text-[#667085] mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </AccordionBlock>

        {/* 13. RESOURCES & FAQ */}
        <AccordionBlock
          id="resources"
          icon={BookOpen}
          eyebrow="Resources"
          title="Kiến thức, bài viết & câu hỏi thường gặp (FAQ)"
          summary="Tài liệu hướng dẫn sử dụng nền tảng, bài viết công nghệ và giải đáp thắc mắc nhanh."
          countLabel={`${db.blogPosts.length} bài viết · ${db.faqs.length} FAQ`}
          isOpen={Boolean(openPanels.resources)}
          onToggle={togglePanel}
          actionHref="/knowledge-base"
          actionLabel="Knowledge Base"
        >
          <div className="inline-flex p-1 bg-white border border-[#E4E7EC] rounded-lg mb-3">
            <button
              type="button"
              onClick={() => setResourceTab('faq')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                resourceTab === 'faq' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              Câu hỏi thường gặp
            </button>
            <button
              type="button"
              onClick={() => setResourceTab('blog')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                resourceTab === 'blog' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              Bài viết mới
            </button>
          </div>

          {resourceTab === 'faq' ? (
            <div className="divide-y divide-[#E4E7EC] bg-white border border-[#E4E7EC] rounded-lg">
              {db.faqs.slice(0, 6).map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-[#081B33]">{faq.question}</span>
                      <ChevronDown className={`w-4 h-4 text-[#667085] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3 text-xs text-[#344054] leading-relaxed">{faq.answer}</div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {db.blogPosts.slice(0, 3).map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
                >
                  <p className="text-[11px] text-[#667085]">{post.category} · {post.readTime}</p>
                  <h3 className="text-xs sm:text-sm font-semibold text-[#081B33] mt-1 leading-snug">{post.title}</h3>
                  <p className="text-[11px] text-[#667085] mt-1 line-clamp-2">{post.excerpt}</p>
                </Link>
              ))}
            </div>
          )}
        </AccordionBlock>
      </div>

      {/* COMPACT DUAL ACTION CARDS (Partner + Solution Finder) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-[#081B33] text-white rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono text-[#00B8A9] uppercase tracking-wider">Solution Finder</p>
            <h2 className="text-lg font-bold mt-1">Chưa chắc nên bắt đầu từ đâu?</h2>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              Chọn ngành nghề, quy mô và mục tiêu — hệ thống gợi ý các hạng mục ưu tiên theo giai đoạn và tạo yêu cầu tư vấn nhanh.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/ai-advisor"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md transition-colors"
            >
              Mở Solution Finder <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white border border-slate-600 hover:border-white rounded-md transition-colors"
            >
              Liên hệ tư vấn
            </Link>
          </div>
        </div>

        <div className="bg-[#EFF5FF] border border-blue-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono text-[#155EEF] uppercase tracking-wider">Partner Ecosystem</p>
            <h2 className="text-lg font-bold text-[#081B33] mt-1">Đồng hành cùng mạng lưới đối tác</h2>
            <p className="text-xs text-[#344054] mt-1.5 leading-relaxed">
              Dành cho Affiliate, Agency, Reseller và Service Partner. Quản lý link giới thiệu chính thức trên <span className="font-mono">nexoone.asia</span> và theo dõi Work Order rõ ràng.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/partners"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md transition-colors"
            >
              Đăng ký đối tác <Check className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/partner"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-md transition-colors"
            >
              Partner Portal
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
